export type ModelId =
  | 'gbt_regressor'
  | 'glm_gamma_regressor'
  | 'huber_l2_interacciones'
  | 'elastic_net_regressor'

export interface ModelDefinition {
  id: ModelId
  shortName: string
  displayName: string
  subtitle: string
  author: string
  accent: string
  requiredFeatures: readonly string[]
}

export const MODELS: readonly ModelDefinition[] = [
  {
    id: 'gbt_regressor',
    shortName: 'GBT',
    displayName: 'GBTRegressor',
    subtitle: 'Árboles potenciados con calibración logarítmica',
    author: 'Eddu',
    accent: '#60A5FA',
    requiredFeatures: [
      'departamento',
      'log_vel_t',
      'log_vel_lag1',
      'log_vel_lag2',
      'log_vel_lag4',
      'log_vel_media_4t',
      'vel_std_4t',
      'log_vel_delta_1t',
      'vel_ratio_media_4t',
      'vel_ratio_depto_t',
      'log_tests_t',
      'teselas_observadas_t',
      'quarter',
      'log_poblacion_2020',
      'superficie_km2',
      'log_densidad_hab_km2',
      'pct_cobertura_4g_imputada',
      'en_punto_ciego_osiptel'
    ]
  },
  {
    id: 'glm_gamma_regressor',
    shortName: 'GLM',
    displayName: 'GLM Gamma',
    subtitle: 'Regresión Gamma multiplicativa con enlace logarítmico',
    author: 'Jeancarlo Morales Robles',
    accent: '#34D399',
    requiredFeatures: [
      'departamento',
      'vel_t',
      'log_vel_t',
      'log_vel_lag1',
      'log_vel_lag2',
      'log_vel_lag4',
      'log_vel_media_4t',
      'vel_std_4t',
      'variacion_log_t',
      'vel_ratio_media_4t',
      'vel_ratio_depto_t',
      'log_tests_t',
      'teselas_observadas_t',
      'historial_observado_4t',
      'sin_lag1',
      'sin_lag2',
      'sin_lag4',
      'objetivo_t2',
      'objetivo_t3',
      'objetivo_t4'
    ]
  },
  {
    id: 'huber_l2_interacciones',
    shortName: 'Huber',
    displayName: 'Huber + L2',
    subtitle: 'Regresión lineal robusta con interacciones',
    author: 'Alba Malca',
    accent: '#A78BFA',
    requiredFeatures: [
      'departamento',
      'vel_t',
      'log_vel_t',
      'log_vel_lag1',
      'log_vel_lag2',
      'log_vel_lag4',
      'log_vel_media_4t',
      'vel_std_4t',
      'delta_vel_1t',
      'vel_ratio_media_4t',
      'vel_ratio_depto_t',
      'log_tests_t',
      'teselas_observadas_t',
      'quarter_objetivo',
      'historial_observado_4t',
      'sin_lag1',
      'sin_lag2',
      'sin_lag4',
      'log_poblacion_2020',
      'superficie_km2',
      'log_densidad_hab_km2'
    ]
  },
  {
    id: 'elastic_net_regressor',
    shortName: 'Elastic Net',
    displayName: 'Elastic Net',
    subtitle: 'Regresión lineal regularizada L1 y L2',
    author: 'Cindy Montoya',
    accent: '#F472B6',
    requiredFeatures: [
      'departamento',
      'vel_t',
      'log_vel_t',
      'log_vel_lag1',
      'log_vel_lag2',
      'log_vel_lag4',
      'log_vel_media_4t',
      'vel_std_4t',
      'delta_vel_1t',
      'vel_ratio_media_4t',
      'vel_ratio_depto_t',
      'log_tests_t',
      'teselas_observadas_t',
      'quarter_objetivo',
      'historial_observado_4t',
      'sin_lag1',
      'sin_lag2',
      'sin_lag4',
      'log_poblacion_2020',
      'superficie_km2',
      'log_densidad_hab_km2'
    ]
  }
] as const

export const MODEL_MAP: Record<ModelId, ModelDefinition> = Object.fromEntries(
  MODELS.map(model => [model.id, model])
) as Record<ModelId, ModelDefinition>

export const ALL_MODEL_IDS: ModelId[] = MODELS.map(model => model.id)
