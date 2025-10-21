import { useEffect, useState } from 'react'
import { useFormStore } from '../store/formStore'
import { FormConfigSchema } from '../schemas/formSchema'
import { Download, Save, CheckCircle, XCircle, Eye } from 'lucide-react'
import ReactJson from '@microlink/react-json-view'

export function JSONPreviewStep() {
  const { formConfig, generateConfig, saveConfig, exportConfig } = useFormStore()
  const [validationError, setValidationError] = useState<string | null>(null)
  const [isValid, setIsValid] = useState<boolean>(false)

  useEffect(() => {
    generateConfig()
  }, [generateConfig])

  const handleValidate = () => {
    try {
      if (!formConfig) {
        setValidationError('No configuration generated')
        setIsValid(false)
        return
      }
      FormConfigSchema.parse(formConfig)
      setValidationError(null)
      setIsValid(true)
    } catch (error: any) {
      setValidationError(error.message)
      setIsValid(false)
    }
  }

  const handleSave = () => {
    saveConfig()
    alert('Configuration saved to localStorage!')
  }

  const handleExport = () => {
    exportConfig()
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        Step 4: Preview & Export JSON Configuration
      </h2>

      {/* Action Buttons */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={handleValidate}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
        >
          <CheckCircle className="w-5 h-5" />
          Validate JSON
        </button>
        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
        >
          <Save className="w-5 h-5" />
          Save to LocalStorage
        </button>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          <Download className="w-5 h-5" />
          Export JSON
        </button>
      </div>

      {/* Validation Status */}
      {validationError !== null && (
        <div className={`p-4 rounded-lg mb-6 ${isValid ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
          <div className="flex items-center gap-2">
            {isValid ? (
              <>
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="text-green-800 font-medium">Valid Configuration!</span>
              </>
            ) : (
              <>
                <XCircle className="w-5 h-5 text-red-600" />
                <div>
                  <span className="text-red-800 font-medium">Validation Error:</span>
                  <p className="text-red-700 text-sm mt-1">{validationError}</p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* JSON Preview */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Eye className="w-5 h-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-900">JSON Preview</h3>
        </div>
        <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 overflow-auto max-h-[600px]">
          {formConfig ? (
            <ReactJson
              src={formConfig}
              theme="rjv-default"
              collapsed={2}
              displayDataTypes={false}
              enableClipboard={true}
              displayObjectSize={true}
              name="formConfig"
            />
          ) : (
            <p className="text-gray-500">No configuration available. Please complete previous steps.</p>
          )}
        </div>
      </div>
    </div>
  )
}