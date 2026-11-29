import { z } from 'zod'

import type { RawDistrictInput } from '@/constants/districts.constants'
import { MODEL_MAP, type ModelId } from '@/constants/models.constants'

export type FeatureVector = Record<string, number | string>

export const rawDistrictSchema = z.object({
  ubigeo: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'El código UBIGEO debe tener 6 dígitos.'),
  distritoLabel: z.string().trim().min(1, 'Ingresa el nombre del distrito.'),
  departamento: z.string().min(2, 'Selecciona un departamento.'),
  year_objetivo: z.coerce.number().int().min(2020).max(2035),
  quarter: z.coerce.number().int().min(1).max(4),
  vel_t: z.coerce
    .number()
    .finite()
    .positive('La velocidad actual debe ser mayor a 0.'),
  vel_lag1: z.coerce.number().finite().min(0),
  vel_lag2: z.coerce.number().finite().min(0),
  vel_lag4: z.coerce.number().finite().min(0),
  vel_media_4t: z.coerce
    .number()
    .finite()
    .positive('El promedio móvil debe ser mayor a 0.'),
  vel_std_4t: z.coerce.number().finite().min(0),
  vel_mediana_depto_t: z.coerce.number().finite().positive(),
  tests: z.coerce
    .number()
    .int()
    .min(1, 'Debe haber al menos 1 prueba registrada.'),
  teselas_observadas_t: z.coerce
    .number()
    .int()
    .min(1, 'Debe haber al menos 1 zona medida.'),
  historial_observado_4t: z.coerce.number().int().min(1).max(4),
  sin_lag1: z.coerce.number().int().min(0).max(1),
  sin_lag2: z.coerce.number().int().min(0).max(1),
  sin_lag4: z.coerce.number().int().min(0).max(1),
  poblacion_2020: z.coerce.number().finite().min(0),
  superficie_km2: z.coerce
    .number()
    .finite()
    .positive('La superficie debe ser mayor a 0 km².'),
  pct_cobertura_4g_imputada: z.coerce.number().finite().min(0).max(100),
  en_punto_ciego_osiptel: z.coerce.number().int().min(0).max(1)
})

function round4(n: number): number {
  return Number.isFinite(n) ? Number(n.toFixed(4)) : 0
}

export function deriveAllModelFeatures(raw: RawDistrictInput): FeatureVector {
  const velT = Math.max(0.0001, Number(raw.vel_t) || 0.0001)
  const velLag1 = raw.sin_lag1 ? velT : Math.max(0, Number(raw.vel_lag1) || 0)
  const velLag2 = raw.sin_lag2
    ? velLag1
    : Math.max(0, Number(raw.vel_lag2) || 0)
  const velMedia4t = Math.max(0.0001, Number(raw.vel_media_4t) || velT)
  const velLag4 = raw.sin_lag4
    ? velMedia4t
    : Math.max(0, Number(raw.vel_lag4) || 0)
  const velMedDepto = Math.max(0.5, Number(raw.vel_mediana_depto_t) || velT)

  const logVelT = Math.log1p(velT)
  const logVelLag1 = Math.log1p(velLag1)
  const logVelLag2 = Math.log1p(velLag2)
  const logVelLag4 = Math.log1p(velLag4)
  const logVelMedia4t = Math.log1p(velMedia4t)

  const quarterOrigin = Math.min(4, Math.max(1, Math.round(raw.quarter || 1)))
  const quarterObjetivo = (quarterOrigin % 4) + 1
  const densidad =
    raw.superficie_km2 > 0
      ? Math.max(0, raw.poblacion_2020) / raw.superficie_km2
      : 0

  return {
    ubigeo: String(raw.ubigeo || '000000').padStart(6, '0'),
    departamento: raw.departamento,
    year_objetivo: Math.round(raw.year_objetivo || 2026),
    quarter: quarterOrigin,
    quarter_objetivo: quarterObjetivo,
    vel_origen_mbps: round4(velT),
    vel_t: round4(velT),
    log_vel_t: round4(logVelT),
    log_vel_lag1: round4(logVelLag1),
    log_vel_lag2: round4(logVelLag2),
    log_vel_lag4: round4(logVelLag4),
    log_vel_media_4t: round4(logVelMedia4t),
    log_media_4t: round4(logVelMedia4t),
    vel_std_4t: round4(Math.max(0, raw.vel_std_4t)),
    log_vel_delta_1t: round4(logVelT - logVelLag1),
    variacion_log_t: round4(raw.sin_lag1 ? 0 : logVelT - logVelLag1),
    delta_vel_1t: round4(raw.sin_lag1 ? 0 : velT - velLag1),
    vel_ratio_media_4t: round4(velT / Math.max(velMedia4t, 0.5)),
    vel_ratio_depto_t: round4(velT / Math.max(velMedDepto, 0.5)),
    log_tests_t: round4(Math.log1p(Math.max(0, raw.tests))),
    teselas_observadas_t: Math.max(0, Math.round(raw.teselas_observadas_t)),
    objetivo_t2: quarterObjetivo === 2 ? 1 : 0,
    objetivo_t3: quarterObjetivo === 3 ? 1 : 0,
    objetivo_t4: quarterObjetivo === 4 ? 1 : 0,
    historial_observado_4t: Math.min(
      4,
      Math.max(1, Math.round(raw.historial_observado_4t))
    ),
    sin_lag1: raw.sin_lag1 ? 1 : 0,
    sin_lag2: raw.sin_lag2 ? 1 : 0,
    sin_lag4: raw.sin_lag4 ? 1 : 0,
    log_poblacion_2020: round4(Math.log1p(Math.max(0, raw.poblacion_2020))),
    superficie_km2: round4(Math.max(0.01, raw.superficie_km2)),
    log_densidad_hab_km2: round4(Math.log1p(Math.max(0, densidad))),
    pct_cobertura_4g_imputada: round4(
      Math.min(100, Math.max(0, raw.pct_cobertura_4g_imputada))
    ),
    en_punto_ciego_osiptel: raw.en_punto_ciego_osiptel ? 1 : 0
  }
}

export function buildSageMakerPayload(
  selectedModels: readonly ModelId[],
  features: FeatureVector,
  persistToGold: boolean
) {
  return {
    models: selectedModels.map(id => ({
      modelo: MODEL_MAP[id].id,
      autor: MODEL_MAP[id].author
    })),
    records: [features],
    persist_to_gold: persistToGold
  }
}

export function buildAwsCliCommand(
  payload: unknown,
  endpointName = 'american-tower-dev-serverless-endpoint'
): string {
  const compact = JSON.stringify(payload)

  return `aws sagemaker-runtime invoke-endpoint \\
  --region us-east-1 \\
  --endpoint-name ${endpointName} \\
  --content-type application/json \\
  --cli-binary-format raw-in-base64-out \\
  --body '${compact.replace(/'/g, "'\\''")}' \\
  response.json && cat response.json`
}
