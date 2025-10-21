import { useState } from 'react'
import { useFormStore } from '../store/formStore'
import { FieldData, ValidationRule, DropdownOption, ScreenContext } from '../types'
import { Edit2, Plus, Trash2, CheckCircle2, AlertCircle, Settings2, Database, Code } from 'lucide-react'

export function FieldConfigStep() {
  const { fieldsData, updateField } = useFormStore()
  const [editingField, setEditingField] = useState<number | null>(null)

  const handleScreenToggle = (index: number, screen: ScreenContext) => {
    const field = fieldsData[index]
    const screens = field.screens.includes(screen)
      ? field.screens.filter(s => s !== screen)
      : [...field.screens, screen]
    
    // Auto-detect computed fields
    const inCreate = screens.includes('create')
    const inViewOrEdit = screens.includes('view') || screens.includes('edit')
    const isComputed = inCreate && !inViewOrEdit
    
    updateField(index, { 
      screens,
      type: isComputed ? 'computed' : field.type === 'computed' ? 'text' : field.type
    })
  }

  const handleToggleComputed = (index: number) => {
    const field = fieldsData[index]
    if (field.type === 'computed') {
      updateField(index, { type: 'text' })
    } else {
      updateField(index, { type: 'computed' })
    }
  }

  const handleAddValidation = (index: number) => {
    const field = fieldsData[index]
    const newValidation: ValidationRule = { type: 'required', message: '' }
    updateField(index, {
      validations: [...(field.validations || []), newValidation]
    })
  }

  const handleRemoveValidation = (fieldIndex: number, valIndex: number) => {
    const field = fieldsData[fieldIndex]
    const validations = field.validations?.filter((_, i) => i !== valIndex)
    updateField(fieldIndex, { validations })
  }

  const handleAddDropdownOption = (index: number) => {
    const field = fieldsData[index]
    const newOption: DropdownOption = { label: '', value: '' }
    updateField(index, {
      dropdownOptions: [...(field.dropdownOptions || []), newOption]
    })
  }

  const handleRemoveDropdownOption = (fieldIndex: number, optIndex: number) => {
    const field = fieldsData[fieldIndex]
    const dropdownOptions = field.dropdownOptions?.filter((_, i) => i !== optIndex)
    updateField(fieldIndex, { dropdownOptions })
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        Step 3: Configure Fields
      </h2>

      <div className="space-y-4">
        {fieldsData.map((field, index) => (
          <div
            key={index}
            className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
          >
            <div
              className="bg-gray-50 px-6 py-4 flex items-center justify-between cursor-pointer"
              onClick={() => setExpandedField(expandedField === index ? null : index)}
            >
              <div className="flex items-center gap-4 flex-1">
                <Settings className="w-5 h-5 text-gray-400" />
                <div>
                  <h3 className="font-semibold text-gray-900">{field.label}</h3>
                  <p className="text-sm text-gray-500">
                    {field.section} {field.subsection && `→ ${field.subsection}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-500">{field.type}</span>
                {expandedField === index ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </div>
            </div>

            {expandedField === index && (
              <div className="p-6 space-y-6 bg-white">
                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Label
                    </label>
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateField(index, { label: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type
                    </label>
                    <select
                      value={field.type}
                      onChange={(e) => updateField(index, { type: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="text">Text</option>
                      <option value="number">Number</option>
                      <option value="email">Email</option>
                      <option value="date">Date</option>
                      <option value="dropdown">Dropdown</option>
                      <option value="checkbox">Checkbox</option>
                      <option value="textarea">Textarea</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Placeholder
                    </label>
                    <input
                      type="text"
                      value={field.placeholder || ''}
                      onChange={(e) => updateField(index, { placeholder: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      DB Field
                    </label>
                    <input
                      type="text"
                      value={field.dbField || ''}
                      onChange={(e) => updateField(index, { dbField: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                    />
                  </div>
                </div>

                {/* Screen Context */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Screen Context
                  </label>
                  <div className="flex gap-4">
                    {(['create', 'view', 'edit'] as ScreenContext[]).map((screen) => (
                      <label key={screen} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={field.screens.includes(screen)}
                          onChange={() => handleScreenToggle(index, screen)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700 capitalize">{screen}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Validations */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700">
                      Validation Rules
                    </label>
                    <button
                      onClick={() => handleAddValidation(index)}
                      className="flex items-center gap-1 px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Add Rule
                    </button>
                  </div>
                  <div className="space-y-2">
                    {field.validations?.map((validation, valIndex) => (
                      <div key={valIndex} className="flex gap-2 items-center bg-gray-50 p-3 rounded-lg">
                        <select
                          value={validation.type}
                          onChange={(e) => {
                            const validations = [...(field.validations || [])]
                            validations[valIndex] = { ...validations[valIndex], type: e.target.value as any }
                            updateField(index, { validations })
                          }}
                          className="px-3 py-1 border border-gray-300 rounded text-sm"
                        >
                          <option value="required">Required</option>
                          <option value="min">Min</option>
                          <option value="max">Max</option>
                          <option value="regex">Regex</option>
                          <option value="fieldComparison">Field Comparison</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Value"
                          value={validation.value || ''}
                          onChange={(e) => {
                            const validations = [...(field.validations || [])]
                            validations[valIndex] = { ...validations[valIndex], value: e.target.value }
                            updateField(index, { validations })
                          }}
                          className="flex-1 px-3 py-1 border border-gray-300 rounded text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Error message"
                          value={validation.message || ''}
                          onChange={(e) => {
                            const validations = [...(field.validations || [])]
                            validations[valIndex] = { ...validations[valIndex], message: e.target.value }
                            updateField(index, { validations })
                          }}
                          className="flex-1 px-3 py-1 border border-gray-300 rounded text-sm"
                        />
                        <button
                          onClick={() => handleRemoveValidation(index, valIndex)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Dropdown Options */}
                {field.type === 'dropdown' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-gray-700">
                        Dropdown Options
                      </label>
                      <button
                        onClick={() => handleAddDropdownOption(index)}
                        className="flex items-center gap-1 px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        Add Option
                      </button>
                    </div>
                    <div className="space-y-2">
                      {field.dropdownOptions?.map((option, optIndex) => (
                        <div key={optIndex} className="flex gap-2 items-center bg-gray-50 p-3 rounded-lg">
                          <input
                            type="text"
                            placeholder="Label"
                            value={option.label}
                            onChange={(e) => {
                              const dropdownOptions = [...(field.dropdownOptions || [])]
                              dropdownOptions[optIndex] = { ...dropdownOptions[optIndex], label: e.target.value }
                              updateField(index, { dropdownOptions })
                            }}
                            className="flex-1 px-3 py-1 border border-gray-300 rounded text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Value"
                            value={option.value}
                            onChange={(e) => {
                              const dropdownOptions = [...(field.dropdownOptions || [])]
                              dropdownOptions[optIndex] = { ...dropdownOptions[optIndex], value: e.target.value }
                              updateField(index, { dropdownOptions })
                            }}
                            className="flex-1 px-3 py-1 border border-gray-300 rounded text-sm"
                          />
                          <button
                            onClick={() => handleRemoveDropdownOption(index, optIndex)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Computed Field Config */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Computed Field Configuration (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Expression (e.g., field1 + field2)"
                    value={field.computedConfig?.expression || ''}
                    onChange={(e) => {
                      updateField(index, {
                        computedConfig: {
                          ...field.computedConfig,
                          expression: e.target.value
                        }
                      })
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm font-mono"
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}