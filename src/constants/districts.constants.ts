export interface RawDistrictInput {
  ubigeo: string
  distritoLabel: string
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

export interface DistrictPreset {
  id: string
  name: string
  region: string
  data: RawDistrictInput
}

export const DISTRICT_PRESETS: readonly DistrictPreset[] = [
  {
    id: 'pichanaqui',
    name: 'Pichanaqui',
    region: 'Junín',
    data: {
      ubigeo: '120303',
      distritoLabel: 'Pichanaqui',
      departamento: 'JUNIN',
      year_objetivo: 2026,
      quarter: 1,
      vel_t: 23.42,
      vel_lag1: 24.15,
      vel_lag2: 22.8,
      vel_lag4: 20.5,
      vel_media_4t: 23.1,
      vel_std_4t: 2.45,
      vel_mediana_depto_t: 31.8,
      tests: 288,
      teselas_observadas_t: 24,
      historial_observado_4t: 4,
      sin_lag1: 0,
      sin_lag2: 0,
      sin_lag4: 0,
      poblacion_2020: 93374,
      superficie_km2: 1496.59,
      pct_cobertura_4g_imputada: 9.52,
      en_punto_ciego_osiptel: 0
    }
  },
  {
    id: 'san_pablo',
    name: 'San Pablo',
    region: 'Loreto',
    data: {
      ubigeo: '160404',
      distritoLabel: 'San Pablo',
      departamento: 'LORETO',
      year_objetivo: 2026,
      quarter: 1,
      vel_t: 14.97,
      vel_lag1: 16.4,
      vel_lag2: 15.1,
      vel_lag4: 13.8,
      vel_media_4t: 15.35,
      vel_std_4t: 1.92,
      vel_mediana_depto_t: 26.61,
      tests: 26,
      teselas_observadas_t: 5,
      historial_observado_4t: 4,
      sin_lag1: 0,
      sin_lag2: 0,
      sin_lag4: 0,
      poblacion_2020: 16898,
      superficie_km2: 5045.5,
      pct_cobertura_4g_imputada: 0.0,
      en_punto_ciego_osiptel: 1
    }
  },
  {
    id: 'shamboyacu',
    name: 'Shamboyacu',
    region: 'San Martín',
    data: {
      ubigeo: '220708',
      distritoLabel: 'Shamboyacu',
      departamento: 'SAN MARTIN',
      year_objetivo: 2026,
      quarter: 1,
      vel_t: 4.8,
      vel_lag1: 11.2,
      vel_lag2: 13.5,
      vel_lag4: 12.1,
      vel_media_4t: 10.4,
      vel_std_4t: 4.2,
      vel_mediana_depto_t: 26.6,
      tests: 11,
      teselas_observadas_t: 3,
      historial_observado_4t: 4,
      sin_lag1: 0,
      sin_lag2: 0,
      sin_lag4: 0,
      poblacion_2020: 19030,
      superficie_km2: 415.6,
      pct_cobertura_4g_imputada: 0.0,
      en_punto_ciego_osiptel: 0
    }
  },
  {
    id: 'usquil',
    name: 'Usquil',
    region: 'La Libertad',
    data: {
      ubigeo: '130614',
      distritoLabel: 'Usquil',
      departamento: 'LA LIBERTAD',
      year_objetivo: 2026,
      quarter: 1,
      vel_t: 32.66,
      vel_lag1: 28.9,
      vel_lag2: 26.4,
      vel_lag4: 24.2,
      vel_media_4t: 28.8,
      vel_std_4t: 3.15,
      vel_mediana_depto_t: 29.4,
      tests: 85,
      teselas_observadas_t: 9,
      historial_observado_4t: 4,
      sin_lag1: 0,
      sin_lag2: 0,
      sin_lag4: 0,
      poblacion_2020: 29876,
      superficie_km2: 445.82,
      pct_cobertura_4g_imputada: 5.45,
      en_punto_ciego_osiptel: 0
    }
  },
  {
    id: 'san_isidro',
    name: 'San Isidro',
    region: 'Lima',
    data: {
      ubigeo: '150131',
      distritoLabel: 'San Isidro',
      departamento: 'LIMA',
      year_objetivo: 2026,
      quarter: 1,
      vel_t: 64.5,
      vel_lag1: 61.2,
      vel_lag2: 58.9,
      vel_lag4: 54.1,
      vel_media_4t: 60.4,
      vel_std_4t: 3.4,
      vel_mediana_depto_t: 46.8,
      tests: 4250,
      teselas_observadas_t: 48,
      historial_observado_4t: 4,
      sin_lag1: 0,
      sin_lag2: 0,
      sin_lag4: 0,
      poblacion_2020: 60735,
      superficie_km2: 11.1,
      pct_cobertura_4g_imputada: 100.0,
      en_punto_ciego_osiptel: 0
    }
  }
] as const
