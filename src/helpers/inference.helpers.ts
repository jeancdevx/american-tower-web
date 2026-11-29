import type { DistrictsDatasetResponse } from '@/constants/districts.constants'
import type { ModelId } from '@/constants/models.constants'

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
  indice_prioridad: number | null
}

export interface InferenceResponse {
  inference_id: string
  count: number
  gold_uri: string | null
  predictions: ModelPrediction[]
  errors: Array<{ modelo: string; error: string }>
  latencyMs: number
}

export interface EndpointConfig {
  baseUrl: string
  apiKey: string
  persistToGold: boolean
  sagemakerEndpointName: string
}

const RAW_BASE_URL =
  import.meta.env.PUBLIC_INFERENCE_API_URL ||
  'https://am23dy67pxrnnc2zlhsjxwtyoa0lnjad.lambda-url.us-east-1.on.aws'

export const DEFAULT_API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '').replace(
  /\/invocations$/,
  ''
)

export const DEFAULT_ENDPOINT_CONFIG: EndpointConfig = {
  baseUrl: DEFAULT_API_BASE_URL,
  apiKey: '',
  persistToGold: false,
  sagemakerEndpointName: 'american-tower-dev-serverless-endpoint'
}

function buildUrl(baseUrl: string, route: string): string {
  const cleanBase = baseUrl
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/(invocations|ping|districts)$/, '')

  return `${cleanBase}${route}`
}

export async function fetchProductionDistricts(
  baseUrl = DEFAULT_API_BASE_URL
): Promise<DistrictsDatasetResponse> {
  const response = await fetch(buildUrl(baseUrl, '/districts'), {
    method: 'GET'
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')

    throw new Error(
      `No se pudo cargar el catálogo de distritos (HTTP ${response.status}): ${detail.slice(0, 180)}`
    )
  }

  return (await response.json()) as DistrictsDatasetResponse
}

export async function pingInferenceEndpoint(
  baseUrl: string,
  apiKey?: string
): Promise<{ ok: boolean; detail: string }> {
  try {
    const headers: Record<string, string> = {}

    if (apiKey?.trim()) headers['x-api-key'] = apiKey.trim()

    const res = await fetch(buildUrl(baseUrl, '/ping'), {
      method: 'GET',
      headers
    })
    const text = await res.text()

    if (!res.ok) {
      return { ok: false, detail: `HTTP ${res.status}: ${text.slice(0, 160)}` }
    }

    return { ok: true, detail: text.slice(0, 220) }
  } catch (err) {
    return {
      ok: false,
      detail:
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el servicio de inferencia.'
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
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  }

  if (config.apiKey.trim()) {
    headers['x-api-key'] = config.apiKey.trim()
  }

  const response = await fetch(buildUrl(config.baseUrl, '/invocations'), {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  })

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '')

    throw new Error(
      `Error HTTP ${response.status} del servicio SageMaker: ${errorBody.slice(0, 240)}`
    )
  }

  const data = await response.json()
  const latencyMs = Math.round(performance.now() - started)

  return {
    inference_id: data.inference_id || crypto.randomUUID().slice(0, 12),
    count: Number(data.count ?? data.predictions?.length ?? 0),
    gold_uri: data.gold_uri ?? null,
    predictions: Array.isArray(data.predictions) ? data.predictions : [],
    errors: Array.isArray(data.errors) ? data.errors : [],
    latencyMs
  }
}
