import { MODEL_MAP, type ModelId } from '@/constants/models.constants'

import { buildSageMakerPayload } from './features.helpers'
import type { FeatureVector } from './features.helpers'

export interface ModelPrediction {
  inference_id: string
  inference_timestamp: string
  modelo: ModelId | string
  autor: string
  ubigeo: string
  year_objetivo: number
  quarter_objetivo: number
  vel_origen_mbps: number
  pred_descarga_mbps: number
  indice_prioridad: number
}

export interface InferenceResponse {
  inference_id: string
  count: number
  gold_uri: string | null
  predictions: ModelPrediction[]
  source: 'remote' | 'local'
  latencyMs: number
}

export interface EndpointConfig {
  mode: 'remote' | 'local'
  endpointUrl: string
  apiKey: string
  persistToGold: boolean
  sagemakerEndpointName: string
}

export const DEFAULT_ENDPOINT_CONFIG: EndpointConfig = {
  mode: import.meta.env.PUBLIC_INFERENCE_API_URL ? 'remote' : 'local',
  endpointUrl:
    import.meta.env.PUBLIC_INFERENCE_API_URL ||
    'http://localhost:8080/invocations',
  apiKey: '',
  persistToGold: false,
  sagemakerEndpointName: 'american-tower-dev-serverless-endpoint'
}

function estimatePriorityIndex(
  predMbps: number,
  features: FeatureVector
): number {
  const logPop = Number(features.log_poblacion_2020 ?? 9.5)
  const cov4g = Number(features.pct_cobertura_4g_imputada ?? 50)
  const scoreVel = Math.max(0, Math.min(1, 1 - (predMbps - 12) / 55))
  const scorePop = Math.max(0, Math.min(1, (logPop - 6.0) / 6.5))
  const scoreCov = Math.max(
    0,
    Math.min(1, 1 - Math.max(0, Math.min(100, cov4g)) / 100)
  )

  return Number(
    (100 * (0.4 * scoreVel + 0.35 * scorePop + 0.25 * scoreCov)).toFixed(2)
  )
}

function runLocalEstimate(modelId: ModelId, f: FeatureVector): number {
  const velT = Number(f.vel_t ?? f.vel_origen_mbps ?? 20)
  const logVelT = Number(f.log_vel_t ?? Math.log1p(velT))
  const logLag1 = Number(f.log_vel_lag1 ?? logVelT)
  const logLag2 = Number(f.log_vel_lag2 ?? logLag1)
  const logLag4 = Number(f.log_vel_lag4 ?? logVelT)
  const logMedia4t = Number(f.log_vel_media_4t ?? f.log_media_4t ?? logVelT)
  const velStd4t = Number(f.vel_std_4t ?? 2)
  const deltaVel1t = Number(f.delta_vel_1t ?? 0)
  const logDelta1t = Number(f.log_vel_delta_1t ?? f.variacion_log_t ?? 0)
  const ratioMedia = Number(f.vel_ratio_media_4t ?? 1)
  const ratioDepto = Number(f.vel_ratio_depto_t ?? 1)
  const logTests = Number(f.log_tests_t ?? 3)
  const teselas = Number(f.teselas_observadas_t ?? 5)
  const qObj = Number(f.quarter_objetivo ?? 2)
  const hist4t = Number(f.historial_observado_4t ?? 4)
  const sinLag1 = Number(f.sin_lag1 ?? 0)
  const sinLag2 = Number(f.sin_lag2 ?? 0)
  const sinLag4 = Number(f.sin_lag4 ?? 0)
  const logPop = Number(f.log_poblacion_2020 ?? 9.5)
  const logDens = Number(f.log_densidad_hab_km2 ?? 3.0)
  const cov4g = Number(f.pct_cobertura_4g_imputada ?? 40)
  const dept = String(f.departamento ?? 'LIMA')

  if (modelId === 'glm_gamma_regressor') {
    const t2 = Number(f.objetivo_t2 ?? (qObj === 2 ? 1 : 0))
    const t3 = Number(f.objetivo_t3 ?? (qObj === 3 ? 1 : 0))
    const t4 = Number(f.objetivo_t4 ?? (qObj === 4 ? 1 : 0))
    const eta =
      1.54535 +
      0.195798 * logVelT +
      0.289383 * logMedia4t -
      0.053179 * logDelta1t -
      0.006025 * logTests +
      0.038276 * t2 +
      0.054086 * t3 +
      0.057581 * t4

    return Math.max(0.5, Number((Math.exp(eta) * 1.18).toFixed(2)))
  }

  if (modelId === 'huber_l2_interacciones') {
    const deptAdj =
      dept === 'LORETO'
        ? 1.4064
        : dept === 'PUNO'
          ? 0.6247
          : dept === 'LIMA'
            ? -0.6411
            : 0
    const interVelPruebas = logVelT * logTests
    const interDeltaHist = deltaVel1t * hist4t
    const predDelta =
      8.80651 -
      4.0857 * ratioDepto -
      0.1124 * deltaVel1t -
      3.0413 * ratioMedia -
      0.0234 * interDeltaHist -
      0.1945 * velStd4t -
      1.4061 * logVelT +
      1.1665 * hist4t -
      1.0118 * logLag1 +
      0.1131 * interVelPruebas +
      0.7769 * logLag2 -
      0.3838 * logPop +
      0.7201 * logLag4 -
      0.9694 * sinLag4 +
      0.1491 * logTests +
      0.207 * qObj +
      0.5979 * sinLag1 -
      0.0083 * teselas +
      deptAdj

    return Math.max(0, Number((velT + predDelta).toFixed(2)))
  }

  if (modelId === 'elastic_net_regressor') {
    const deptAdj =
      dept === 'LORETO'
        ? 3.2292
        : dept === 'PUNO'
          ? 1.5796
          : dept === 'LIMA'
            ? -1.3469
            : dept === 'AYACUCHO'
              ? -1.0089
              : dept === 'CALLAO'
                ? -3.104
                : 0
    const predDelta =
      5.969254 -
      6.0484 * ratioDepto -
      0.2081 * deltaVel1t +
      2.5841 * logMedia4t +
      1.8654 * hist4t -
      0.951 * logPop -
      0.2073 * velStd4t -
      1.415 * logLag1 -
      1.2346 * logVelT -
      1.311 * ratioMedia +
      0.9091 * logLag4 +
      0.8076 * logLag2 +
      1.4156 * sinLag2 +
      0.2329 * logDens +
      1.388 * sinLag1 +
      0.1644 * logTests +
      deptAdj

    return Math.max(0, Number((velT + predDelta).toFixed(2)))
  }

  const meanRev = -0.26 * (ratioDepto - 1.0) - 0.14 * (ratioMedia - 1.0)
  const trendTerm =
    0.04 * (logLag4 - logVelT) +
    0.015 * (logTests - 3.2) +
    0.0008 * (cov4g - 40)
  const rawLogDelta = Math.max(
    -0.45,
    Math.min(0.65, meanRev + trendTerm - 0.04)
  )
  const pred = Math.max(0, Math.exp(logVelT + rawLogDelta) * 1.1326 - 1.0)

  return Number(pred.toFixed(2))
}

export async function pingInferenceEndpoint(
  endpointUrl: string,
  apiKey?: string
): Promise<{ ok: boolean; detail: string }> {
  const pingUrl = endpointUrl.replace(/\/invocations\/?$/, '/ping')

  try {
    const headers: Record<string, string> = {}

    if (apiKey) headers['x-api-key'] = apiKey

    const res = await fetch(pingUrl, { method: 'GET', headers })
    const text = await res.text()

    if (!res.ok) {
      return { ok: false, detail: `HTTP ${res.status}: ${text.slice(0, 140)}` }
    }

    return { ok: true, detail: text.slice(0, 180) }
  } catch (err) {
    return {
      ok: false,
      detail:
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el servicio.'
    }
  }
}

export async function invokeModels(
  selectedModels: readonly ModelId[],
  features: FeatureVector,
  config: EndpointConfig
): Promise<InferenceResponse> {
  const started = performance.now()
  const payload = buildSageMakerPayload(
    selectedModels,
    features,
    config.persistToGold
  )

  if (config.mode === 'remote') {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    }

    if (config.apiKey.trim()) {
      headers['x-api-key'] = config.apiKey.trim()
    }

    const response = await fetch(config.endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    })

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '')

      throw new Error(
        `Error HTTP ${response.status} del servicio: ${errorBody.slice(0, 220)}`
      )
    }

    const data = await response.json()
    const latencyMs = Math.round(performance.now() - started)

    return {
      inference_id: data.inference_id || crypto.randomUUID().slice(0, 12),
      count: Number(data.count ?? data.predictions?.length ?? 0),
      gold_uri: data.gold_uri ?? null,
      predictions: Array.isArray(data.predictions) ? data.predictions : [],
      source: 'remote',
      latencyMs
    }
  }

  await new Promise(resolve => setTimeout(resolve, 360))

  const inferenceId = Math.random().toString(16).slice(2, 10)
  const nowIso = new Date().toISOString()
  const velOrigen = Number(features.vel_origen_mbps ?? features.vel_t ?? 0)
  const predictions: ModelPrediction[] = selectedModels.map(modelId => {
    const predMbps = runLocalEstimate(modelId, features)

    return {
      inference_id: inferenceId,
      inference_timestamp: nowIso,
      modelo: modelId,
      autor: MODEL_MAP[modelId].author,
      ubigeo: String(features.ubigeo ?? '000000').padStart(6, '0'),
      year_objetivo: Number(features.year_objetivo ?? 2026),
      quarter_objetivo: Number(features.quarter_objetivo ?? 2),
      vel_origen_mbps: velOrigen,
      pred_descarga_mbps: predMbps,
      indice_prioridad: estimatePriorityIndex(predMbps, features)
    }
  })

  return {
    inference_id: inferenceId,
    count: predictions.length,
    gold_uri: null,
    predictions,
    source: 'local',
    latencyMs: Math.round(performance.now() - started)
  }
}
