import { z } from 'zod'

const ValidationRuleSchema = z.object({
  type: z.enum(['min', 'max', 'regex', 'required', 'fieldComparison', 'conditionalValidation']),
  value: z.any().optional(),
  message: z.string().optional(),
  compareField: z.string().optional(),
  condition: z.string().optional(),
})

const DropdownOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
})

const ComputedFieldConfigSchema = z.object({
  expression: z.string().optional(),
  dependsOn: z.array(z.string()).optional(),
  transform: z.string().optional(),
})

const FieldSchema = z.object({
  name: z.string(),
  label: z.string(),
  type: z.enum(['text', 'number', 'email', 'date', 'dropdown', 'checkbox', 'textarea', 'computed']),
  placeholder: z.string().optional(),
  order: z.number(),
  required: z.boolean().optional(),
  validations: z.array(ValidationRuleSchema).optional(),
  dropdownOptions: z.array(DropdownOptionSchema).optional(),
  computedConfig: ComputedFieldConfigSchema.optional(),
})

const SubsectionSchema = z.object({
  name: z.string(),
  order: z.number(),
  fields: z.array(FieldSchema),
})

const SectionSchema = z.object({
  name: z.string(),
  order: z.number(),
  subsections: z.array(SubsectionSchema).optional(),
  fields: z.array(FieldSchema).optional(),
})

const ScreenSchema = z.object({
  sections: z.array(SectionSchema),
})

export const FormConfigSchema = z.object({
  screens: z.object({
    create: ScreenSchema,
    view: ScreenSchema,
    edit: ScreenSchema,
  }),
})

export type FormConfigType = z.infer<typeof FormConfigSchema>