import { z } from 'zod'

export const DEFAULT_HOUSEHOLD_NAME = 'Nuestro hogar'

/** Mismas reglas que `api.create_household`: 1–80 caracteres tras quitar espacios. */
export const householdFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Escribe un nombre para tu hogar.')
    .max(80, 'El nombre puede tener hasta 80 caracteres.'),
})

export type HouseholdFormInput = z.input<typeof householdFormSchema>
export type HouseholdFormValues = z.output<typeof householdFormSchema>
