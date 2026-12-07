import { z } from 'zod'

export const emailSchema = z.string().trim().email('Enter a valid email')

export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use at most 72 characters')

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})

export const signupSchema = z.object({
  first_name: z.string().trim().min(1, 'Enter your first name').max(200),
  last_name: z.string().trim().max(200),
  email: emailSchema,
  password: passwordSchema,
})

export const forgotSchema = z.object({
  email: emailSchema,
})

export const resetSchema = z
  .object({
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, {
    path: ['confirm'],
    message: 'Passwords do not match',
  })

export type LoginValues = z.infer<typeof loginSchema>
export type SignupValues = z.infer<typeof signupSchema>
export type ForgotValues = z.infer<typeof forgotSchema>
export type ResetValues = z.infer<typeof resetSchema>
