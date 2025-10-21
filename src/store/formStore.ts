import { create } from 'zustand'
import { FieldData, DBMapping, FieldOutput, OutputEngineRule, UIConfig } from '../types'

interface FormStore {
  fieldsData: FieldData[]
  dbMappings: DBMapping[]
  formConfig: FieldOutput[] | null
  
  setFieldsData: (data: FieldData[]) => void
  setDBMappings: (mappings: DBMapping[]) => void
  updateField: (index: number, field: Partial<FieldData>) => void
  generateConfig: () => void
  saveConfig: () => void
  loadConfig: () => void
  exportConfig: () => void
}

export const useFormStore = create<FormStore>((set, get) => ({
  fieldsData: [],
  dbMappings: [],
  formConfig: null,

  setFieldsData: (data) => set({ fieldsData: data }),
  
  setDBMappings: (mappings) => {
    set({ dbMappings: mappings })
    const { fieldsData } = get()
    const updatedFields = fieldsData.map(field => {
      const mapping = mappings.find(m => 
        m.columnName.toLowerCase() === field.fieldName.toLowerCase()
      )
      return mapping ? { ...field, dbField: mapping.dbField } : field
    })
    set({ fieldsData: updatedFields })
  },

  updateField: (index, fieldUpdate) => {
    const { fieldsData } = get()
    const updated = [...fieldsData]
    updated[index] = { ...updated[index], ...fieldUpdate }
    set({ fieldsData: updated })
  },

  generateConfig: () => {
    const { fieldsData } = get()
    
    const fieldsWithComputed = fieldsData.map(field => {
      const inCreate = field.screens.includes('create')
      const inViewOrEdit = field.screens.includes('view') || field.screens.includes('edit')
      
      if (inCreate && !inViewOrEdit) {
        return { ...field, type: 'computed' as const }
      }
      return field
    })

    const config: FormConfig = {
      screens: {
        create: { sections: [] },
        view: { sections: [] },
        edit: { sections: [] },
      }
    }

    const screens: Array<'create' | 'view' | 'edit'> = ['create', 'view', 'edit']
    
    screens.forEach(screen => {
      const screenFields = fieldsWithComputed.filter(f => f.screens.includes(screen))
      const sectionsMap = new Map<string, FieldData[]>()

      screenFields.forEach(field => {
        const key = field.subsection 
          ? `${field.section}::${field.subsection}` 
          : field.section
        
        if (!sectionsMap.has(key)) {
          sectionsMap.set(key, [])
        }
        sectionsMap.get(key)!.push(field)
      })

      const sections: Section[] = []
      const sectionOrder = new Map<string, number>()

      sectionsMap.forEach((fields, key) => {
        const [sectionName, subsectionName] = key.split('::')
        
        if (!sectionOrder.has(sectionName)) {
          sectionOrder.set(sectionName, Math.min(...fields.map(f => f.order)))
        }

        const section = sections.find(s => s.name === sectionName)
        
        const fieldObjs: Field[] = fields.map(f => ({
          name: f.dbField || f.fieldName.toLowerCase().replace(/\s+/g, '_'),
          label: f.label,
          type: f.type,
          placeholder: f.placeholder,
          order: f.order,
          required: f.validations?.some(v => v.type === 'required'),
          validations: f.validations,
          dropdownOptions: f.dropdownOptions,
          computedConfig: f.computedConfig,
        }))

        if (subsectionName) {
          if (section) {
            if (!section.subsections) section.subsections = []
            section.subsections.push({
              name: subsectionName,
              order: Math.min(...fields.map(f => f.order)),
              fields: fieldObjs.sort((a, b) => a.order - b.order),
            })
          } else {
            sections.push({
              name: sectionName,
              order: sectionOrder.get(sectionName)!,
              subsections: [{
                name: subsectionName,
                order: Math.min(...fields.map(f => f.order)),
                fields: fieldObjs.sort((a, b) => a.order - b.order),
              }],
            })
          }
        } else {
          if (section) {
            if (!section.fields) section.fields = []
            section.fields.push(...fieldObjs)
          } else {
            sections.push({
              name: sectionName,
              order: sectionOrder.get(sectionName)!,
              fields: fieldObjs.sort((a, b) => a.order - b.order),
            })
          }
        }
      })

      config.screens[screen].sections = sections.sort((a, b) => a.order - b.order)
    })

    set({ formConfig: config })
  },

  saveConfig: () => {
    const { formConfig } = get()
    if (formConfig) {
      localStorage.setItem('formConfig', JSON.stringify(formConfig))
    }
  },

  loadConfig: () => {
    const saved = localStorage.getItem('formConfig')
    if (saved) {
      set({ formConfig: JSON.parse(saved) })
    }
  },

  exportConfig: () => {
    const { formConfig } = get()
    if (formConfig) {
      const blob = new Blob([JSON.stringify(formConfig, null, 2)], { 
        type: 'application/json' 
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `form-config-${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)
    }
  },
}))