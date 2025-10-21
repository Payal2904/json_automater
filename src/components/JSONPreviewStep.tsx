import { useEffect, useState } from 'react'
import { useFormStore } from '../store/formStore'
import { Download, Save, CheckCircle, XCircle, Eye, Copy, FileJson } from 'lucide-react'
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
      if (!formConfig || formConfig.length === 0) {
        setValidationError('No configuration generated')
        setIsValid(false)
        return
      }
      
      // Basic validation checks
      for (const field of formConfig) {
        if (!field._id || !field.field || !field.screen_contexts || !field.section) {
          throw new Error(`Invalid field structure for ${field._id || 'unknown field'}`)
        }
        if (!field.field.label || !field.field.type || !field.field.ui_config) {
          throw new Error(`Missing required properties in field: ${field._id}`)
        }
      }
      
      setValidationError(null)
      setIsValid(true)
    } catch (error: any) {
      setValidationError(error.message)
      setIsValid(false)
    }
  }
  
  const handleCopy = async () => {
    if (!formConfig) return
    try {
      await navigator.clipboard.writeText(JSON.stringify(formConfig, null, 2))
      alert('JSON copied to clipboard!')
    } catch (error) {
      alert('Failed to copy to clipboard')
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

      {/* Stats */}
      {formConfig && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="text-sm text-blue-600 font-medium">Total Fields</div>
            <div className="text-2xl font-bold text-blue-900">{formConfig.length}</div>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="text-sm text-green-600 font-medium">With Transforms</div>
            <div className="text-2xl font-bold text-green-900">
              {formConfig.filter(f => f.field.output_transform).length}
            </div>
          </div>
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="text-sm text-purple-600 font-medium">Computed Fields</div>
            <div className="text-2xl font-bold text-purple-900">
              {formConfig.filter(f => f.field.type === 'computed').length}
            </div>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="text-sm text-orange-600 font-medium">Unique Sections</div>
            <div className="text-2xl font-bold text-orange-900">
              {new Set(formConfig.map(f => f.section)).size}
            </div>
          </div>
        </div>
      )}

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
          onClick={handleCopy}
          disabled={!formConfig}
          className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
        >
          <Copy className="w-5 h-5" />
          Copy JSON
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
          disabled={!formConfig}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
        >
          <Download className="w-5 h-5" />
          Download JSON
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
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FileJson className="w-5 h-5 text-gray-600" />
            <h3 className="text-lg font-semibold text-gray-900">CPQ Configuration JSON</h3>
          </div>
          {formConfig && (
            <span className="text-sm text-gray-500">
              {JSON.stringify(formConfig).length.toLocaleString()} characters
            </span>
          )}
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