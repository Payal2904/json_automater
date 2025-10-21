export type FieldType = 'text' | 'number' | 'email' | 'date' | 'dropdown' | 'checkbox' | 'textarea' | 'computed'

export type ScreenContext = 'create' | 'view' | 'edit'

export interface ValidationRule {
  type: 'min' | 'max' | 'regex' | 'required' | 'fieldComparison' | 'conditionalValidation'
  value?: any
  message?: string
  compareField?: string
  condition?: string
}

export interface DropdownOption {
  label: string
  value: string
}

export interface ComputedFieldConfig {
  expression?: string
  dependsOn?: string[]
  transform?: string
}

export interface DBSuggestion {
  path: string
  confidence: number
}

export interface OutputTransform {
  source: string
  target: string
  type?: string
  arrayPath?: string
}

export type OutputEngineRuleType = 
  | 'trim'
  | 'lowercase'
  | 'uppercase'
  | 'titlecase'
  | 'round'
  | 'toFixed'
  | 'currency'
  | 'percentage'
  | 'dateFormat'
  | 'boolean'
  | 'stringToNumber'
  | 'numberToString'
  | 'arrayJoin'
  | 'defaultValue'
  | 'expression'

export interface OutputEngineRule {
  type: OutputEngineRuleType
  params?: Record<string, any>
  order: number
}

export interface UIConfig {
  component: string
  props?: Record<string, any>
}

export interface FieldOutput {
  _id: string
  field: {
    label: string
    type: FieldType
    ui_config: UIConfig
    validation_rules?: ValidationRule[]
    output_transform?: OutputTransform
    output_engine_rules?: OutputEngineRule[]
  }
  screen_contexts: ScreenContext[]
  section: string
  subsection?: string
  order: number
}

export interface FieldData {
  section: string
  subsection?: string
  fieldName: string
  label: string
  type: FieldType
  order: number
  placeholder?: string
  screens: ScreenContext[]
  dbField?: string
  dbSuggestions?: DBSuggestion[]
  validations?: ValidationRule[]
  computedConfig?: ComputedFieldConfig
  dropdownOptions?: DropdownOption[]
  outputTransform?: OutputTransform
  confidence?: number
}

export interface DBMapping {
  columnName: string
  dbField: string
}

export interface FigmaNode {
  id: string
  name: string
  type: string
  characters?: string
  absoluteBoundingBox?: {
    x: number
    y: number
    width: number
    height: number
  }
  children?: FigmaNode[]
}

export interface YAMLSchemaPath {
  path: string
  description?: string
  isArray?: boolean
  arrayType?: string
}

export interface UploadedRow {
  section: string
  subsection?: string
  fieldName: string
  type: string
  order: number
}

export interface FormConfig {
  screens: {
    [key in ScreenContext]: {
      sections: Section[]
    }
  }
}

export interface Section {
  name: string
  order: number
  subsections?: Subsection[]
  fields?: Field[]
}

export interface Subsection {
  name: string
  order: number
  fields: Field[]
}

export interface Field {
  name: string
  label: string
  type: FieldType
  placeholder?: string
  order: number
  required?: boolean
  validations?: ValidationRule[]
  dropdownOptions?: DropdownOption[]
  computedConfig?: ComputedFieldConfig
}