import type { ModelId } from './models.constants'

export interface FeatureSpec {
  key: string
  label: string
  type: 'number' | 'integer' | 'select' | 'binary'
  unit?: string
  step?: string
  min?: number
  max?: number
  formula?: string
  description: string
  models: readonly ModelId[]
  isDerived: boolean
}

export const MODEL_FEATURE_SPECS: readonly FeatureSpec[] = [
  {
    key: 'departamento',
    label: 'Departamento',
    type: 'select',
    description: 'Región del Perú a la que pertenece el distrito.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: false
  },
  {
    key: 'vel_t',
    label: 'Velocidad actual',
    type: 'number',
    unit: 'Mbps',
    step: '0.01',
    min: 0.01,
    description:
      'Velocidad media de descarga móvil ponderada en el trimestre actual.',
    models: [
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: false
  },
  {
    key: 'log_vel_t',
    label: 'Velocidad actual (log)',
    type: 'number',
    step: '0.0001',
    min: 0,
    formula: 'ln(1 + vel_t)',
    description: 'Escala logarítmica de la velocidad de descarga actual.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: true
  },
  {
    key: 'log_vel_lag1',
    label: 'Velocidad hace 1 trimestre (log)',
    type: 'number',
    step: '0.0001',
    min: 0,
    formula: 'ln(1 + vel_t-1)',
    description:
      'Velocidad del trimestre inmediatamente anterior en escala log.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: true
  },
  {
    key: 'log_vel_lag2',
    label: 'Velocidad hace 2 trimestres (log)',
    type: 'number',
    step: '0.0001',
    min: 0,
    formula: 'ln(1 + vel_t-2)',
    description: 'Velocidad registrada dos trimestres atrás en escala log.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: true
  },
  {
    key: 'log_vel_lag4',
    label: 'Velocidad hace 1 año (log)',
    type: 'number',
    step: '0.0001',
    min: 0,
    formula: 'ln(1 + vel_t-4)',
    description: 'Referencia interanual de velocidad cuatro trimestres atrás.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: true
  },
  {
    key: 'log_vel_media_4t',
    label: 'Promedio móvil 4 trimestres (log)',
    type: 'number',
    step: '0.0001',
    min: 0,
    formula: 'ln(1 + media_4t)',
    description: 'Promedio móvil de descarga en los últimos cuatro trimestres.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: true
  },
  {
    key: 'vel_std_4t',
    label: 'Volatilidad 4 trimestres',
    type: 'number',
    unit: 'Mbps',
    step: '0.01',
    min: 0,
    description:
      'Desviación estándar de la velocidad durante los últimos cuatro trimestres.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: false
  },
  {
    key: 'log_vel_delta_1t',
    label: 'Variación trimestral (log · GBT)',
    type: 'number',
    step: '0.0001',
    formula: 'log_vel_t - log_vel_lag1',
    description: 'Cambio relativo de velocidad frente al trimestre anterior.',
    models: ['gbt_regressor'],
    isDerived: true
  },
  {
    key: 'variacion_log_t',
    label: 'Variación trimestral (log · GLM)',
    type: 'number',
    step: '0.0001',
    formula: 'log_vel_t - ln(1 + vel_t-1)',
    description: 'Cambio logarítmico trimestral utilizado por GLM Gamma.',
    models: ['glm_gamma_regressor'],
    isDerived: true
  },
  {
    key: 'delta_vel_1t',
    label: 'Variación trimestral',
    type: 'number',
    unit: 'Mbps',
    step: '0.01',
    formula: 'vel_t - vel_t-1',
    description:
      'Diferencia absoluta de velocidad respecto al trimestre previo.',
    models: ['huber_l2_interacciones', 'elastic_net_regressor'],
    isDerived: true
  },
  {
    key: 'vel_ratio_media_4t',
    label: 'Relación frente al promedio 4T',
    type: 'number',
    step: '0.001',
    min: 0,
    formula: 'vel_t / max(media_4t, 0.5)',
    description: 'Cociente entre la velocidad actual y su media reciente.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: true
  },
  {
    key: 'vel_ratio_depto_t',
    label: 'Relación frente a mediana regional',
    type: 'number',
    step: '0.001',
    min: 0,
    formula: 'vel_t / max(mediana_depto, 0.5)',
    description:
      'Desempeño relativo del distrito frente a la mediana de su departamento.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: true
  },
  {
    key: 'log_tests_t',
    label: 'Volumen de mediciones (log)',
    type: 'number',
    step: '0.0001',
    min: 0,
    formula: 'ln(1 + tests)',
    description:
      'Logaritmo de la cantidad de pruebas de velocidad registradas.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: true
  },
  {
    key: 'teselas_observadas_t',
    label: 'Zonas medidas',
    type: 'integer',
    unit: 'teselas',
    step: '1',
    min: 0,
    description: 'Número de cuadrículas con mediciones dentro del distrito.',
    models: [
      'gbt_regressor',
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: false
  },
  {
    key: 'quarter',
    label: 'Trimestre actual',
    type: 'integer',
    step: '1',
    min: 1,
    max: 4,
    description: 'Trimestre calendario de origen (1 a 4).',
    models: ['gbt_regressor'],
    isDerived: false
  },
  {
    key: 'quarter_objetivo',
    label: 'Trimestre objetivo',
    type: 'integer',
    step: '1',
    min: 1,
    max: 4,
    formula: '(quarter % 4) + 1',
    description: 'Trimestre calendario siguiente a estimar (1 a 4).',
    models: ['huber_l2_interacciones', 'elastic_net_regressor'],
    isDerived: true
  },
  {
    key: 'objetivo_t2',
    label: 'Indicador trimestre T2',
    type: 'binary',
    formula: '1 si objetivo es T2',
    description: 'Variable estacional para predicciones del segundo trimestre.',
    models: ['glm_gamma_regressor'],
    isDerived: true
  },
  {
    key: 'objetivo_t3',
    label: 'Indicador trimestre T3',
    type: 'binary',
    formula: '1 si objetivo es T3',
    description: 'Variable estacional para predicciones del tercer trimestre.',
    models: ['glm_gamma_regressor'],
    isDerived: true
  },
  {
    key: 'objetivo_t4',
    label: 'Indicador trimestre T4',
    type: 'binary',
    formula: '1 si objetivo es T4',
    description: 'Variable estacional para predicciones del cuarto trimestre.',
    models: ['glm_gamma_regressor'],
    isDerived: true
  },
  {
    key: 'historial_observado_4t',
    label: 'Trimestres con dato (últimos 4)',
    type: 'integer',
    step: '1',
    min: 1,
    max: 4,
    description: 'Cantidad de trimestres con medición válida en el último año.',
    models: [
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: false
  },
  {
    key: 'sin_lag1',
    label: 'Sin dato en t-1',
    type: 'binary',
    description: 'Indica si faltó medición en el trimestre anterior.',
    models: [
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: false
  },
  {
    key: 'sin_lag2',
    label: 'Sin dato en t-2',
    type: 'binary',
    description: 'Indica si faltó medición dos trimestres atrás.',
    models: [
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: false
  },
  {
    key: 'sin_lag4',
    label: 'Sin dato en t-4',
    type: 'binary',
    description: 'Indica si faltó medición un año atrás.',
    models: [
      'glm_gamma_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: false
  },
  {
    key: 'log_poblacion_2020',
    label: 'Población distrital (log)',
    type: 'number',
    step: '0.0001',
    min: 0,
    formula: 'ln(1 + poblacion)',
    description: 'Logaritmo de la población estimada del distrito.',
    models: [
      'gbt_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: true
  },
  {
    key: 'superficie_km2',
    label: 'Superficie distrital',
    type: 'number',
    unit: 'km²',
    step: '0.01',
    min: 0.01,
    description: 'Área geográfica del distrito en kilómetros cuadrados.',
    models: [
      'gbt_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: false
  },
  {
    key: 'log_densidad_hab_km2',
    label: 'Densidad poblacional (log)',
    type: 'number',
    step: '0.0001',
    min: 0,
    formula: 'ln(1 + hab / km²)',
    description: 'Logaritmo de habitantes por kilómetro cuadrado.',
    models: [
      'gbt_regressor',
      'huber_l2_interacciones',
      'elastic_net_regressor'
    ],
    isDerived: true
  },
  {
    key: 'pct_cobertura_4g_imputada',
    label: 'Cobertura 4G declarada',
    type: 'number',
    unit: '%',
    step: '0.1',
    min: 0,
    max: 100,
    description: 'Porcentaje de centros poblados con presencia 4G reportada.',
    models: ['gbt_regressor'],
    isDerived: false
  },
  {
    key: 'en_punto_ciego_osiptel',
    label: 'Sin reporte oficial de cobertura',
    type: 'binary',
    description: 'Indica si el distrito no cuenta con reporte de operadoras.',
    models: ['gbt_regressor'],
    isDerived: false
  }
] as const
