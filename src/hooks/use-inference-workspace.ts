import * as React from 'react'
import { toast } from 'sonner'

import type { FeatureVector } from '@/helpers/features.helpers'
import {
  buildSageMakerPayload,
  deriveAllModelFeatures,
  rawDistrictSchema
} from '@/helpers/features.helpers'
import {
  DEFAULT_ENDPOINT_CONFIG,
  type EndpointConfig,
  type InferenceResponse,
  invokeModels
} from '@/helpers/inference.helpers'

import {
  DISTRICT_PRESETS,
  type RawDistrictInput
} from '@/constants/districts.constants'
import { MODEL_FEATURE_SPECS } from '@/constants/features.constants'
import {
  ALL_MODEL_IDS,
  MODEL_MAP,
  type ModelId
} from '@/constants/models.constants'

export function useInferenceWorkspace() {
  const [selectedModels, setSelectedModels] =
    React.useState<ModelId[]>(ALL_MODEL_IDS)
  const [activeTab, setActiveTab] = React.useState<'all' | ModelId>('all')
  const [activePresetId, setActivePresetId] = React.useState<string>(
    DISTRICT_PRESETS[0].id
  )
  const [rawInput, setRawInput] = React.useState<RawDistrictInput>(
    DISTRICT_PRESETS[0].data
  )
  const [autoDerive, setAutoDerive] = React.useState<boolean>(true)
  const [manualFeatures, setManualFeatures] = React.useState<FeatureVector>(
    () => deriveAllModelFeatures(DISTRICT_PRESETS[0].data)
  )
  const [endpointConfig, setEndpointConfig] = React.useState<EndpointConfig>(
    DEFAULT_ENDPOINT_CONFIG
  )
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [isRunning, setIsRunning] = React.useState(false)
  const [validationErrors, setValidationErrors] = React.useState<string[]>([])
  const [result, setResult] = React.useState<InferenceResponse | null>(null)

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

  const applyPreset = (presetId: string) => {
    const preset = DISTRICT_PRESETS.find(item => item.id === presetId)

    if (!preset) return

    setActivePresetId(preset.id)
    setRawInput(preset.data)
    setManualFeatures(deriveAllModelFeatures(preset.data))
    setValidationErrors([])
  }

  const updateRawField = <K extends keyof RawDistrictInput>(
    field: K,
    value: RawDistrictInput[K]
  ) => {
    setActivePresetId('custom')
    setRawInput(prev => ({ ...prev, [field]: value }))
  }

  const updateDirectFeature = (key: string, value: string | number) => {
    setAutoDerive(false)
    setActivePresetId('custom')
    setManualFeatures(prev => ({
      ...prev,
      [key]: value,
      ...(key === 'vel_t' ? { vel_origen_mbps: Number(value) || 0 } : {})
    }))
  }

  const handleReset = () => {
    applyPreset(DISTRICT_PRESETS[0].id)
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
          : 'No se pudo completar la estimación.'

      setValidationErrors([message])
      toast.error(message)
    } finally {
      setIsRunning(false)
    }
  }

  return {
    selectedModels,
    activeTab,
    setActiveTab,
    activePresetId,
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
    applyPreset,
    updateRawField,
    updateDirectFeature,
    handleReset,
    handleRunInference
  }
}
