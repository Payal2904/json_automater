import { useState, useEffect } from 'react'
import { Upload, Database, Trash2, FileCode, CheckCircle2, AlertCircle } from 'lucide-react'
import * as XLSX from 'xlsx'
import * as yaml from 'js-yaml'
import Fuse from 'fuse.js'
import { useFormStore } from '../store/formStore'
import { DBMapping, YAMLSchemaPath, DBSuggestion, OutputTransform } from '../types'

export function DBMappingStep() {
  const [mappings, setMappings] = useState<DBMapping[]>([])
  const [schemaPaths, setSchemaPaths] = useState<YAMLSchemaPath[]>([])
  const [yamlUploaded, setYamlUploaded] = useState(false)
  const { fieldsData, updateField } = useFormStore()

  // Parse YAML schema recursively
  const parseYAMLSchema = (obj: any, prefix = ''): YAMLSchemaPath[] => {
    const paths: YAMLSchemaPath[] = []

    if (typeof obj !== 'object' || obj === null) return paths

    for (const [key, value] of Object.entries(obj)) {
      const currentPath = prefix ? `${prefix}.${key}` : key

      // Check if this is an array type with nested objects
      if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object') {
        paths.push({
          path: currentPath,
          isArray: true,
          arrayType: key,
        })
        
        // Parse array items with type annotation
        const arrayItem = value[0]
        if (arrayItem.type) {
          for (const [itemKey, itemValue] of Object.entries(arrayItem)) {
            if (itemKey !== 'type') {
              paths.push({
                path: `${currentPath}.type:${arrayItem.type},${itemKey}`,
                isArray: true,
                arrayType: key,
              })
            }
          }
        }
      } else if (typeof value === 'object' && value !== null) {
        paths.push({ path: currentPath })
        paths.push(...parseYAMLSchema(value, currentPath))
      } else {
        paths.push({ path: currentPath })
      }
    }

    return paths
  }

  // Handle YAML schema upload
  const handleYAMLUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const yamlContent = evt.target?.result as string
        const parsed = yaml.load(yamlContent) as any
        const paths = parseYAMLSchema(parsed)
        setSchemaPaths(paths)
        setYamlUploaded(true)
      } catch (error) {
        alert('Error parsing YAML: ' + (error as Error).message)
      }
    }
    reader.readAsText(file)
  }

  // Handle Excel DB mapping upload
  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (evt) => {
      const data = evt.target?.result
      const workbook = XLSX.read(data, { type: 'binary' })
      const sheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[sheetName]
      const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[]

      const parsed: DBMapping[] = jsonData.map((row) => ({
        columnName: row['Field Name'] || row.fieldName || row.FieldName || row['Column Name'] || row.columnName || '',
        dbField: row['DB Mapping'] || row['DB Path'] || row['DB Field'] || row.dbField || row.DBField || '',
      }))

      setMappings(parsed)
    }
    reader.readAsBinaryString(file)
  }

  // Perform fuzzy matching when both YAML and Excel are uploaded
  useEffect(() => {
    if (schemaPaths.length === 0 || mappings.length === 0) return

    const fuse = new Fuse(schemaPaths, {
      keys: ['path'],
      threshold: 0.4,
      includeScore: true,
    })

    // For each field, find suggestions
    fieldsData.forEach((field, index) => {
      // First, try to find exact match from mappings
      const exactMapping = mappings.find(
        m => m.columnName.toLowerCase() === field.fieldName.toLowerCase()
      )

      if (exactMapping) {
        // Use fuzzy search to find similar schema paths
        const results = fuse.search(exactMapping.dbField)
        const suggestions: DBSuggestion[] = results.slice(0, 3).map(result => ({
          path: result.item.path,
          confidence: Math.round((1 - (result.score || 0)) * 100),
        }))

        // Auto-generate output_transform if path contains array types
        let outputTransform: OutputTransform | undefined
        if (results[0] && results[0].item.isArray && results[0].item.path.includes('type:')) {
          const [arrayPath, fieldPart] = results[0].item.path.split('.type:')
          const [type, fieldName] = fieldPart.split(',')
          outputTransform = {
            source: field.fieldName,
            target: fieldName,
            type: type,
            arrayPath: arrayPath,
          }
        }

        updateField(index, {
          dbSuggestions: suggestions,
          dbField: suggestions[0]?.path,
          confidence: suggestions[0]?.confidence,
          outputTransform,
        })
      } else {
        // No exact mapping, use fuzzy search on field name
        const results = fuse.search(field.fieldName)
        const suggestions: DBSuggestion[] = results.slice(0, 3).map(result => ({
          path: result.item.path,
          confidence: Math.round((1 - (result.score || 0)) * 100),
        }))

        if (suggestions.length > 0) {
          updateField(index, {
            dbSuggestions: suggestions,
            dbField: suggestions[0]?.path,
            confidence: suggestions[0]?.confidence,
          })
        }
      }
    })
  }, [schemaPaths, mappings, fieldsData.length])

  // Handle manual suggestion selection
  const handleSelectSuggestion = (fieldIndex: number, suggestion: DBSuggestion) => {
    const field = fieldsData[fieldIndex]
    let outputTransform: OutputTransform | undefined

    // Check if this path needs output_transform
    const schemaPath = schemaPaths.find(p => p.path === suggestion.path)
    if (schemaPath && schemaPath.isArray && suggestion.path.includes('type:')) {
      const [arrayPath, fieldPart] = suggestion.path.split('.type:')
      const [type, fieldName] = fieldPart.split(',')
      outputTransform = {
        source: field.fieldName,
        target: fieldName,
        type: type,
        arrayPath: arrayPath,
      }
    }

    updateField(fieldIndex, {
      dbField: suggestion.path,
      confidence: suggestion.confidence,
      outputTransform,
    })
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        Step 2: DB Mapping Integration
      </h2>

      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm text-blue-800">
          <strong>Required:</strong> Upload YAML schema and DB mapping Excel for automatic field mapping with confidence scores.
        </p>
      </div>

      {/* Upload Section */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        {/* YAML Schema Upload */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
          <input
            type="file"
            accept=".yaml,.yml"
            onChange={handleYAMLUpload}
            className="hidden"
            id="yaml-upload"
          />
          <label htmlFor="yaml-upload" className="cursor-pointer flex flex-col items-center">
            <FileCode className={`w-12 h-12 mb-3 ${yamlUploaded ? 'text-green-500' : 'text-gray-400'}`} />
            <span className="text-md font-medium text-gray-700 mb-1">
              {yamlUploaded ? 'YAML Schema Uploaded ✓' : 'Upload YAML Schema'}
            </span>
            <span className="text-xs text-gray-500">db_schema.yaml</span>
            {yamlUploaded && (
              <span className="mt-2 text-xs text-green-600">
                {schemaPaths.length} paths extracted
              </span>
            )}
          </label>
        </div>

        {/* Excel Mapping Upload */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleExcelUpload}
            className="hidden"
            id="excel-mapping-upload"
          />
          <label htmlFor="excel-mapping-upload" className="cursor-pointer flex flex-col items-center">
            <Database className={`w-12 h-12 mb-3 ${mappings.length > 0 ? 'text-green-500' : 'text-gray-400'}`} />
            <span className="text-md font-medium text-gray-700 mb-1">
              {mappings.length > 0 ? 'DB Mapping Uploaded ✓' : 'Upload DB Mapping Excel'}
            </span>
            <span className="text-xs text-gray-500">Excel with Field Name & DB Path</span>
            {mappings.length > 0 && (
              <span className="mt-2 text-xs text-green-600">
                {mappings.length} mappings loaded
              </span>
            )}
          </label>
        </div>
      </div>

      {/* Field Mapping Suggestions */}
      {fieldsData.length > 0 && yamlUploaded && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Field DB Mapping Suggestions
          </h3>

          <div className="space-y-4">
            {fieldsData.map((field, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-medium text-gray-900">{field.label}</h4>
                    <p className="text-xs text-gray-500">
                      Section: {field.section} {field.subsection && `> ${field.subsection}`}
                    </p>
                  </div>
                  {field.confidence && (
                    <div className="flex items-center gap-2">
                      {field.confidence >= 80 ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-yellow-500" />
                      )}
                      <span className="text-sm font-medium text-gray-700">
                        {field.confidence}% confidence
                      </span>
                    </div>
                  )}
                </div>

                {field.dbSuggestions && field.dbSuggestions.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-gray-500 mb-2">Top Suggestions:</p>
                    {field.dbSuggestions.map((suggestion, suggIdx) => (
                      <button
                        key={suggIdx}
                        onClick={() => handleSelectSuggestion(index, suggestion)}
                        className={`w-full text-left p-3 rounded border-2 transition-all ${
                          field.dbField === suggestion.path
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-blue-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-sm text-gray-800">{suggestion.path}</span>
                          <span className={`text-xs font-medium px-2 py-1 rounded ${
                            suggestion.confidence >= 80
                              ? 'bg-green-100 text-green-700'
                              : suggestion.confidence >= 60
                              ? 'bg-yellow-100 text-yellow-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}>
                            {suggestion.confidence}%
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 italic">
                    No suggestions found. Upload DB mapping Excel for better results.
                  </div>
                )}

                {field.outputTransform && (
                  <div className="mt-3 p-2 bg-purple-50 border border-purple-200 rounded text-xs">
                    <span className="font-medium text-purple-700">Output Transform:</span>
                    <span className="ml-2 font-mono text-purple-600">
                      {field.outputTransform.arrayPath}[type={field.outputTransform.type}].{field.outputTransform.target}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}