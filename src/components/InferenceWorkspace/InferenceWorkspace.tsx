import { Toaster } from 'sonner'

import EndpointDialog from '@/components/EndpointDialog'
import PeruMap from '@/components/PeruMap'
import ResultsSection from '@/components/ResultsSection'
import { TooltipProvider } from '@/components/ui/tooltip'

import { useInferenceWorkspace } from '@/hooks/use-inference-workspace'

import FeatureTable from './FeatureTable'
import ModelSelector from './ModelSelector'

export default function InferenceWorkspace() {
  const {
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
  } = useInferenceWorkspace()

  return (
    <TooltipProvider>
      <Toaster
        position='bottom-center'
        toastOptions={{
          style: {
            background: '#12141a',
            border: '1px solid rgba(255,255,255,0.22)',
            color: '#f5f6f8',
            fontFamily: 'var(--font-sans)',
            fontSize: '0.84rem'
          }
        }}
      />

      <main className='relative z-10 mx-auto w-full max-w-220 space-y-16 px-5 pt-6 pb-28 sm:px-6'>
        <PeruMap
          districts={districts}
          departments={departments}
          sourceQuarter={sourceQuarter}
          targetQuarter={targetQuarter}
          isLoadingData={isLoadingDistricts}
          dataError={districtsError}
          selectedUbigeo={selectedUbigeo}
          onSelectDistrict={district => selectDistrictRecord(district)}
          onQuickPredict={handleRunInference}
          isRunningInference={isRunning}
        />

        <ModelSelector
          selectedModels={selectedModels}
          onToggleModel={toggleModel}
        />

        <FeatureTable
          selectedModels={selectedModels}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          rawInput={rawInput}
          onUpdateRaw={updateRawField}
          autoDerive={autoDerive}
          onToggleAutoDerive={setAutoDerive}
          effectiveFeatures={effectiveFeatures}
          visibleFeatures={visibleFeatures}
          onUpdateDirectFeature={updateDirectFeature}
          validationErrors={validationErrors}
          isRunning={isRunning}
          onReset={handleReset}
          onOpenEndpoint={() => setDialogOpen(true)}
          onRunInference={handleRunInference}
        />

        {result && (
          <ResultsSection
            response={result}
            distritoLabel={rawInput.distritoLabel || rawInput.ubigeo}
            departamento={String(effectiveFeatures.departamento)}
            isSufficient={isSufficient}
            onRerun={handleRunInference}
          />
        )}
      </main>

      <EndpointDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        config={endpointConfig}
        onChange={setEndpointConfig}
        currentPayload={currentPayload}
      />
    </TooltipProvider>
  )
}
