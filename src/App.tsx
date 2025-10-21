import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileUploadStep } from './components/FileUploadStep'
import { DBMappingStep } from './components/DBMappingStep'
import { FieldConfigStep } from './components/FieldConfigStep'
import { JSONPreviewStep } from './components/JSONPreviewStep'
import { StepIndicator } from './components/StepIndicator'
import { useFormStore } from './store/formStore'

function App() {
  const [currentStep, setCurrentStep] = useState(1)
  const { fieldsData } = useFormStore()

  const steps = [
    { id: 1, name: 'Upload Fields', component: FileUploadStep },
    { id: 2, name: 'DB Mapping', component: DBMappingStep },
    { id: 3, name: 'Configure Fields', component: FieldConfigStep },
    { id: 4, name: 'Preview & Export', component: JSONPreviewStep },
  ]

  const CurrentStepComponent = steps[currentStep - 1].component

  const canProceed = () => {
    if (currentStep === 1) return fieldsData.length > 0
    return true
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Smart Dynamic Config Generator
          </h1>
          <p className="text-gray-600">
            Automate CPQ form configuration JSON generation from Figma or screenshots
          </p>
        </div>

        <StepIndicator steps={steps} currentStep={currentStep} />

        <div className="mt-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <CurrentStepComponent />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex justify-between mt-8">
          <button
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            disabled={currentStep === 1}
            className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentStep(Math.min(4, currentStep + 1))}
            disabled={currentStep === 4 || !canProceed()}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {currentStep === 4 ? 'Finished' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default App