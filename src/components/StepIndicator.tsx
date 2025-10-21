import { Check } from 'lucide-react'
import { motion } from 'framer-motion'

interface Step {
  id: number
  name: string
}

interface StepIndicatorProps {
  steps: Step[]
  currentStep: number
}

export function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  return (
    <div className="flex items-center justify-center">
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center">
          <div className="flex flex-col items-center">
            <motion.div
              initial={false}
              animate={{
                scale: currentStep === step.id ? 1.1 : 1,
                backgroundColor: currentStep >= step.id ? '#2563eb' : '#e5e7eb',
              }}
              className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold ${
                currentStep >= step.id ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              {currentStep > step.id ? (
                <Check className="w-6 h-6" />
              ) : (
                step.id
              )}
            </motion.div>
            <span className="mt-2 text-sm font-medium text-gray-700">
              {step.name}
            </span>
          </div>
          {index < steps.length - 1 && (
            <div
              className={`w-24 h-1 mx-2 mb-6 ${
                currentStep > step.id ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  )
}