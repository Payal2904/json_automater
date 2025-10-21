import { useState } from 'react'
import { Upload, FileSpreadsheet, Trash2, Image as ImageIcon, Layers, Loader2 } from 'lucide-react'
import * as XLSX from 'xlsx'
import { createWorker } from 'tesseract.js'
import { useFormStore } from '../store/formStore'
import { FieldData, UploadedRow, FigmaNode } from '../types'

type InputMode = 'excel' | 'figma' | 'screenshot'

export function FileUploadStep() {
  const [inputMode, setInputMode] = useState<InputMode>('excel')
  const [previewData, setPreviewData] = useState<UploadedRow[]>([])
  const [loading, setLoading] = useState(false)
  const [figmaFileId, setFigmaFileId] = useState('')
  const [figmaToken, setFigmaToken] = useState('')
  const [figmaError, setFigmaError] = useState('')
  const [processSuccess, setProcessSuccess] = useState(false)
  const { setFieldsData } = useFormStore()

  // Extract File ID from Figma URL or use direct ID
  const extractFigmaFileId = (input: string): string => {
    if (!input) return ''
    // If it's a URL, extract the file ID
    const urlMatch = input.match(/figma\.com\/(?:file|design)\/([a-zA-Z0-9]+)/)
    if (urlMatch) return urlMatch[1]
    // Otherwise assume it's already a file ID
    return input
  }

  // Detect field type from label
  const detectFieldType = (label: string): string => {
    const lower = label.toLowerCase()
    if (lower.includes('email')) return 'email'
    if (lower.includes('date') || lower.includes('dob')) return 'date'
    if (lower.includes('amount') || lower.includes('cost') || lower.includes('price') || lower.includes('percent')) return 'number'
    if (lower.includes('select') || lower.includes('type') || lower.includes('status') || lower.includes('category')) return 'dropdown'
    if (lower.includes('check') || lower.includes('agree') || lower.includes('confirm')) return 'checkbox'
    if (lower.includes('description') || lower.includes('notes') || lower.includes('comment')) return 'textarea'
    return 'text'
  }

  // Parse Figma nodes to extract fields (optimized with safety checks)
  const parseFigmaNodes = (
    node: any,
    fields: UploadedRow[] = [],
    section = '',
    order = 0,
    depth = 0
  ): { fields: UploadedRow[], order: number } => {
    // Safety checks
    if (!node || typeof node !== 'object') return { fields, order }
    if (depth > 15) return { fields, order }

    try {
      // Skip hidden or very small nodes
      if (node.visible === false) return { fields, order }
      if (node.absoluteBoundingBox) {
        const { width, height } = node.absoluteBoundingBox
        if (width < 5 || height < 5) return { fields, order }
      }

      // Process TEXT nodes
      if (node.type === 'TEXT' && node.characters) {
        const text = String(node.characters).trim()
        if (text && text.length > 0 && text.length < 100) {
          const nodeName = String(node.name || '').toLowerCase()
          
          // Check if this is a section header
          if (nodeName.includes('section') || 
              nodeName.includes('header') || 
              nodeName.includes('title')) {
            section = text
          } else if (!text.match(/^[\d.]+$/) && !text.match(/^icon/i)) {
            // This is a field label
            fields.push({
              section: section || 'General',
              fieldName: text,
              type: detectFieldType(text),
              order: order++,
            })
          }
        }
      }

      // Process children of relevant container types
      if (Array.isArray(node.children) && node.children.length > 0) {
        const relevantTypes = ['CANVAS', 'FRAME', 'GROUP', 'COMPONENT', 'INSTANCE', 'SECTION']
        if (relevantTypes.includes(node.type)) {
          // Collect and sort children by position
          const sortedChildren = [...node.children]
            .filter(child => child && typeof child === 'object')
            .sort((a, b) => {
              if (!a.absoluteBoundingBox || !b.absoluteBoundingBox) return 0
              const yDiff = a.absoluteBoundingBox.y - b.absoluteBoundingBox.y
              if (Math.abs(yDiff) > 20) return yDiff
              return a.absoluteBoundingBox.x - b.absoluteBoundingBox.x
            })

          for (const child of sortedChildren) {
            const result = parseFigmaNodes(child, fields, section, order, depth + 1)
            fields = result.fields
            order = result.order
          }
        }
      }
    } catch (error) {
      console.warn('Error parsing Figma node:', error)
    }

    return { fields, order }
  }

  // Handle Figma API extraction
  const handleFigmaExtract = async () => {
    setFigmaError('')
    
    if (!figmaFileId || !figmaToken) {
      setFigmaError('Please provide both Figma File/URL and Access Token')
      return
    }

    setLoading(true)
    try {
      // Extract file ID from URL if needed
      const fileId = extractFigmaFileId(figmaFileId)
      if (!fileId) {
        throw new Error('Invalid Figma File ID or URL')
      }

      const response = await fetch(
        `https://api.figma.com/v1/files/${fileId}`,
        {
          headers: {
            'X-Figma-Token': figmaToken.trim(),
          },
        }
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(
          errorData.message || 
          errorData.err || 
          `Failed to fetch Figma file (${response.status})`
        )
      }

      const data = await response.json()
      
      // Validate data structure
      if (!data.document) {
        throw new Error('Invalid Figma file structure')
      }

      // Parse the document
      const { fields } = parseFigmaNodes(data.document)
      
      if (fields.length === 0) {
        setFigmaError('No text fields found. Make sure your Figma file has text layers for field labels.')
      } else {
        setFigmaError('')
      }
      
      setPreviewData(fields)
    } catch (error) {
      const errorMessage = (error as Error).message
      setFigmaError(errorMessage)
      console.error('Figma extraction error:', error)
    } finally {
      setLoading(false)
    }
  }

  // Handle screenshot OCR
  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setLoading(true)
    try {
      const worker = await createWorker('eng')
      const { data: { text } } = await worker.recognize(file)
      await worker.terminate()

      // Parse OCR text into fields
      const lines = text.split('\n').filter(l => l.trim())
      const fields: UploadedRow[] = []
      let currentSection = 'General'
      let order = 0

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.length < 3) continue

        // Detect section headers (usually uppercase or end with colon)
        if (trimmed === trimmed.toUpperCase() || trimmed.endsWith(':')) {
          currentSection = trimmed.replace(':', '')
        } else {
          // Field label
          fields.push({
            section: currentSection,
            fieldName: trimmed,
            type: detectFieldType(trimmed),
            order: order++,
          })
        }
      }

      setPreviewData(fields)
    } catch (error) {
      alert('Error processing image: ' + (error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  // Handle Excel upload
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

      const parsed: UploadedRow[] = jsonData.map((row, idx) => ({
        section: row.Section || row.section || 'General',
        subsection: row.Subsection || row.subsection || undefined,
        fieldName: row['Field Name'] || row.fieldName || row.FieldName || '',
        type: row.Type || row.type || detectFieldType(row['Field Name'] || row.fieldName || ''),
        order: row.Order || row.order || idx + 1,
      }))

      setPreviewData(parsed)
    }
    reader.readAsBinaryString(file)
  }

  const handleProcess = () => {
    const fieldsData: FieldData[] = previewData.map(row => ({
      section: row.section,
      subsection: row.subsection,
      fieldName: row.fieldName,
      label: row.fieldName,
      type: (row.type as any) || 'text',
      order: row.order,
      screens: ['create', 'view', 'edit'],
    }))
    setFieldsData(fieldsData)
    setProcessSuccess(true)
    
    // Scroll to bottom to show success message and Next button
    setTimeout(() => {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
    }, 100)
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        Step 1: Field Extraction
      </h2>

      {/* Input Mode Selector */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <button
          onClick={() => setInputMode('excel')}
          className={`p-4 border-2 rounded-lg transition-all ${
            inputMode === 'excel'
              ? 'border-blue-500 bg-blue-50 text-blue-700'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <FileSpreadsheet className="w-8 h-8 mx-auto mb-2" />
          <div className="font-semibold">Excel Upload</div>
          <div className="text-xs text-gray-500 mt-1">Upload existing field data</div>
        </button>

        <button
          onClick={() => setInputMode('figma')}
          className={`p-4 border-2 rounded-lg transition-all ${
            inputMode === 'figma'
              ? 'border-blue-500 bg-blue-50 text-blue-700'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <Layers className="w-8 h-8 mx-auto mb-2" />
          <div className="font-semibold">Figma API</div>
          <div className="text-xs text-gray-500 mt-1">Extract from Figma design</div>
        </button>

        <button
          onClick={() => setInputMode('screenshot')}
          className={`p-4 border-2 rounded-lg transition-all ${
            inputMode === 'screenshot'
              ? 'border-blue-500 bg-blue-50 text-blue-700'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <ImageIcon className="w-8 h-8 mx-auto mb-2" />
          <div className="font-semibold">Screenshot OCR</div>
          <div className="text-xs text-gray-500 mt-1">Extract from image</div>
        </button>
      </div>

      {/* Excel Upload */}
      {inputMode === 'excel' && (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-500 transition-colors">
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleExcelUpload}
            className="hidden"
            id="excel-upload"
          />
          <label htmlFor="excel-upload" className="cursor-pointer flex flex-col items-center">
            <Upload className="w-16 h-16 text-gray-400 mb-4" />
            <span className="text-lg font-medium text-gray-700 mb-2">
              Click to upload Excel file
            </span>
            <span className="text-sm text-gray-500">CSV or Excel files (.csv, .xlsx, .xls)</span>
          </label>
        </div>
      )}

      {/* Figma API */}
      {inputMode === 'figma' && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Figma File ID
            </label>
            <input
              type="text"
              value={figmaFileId}
              onChange={(e) => setFigmaFileId(e.target.value)}
              placeholder="e.g., abc123xyz"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Found in your Figma file URL: figma.com/file/[FILE_ID]/...
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Figma Access Token
            </label>
            <input
              type="password"
              value={figmaToken}
              onChange={(e) => setFigmaToken(e.target.value)}
              placeholder="figd_...."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Generate at: figma.com/developers/api#access-tokens
            </p>
          </div>

          <button
            onClick={handleFigmaExtract}
            disabled={loading || !figmaFileId || !figmaToken}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Extracting from Figma...
              </>
            ) : (
              'Extract Fields from Figma'
            )}
          </button>
        </div>
      )}

      {/* Screenshot Upload */}
      {inputMode === 'screenshot' && (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-500 transition-colors">
          <input
            type="file"
            accept="image/*"
            onChange={handleScreenshotUpload}
            className="hidden"
            id="screenshot-upload"
            disabled={loading}
          />
          <label htmlFor="screenshot-upload" className="cursor-pointer flex flex-col items-center">
            {loading ? (
              <>
                <Loader2 className="w-16 h-16 text-blue-500 mb-4 animate-spin" />
                <span className="text-lg font-medium text-gray-700 mb-2">
                  Processing image with OCR...
                </span>
              </>
            ) : (
              <>
                <ImageIcon className="w-16 h-16 text-gray-400 mb-4" />
                <span className="text-lg font-medium text-gray-700 mb-2">
                  Click to upload screenshot
                </span>
                <span className="text-sm text-gray-500">PNG, JPG, or other image formats</span>
              </>
            )}
          </label>
        </div>
      )}

      {/* Preview Table */}
      {previewData.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <FileSpreadsheet className="w-5 h-5 mr-2" />
              Detected Fields ({previewData.length})
            </h3>
            <button
              onClick={() => setPreviewData([])}
              className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </button>
          </div>

          <div className="overflow-x-auto border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Section
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Subsection
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Field Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type (Auto-detected)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {previewData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {row.section}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {row.subsection || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {row.fieldName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                        {row.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {row.order}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6">
            <button
              onClick={handleProcess}
              className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-lg"
            >
              Process & Continue
            </button>
            
            {processSuccess && (
              <div className="mt-4 p-4 bg-green-50 border-2 border-green-500 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <span className="font-semibold text-green-900">
                    ✓ {previewData.length} fields processed successfully!
                  </span>
                </div>
                <p className="text-sm text-green-700 ml-7">
                  Click the <strong>"Next"</strong> button below to continue to DB Mapping (Step 2)
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}