import * as React from 'react'
import { toast } from 'sonner'

import type { FeatureVector } from '@/helpers/features.helpers'
import {
  buildSageMakerPayload,
  deriveAllModelFeatures,
  rawDistrictSchema
} from '@/helpers/features.helpers'
import type {
  EndpointConfig,
  InferenceResponse
} from '@/helpers/inference.helpers'
import {
  DEFAULT_ENDPOINT_CONFIG,
  fetchProductionDistricts,
  invokeModels
} from '@/helpers/inference.helpers'

import type {
  DepartmentSummary,
  DistrictRecord,
  RawDistrictInput
} from '@/constants/districts.constants'
import {
  EMPTY_DISTRICT_INPUT,
  districtRecordToRawInput
} from '@/constants/districts.constants'
import { MODEL_FEATURE_SPECS } from '@/constants/features.constants'
import type { ModelId } from '@/constants/models.constants'
import { ALL_MODEL_IDS, MODEL_MAP } from '@/constants/models.constants'

const DEFAULT_UBIGEO = '120303'

export function useInferenceWorkspace() {
  const [districts, setDistricts] = React.useState<DistrictRecord[]>([])
  const [departments, setDepartments] = React.useState<
    Record<string, DepartmentSummary>
  >({})
  const [sourceQuarter, setSourceQuarter] = React.useState('2026-T1')
  const [targetQuarter, setTargetQuarter] = React.useState('2026-T2')
  const [isLoadingDistricts, setIsLoadingDistricts] = React.useState(true)
  const [districtsError, setDistrictsError] = React.useState<string | null>(
    null
  )

  const [selectedModels, setSelectedModels] =
    React.useState<ModelId[]>(ALL_MODEL_IDS)
  const [activeTab, setActiveTab] = React.useState<'all' | ModelId>('all')
  const [selectedUbigeo, setSelectedUbigeo] =
    React.useState<string>(DEFAULT_UBIGEO)
  const [rawInput, setRawInput] =
    React.useState<RawDistrictInput>(EMPTY_DISTRICT_INPUT)
  const [autoDerive, setAutoDerive] = React.useState<boolean>(true)
  const [manualFeatures, setManualFeatures] = React.useState<FeatureVector>(
    () => deriveAllModelFeatures(EMPTY_DISTRICT_INPUT)
  )
  const [endpointConfig, setEndpointConfig] = React.useState<EndpointConfig>(
    DEFAULT_ENDPOINT_CONFIG
  )
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [isRunning, setIsRunning] = React.useState(false)
  const [validationErrors, setValidationErrors] = React.useState<string[]>([])
  const [result, setResult] = React.useState<InferenceResponse | null>(null)

  const selectDistrictRecord = React.useCallback(
    (
      district: DistrictRecord,
      deptMap: Record<string, DepartmentSummary> = departments
    ) => {
      const deptMed = deptMap[district.departamento]?.median_vel_t ?? null
      const nextRaw = districtRecordToRawInput(district, deptMed)

      setSelectedUbigeo(district.ubigeo)
      setRawInput(nextRaw)
      setManualFeatures(deriveAllModelFeatures(nextRaw))
      setValidationErrors([])
    },
    [departments]
  )

  React.useEffect(() => {
    let active = true

    setIsLoadingDistricts(true)
    setDistrictsError(null)

    fetchProductionDistricts(endpointConfig.baseUrl)
      .then(data => {
        if (!active) return

        setDistricts(data.districts)
        setDepartments(data.departments)
        setSourceQuarter(data.source_quarter)
        setTargetQuarter(data.target_quarter)

        const initial =
          data.districts.find(d => d.ubigeo === DEFAULT_UBIGEO) ??
          data.districts.find(d => d.has_telemetry) ??
          data.districts[0]

        if (initial) {
          selectDistrictRecord(initial, data.departments)
        }
      })
      .catch(err => {
        if (!active) return

        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo cargar el catálogo de distritos.'

        setDistrictsError(msg)
        toast.error(msg)
      })
      .finally(() => {
        if (active) setIsLoadingDistricts(false)
      })

    return () => {
      active = false
    }
  }, [endpointConfig.baseUrl])

  const derivedFeatures = React.useMemo(
    () => deriveAllModelFeatures(rawInput),
    [rawInput]
  )
  const effectiveFeatures = autoDerive ? derivedFeatures : manualFeatures

  React.useEffect(() => {
    if (autoDerive) {
      setManualFeatures(derivedFeatures)
    }
  }, [autoDerive, derivedFeatures])

  React.useEffect(() => {
    const handler = (ev: Event) => {
      const id = (ev as CustomEvent<{ id: string }>).detail?.id

      if (!id) return

      if (id === 'endpoint') {
        setDialogOpen(true)

        return
      }

      if (id === 'district') {
        document.getElementById('peru-map-section')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        })

        return
      }

      if (ALL_MODEL_IDS.includes(id as ModelId)) {
        const modelId = id as ModelId

        setActiveTab(modelId)
        setSelectedModels(prev =>
          prev.includes(modelId) ? prev : [...prev, modelId]
        )
        document.getElementById('feature-table-section')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        })
      }
    }

    window.addEventListener('at:focus-keycap', handler)

    return () => window.removeEventListener('at:focus-keycap', handler)
  }, [])

  const currentPayload = React.useMemo(
    () =>
      buildSageMakerPayload(
        selectedModels,
        effectiveFeatures,
        endpointConfig.persistToGold
      ),
    [selectedModels, effectiveFeatures, endpointConfig.persistToGold]
  )

  const isSufficient =
    rawInput.tests >= 10 && rawInput.teselas_observadas_t >= 2

  const visibleFeatures = React.useMemo(() => {
    if (activeTab === 'all') {
      return MODEL_FEATURE_SPECS.filter(feature =>
        feature.models.some(model => selectedModels.includes(model))
      )
    }

    const requiredSet = new Set(MODEL_MAP[activeTab].requiredFeatures)

    return MODEL_FEATURE_SPECS.filter(feature => requiredSet.has(feature.key))
  }, [activeTab, selectedModels])

  const toggleModel = (modelId: ModelId) => {
    setSelectedModels(prev => {
      if (prev.includes(modelId)) {
        if (prev.length === 1) {
          toast.info('Mantén al menos un modelo activo.')

          return prev
        }

        return prev.filter(id => id !== modelId)
      }

      return [...prev, modelId]
    })
  }

  const updateRawField = <K extends keyof RawDistrictInput>(
    field: K,
    value: RawDistrictInput[K]
  ) => {
    setRawInput(prev => ({ ...prev, [field]: value }))
  }

  const updateDirectFeature = (key: string, value: string | number) => {
    setAutoDerive(false)
    setManualFeatures(prev => ({
      ...prev,
      [key]: value,
      ...(key === 'vel_t' ? { vel_origen_mbps: Number(value) || 0 } : {})
    }))
  }

  const handleReset = () => {
    const current =
      districts.find(d => d.ubigeo === selectedUbigeo) ?? districts[0]

    if (current) {
      selectDistrictRecord(current)
    }

    setAutoDerive(true)
    setSelectedModels(ALL_MODEL_IDS)
    setActiveTab('all')
    setResult(null)
  }

  const handleRunInference = async () => {
    setValidationErrors([])

    if (autoDerive) {
      const parsed = rawDistrictSchema.safeParse(rawInput)

      if (!parsed.success) {
        const errs = parsed.error.issues.map(issue => issue.message)

        setValidationErrors(errs)
        toast.error('Revisa los valores ingresados antes de continuar.')

        return
      }
    }

    setIsRunning(true)

    try {
      const response = await invokeModels(
        selectedModels,
        effectiveFeatures,
        endpointConfig
      )

      setResult(response)

      if (response.errors.length > 0) {
        toast.warning(
          `Inferencia parcial: ${response.errors.map(e => e.modelo).join(', ')} reportaron error.`
        )
      } else {
        toast.success(
          `Inferencia completada en ${(response.latencyMs / 1000).toFixed(1)}s`
        )
      }

      setTimeout(() => {
        document.getElementById('results-section')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        })
      }, 120)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo completar la inferencia en SageMaker.'

      setValidationErrors([message])
      toast.error(message)
    } finally {
      setIsRunning(false)
    }
  }

  return {
    districts,
    departments,
    sourceQuarter,
    targetQuarter,
    isLoadingDistricts,
    districtsError,
    selectedUbigeo,
    selectDistrictRecord,
    selectedModels,
    activeTab,
    setActiveTab,
    rawInput,
    autoDerive,
    setAutoDerive,
    effectiveFeatures,
    endpointConfig,
    setEndpointConfig,
    dialogOpen,
    setDialogOpen,
    isRunning,
    validationErrors,
    result,
    currentPayload,
    isSufficient,
    visibleFeatures,
    toggleModel,
    updateRawField,
    updateDirectFeature,
    handleReset,
    handleRunInference
  }
}
