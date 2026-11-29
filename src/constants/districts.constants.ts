export interface RawDistrictInput {
  ubigeo: string
  distritoLabel: string
  provincia: string
  departamento: string
  year_objetivo: number
  quarter: number
  vel_t: number
  vel_lag1: number
  vel_lag2: number
  vel_lag4: number
  vel_media_4t: number
  vel_std_4t: number
  vel_mediana_depto_t: number
  tests: number
  teselas_observadas_t: number
  historial_observado_4t: number
  sin_lag1: number
  sin_lag2: number
  sin_lag4: number
  poblacion_2020: number
  superficie_km2: number
  pct_cobertura_4g_imputada: number
  en_punto_ciego_osiptel: number
}

export interface PublishedModelScore {
  pred_descarga_mbps: number | null
  indice_prioridad: number | null
}

export interface DistrictRecord {
  ubigeo: string
  distrito: string
  provincia: string
  departamento: string
  has_telemetry: boolean
  centroid: [number, number] | null
  vel_t: number | null
  vel_lag1: number | null
  vel_lag2: number | null
  vel_lag4: number | null
  vel_media_4t: number | null
  vel_std_4t: number | null
  vel_ratio_depto_t: number | null
  tests_t: number
  teselas_observadas_t: number
  historial_observado_4t: number
  poblacion_2020: number
  superficie_km2: number
  pct_cobertura_4g: number | null
  centros_poblados_osiptel: number
  objetivo_trimestre: number
  published_predictions: Record<string, PublishedModelScore>
}

export interface DepartmentSummary {
  total_districts: number
  observed_districts: number
  median_vel_t: number | null
  total_population: number
  total_tests: number
}

export interface DistrictsDatasetResponse {
  source_quarter: string
  target_quarter: string
  total_districts: number
  observed_districts: number
  departments: Record<string, DepartmentSummary>
  districts: DistrictRecord[]
}

export const EMPTY_DISTRICT_INPUT: RawDistrictInput = {
  ubigeo: '150101',
  distritoLabel: 'Cargando distrito...',
  provincia: 'LIMA',
  departamento: 'LIMA',
  year_objetivo: 2026,
  quarter: 1,
  vel_t: 30,
  vel_lag1: 29,
  vel_lag2: 28,
  vel_lag4: 26,
  vel_media_4t: 28.5,
  vel_std_4t: 2.0,
  vel_mediana_depto_t: 30,
  tests: 100,
  teselas_observadas_t: 10,
  historial_observado_4t: 4,
  sin_lag1: 0,
  sin_lag2: 0,
  sin_lag4: 0,
  poblacion_2020: 10000,
  superficie_km2: 100,
  pct_cobertura_4g_imputada: 50,
  en_punto_ciego_osiptel: 0
}

export function districtRecordToRawInput(
  district: DistrictRecord,
  deptMedianVel: number | null
): RawDistrictInput {
  const fallbackVel =
    district.vel_t ?? district.vel_media_4t ?? deptMedianVel ?? 20.0
  const velT = Math.max(0.5, Number(fallbackVel.toFixed(2)))
  const velMedDepto =
    district.vel_t &&
    district.vel_ratio_depto_t &&
    district.vel_ratio_depto_t > 0
      ? Number((district.vel_t / district.vel_ratio_depto_t).toFixed(2))
      : Number((deptMedianVel ?? velT).toFixed(2))

  return {
    ubigeo: district.ubigeo,
    distritoLabel: district.distrito,
    provincia: district.provincia,
    departamento: district.departamento,
    year_objetivo: 2026,
    quarter: 1,
    vel_t: velT,
    vel_lag1: Number((district.vel_lag1 ?? velT).toFixed(2)),
    vel_lag2: Number(
      (district.vel_lag2 ?? district.vel_lag1 ?? velT).toFixed(2)
    ),
    vel_lag4: Number(
      (district.vel_lag4 ?? district.vel_media_4t ?? velT).toFixed(2)
    ),
    vel_media_4t: Number((district.vel_media_4t ?? velT).toFixed(2)),
    vel_std_4t: Number((district.vel_std_4t ?? 0).toFixed(2)),
    vel_mediana_depto_t: Math.max(0.5, velMedDepto),
    tests: Math.max(1, district.tests_t || 1),
    teselas_observadas_t: Math.max(1, district.teselas_observadas_t || 1),
    historial_observado_4t: Math.min(
      4,
      Math.max(1, district.historial_observado_4t || 1)
    ),
    sin_lag1: district.vel_lag1 === null ? 1 : 0,
    sin_lag2: district.vel_lag2 === null ? 1 : 0,
    sin_lag4: district.vel_lag4 === null ? 1 : 0,
    poblacion_2020: Math.max(0, Math.round(district.poblacion_2020)),
    superficie_km2: Math.max(0.01, Number(district.superficie_km2.toFixed(2))),
    pct_cobertura_4g_imputada:
      district.pct_cobertura_4g !== null
        ? Number(district.pct_cobertura_4g.toFixed(2))
        : 0,
    en_punto_ciego_osiptel: district.pct_cobertura_4g === null ? 1 : 0
  }
}
