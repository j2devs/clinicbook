import { z } from 'zod'

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const RegisterSchema = z.object({
  email: z.string().email('Geçerli bir e-posta girin'),
  password: z.string().min(8, 'Şifre en az 8 karakter olmalı'),
  firstName: z.string().min(1, 'Ad zorunlu'),
  lastName: z.string().min(1, 'Soyad zorunlu'),
  profession: z.enum(['physiotherapist', 'psychologist', 'dentist', 'doctor', 'dietitian', 'other']).optional(),
})

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const RefreshSchema = z.object({
  refreshToken: z.string().min(1),
})

export const ForgotPasswordSchema = z.object({
  email: z.string().email(),
})

export const ResetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
})

// ─── Appointment ──────────────────────────────────────────────────────────────

export const CreateAppointmentSchema = z.object({
  patientId: z.string().optional(),
  guestName: z.string().optional(),
  guestPhone: z.string().optional(),
  guestEmail: z.string().email().optional().or(z.literal('')),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  notes: z.string().optional(),
  status: z.enum(['pending', 'confirmed', 'cancelled', 'completed', 'no_show']).optional(),
}).refine(
  data => data.patientId || data.guestName,
  { message: 'patientId veya guestName zorunlu' }
)

export const UpdateAppointmentSchema = z.object({
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  notes: z.string().optional(),
  patientId: z.string().optional(),
  status: z.enum(['pending', 'confirmed', 'cancelled', 'completed', 'no_show']).optional(),
})

export const UpdateStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'cancelled', 'completed', 'no_show']),
})

// ─── Patient ──────────────────────────────────────────────────────────────────

export const CreatePatientSchema = z.object({
  firstName: z.string().min(1, 'Ad zorunlu'),
  lastName: z.string().min(1, 'Soyad zorunlu'),
  phone: z.string().min(10, 'Geçerli bir telefon numarası girin'),
  email: z.string().email().optional().or(z.literal('')),
  birthDate: z.string().datetime().optional(),
  notes: z.string().optional(),
})

export const UpdatePatientSchema = CreatePatientSchema.partial()

// ─── Settings ─────────────────────────────────────────────────────────────────

export const UpdateProfileSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  profession: z.enum(['physiotherapist', 'psychologist', 'dentist', 'doctor', 'dietitian', 'other']).optional(),
  about: z.string().optional(),
  logoUrl: z.string().optional(),
})

export const WorkingHoursSchema = z.object({
  workingHours: z.array(z.object({
    dayOfWeek: z.number().int().min(0).max(6),
    isActive: z.boolean(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, 'HH:MM formatında olmalı'),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, 'HH:MM formatında olmalı'),
  })),
})

export const BlockedDateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD formatında olmalı'),
  reason: z.string().optional(),
})

export const BookingSettingsSchema = z.object({
  sessionDuration: z.number().int().min(15).max(180).optional(),
  bufferTime: z.number().int().min(0).max(60).optional(),
  welcomeMessage: z.string().optional(),
  isPublic: z.boolean().optional(),
})

export const NotificationSettingsSchema = z.object({
  emailConfirm: z.boolean().optional(),
  smsConfirm: z.boolean().optional(),
  emailReminder24: z.boolean().optional(),
  smsReminder1: z.boolean().optional(),
  emailCancel: z.boolean().optional(),
  emailNoShow: z.boolean().optional(),
})

// ─── Booking (public) ─────────────────────────────────────────────────────────

export const PublicBookingSchema = z.object({
  startTime: z.string().datetime(),
  guestName: z.string().min(1, 'Ad Soyad zorunlu'),
  guestPhone: z.string().min(10, 'Telefon zorunlu'),
  guestEmail: z.string().email().optional().or(z.literal('')),
  notes: z.string().optional(),
})

// ─── Survey & Notes ──────────────────────────────────────────────────────────

export const SurveyResponseSchema = z.object({
  score: z.number().int().min(1).max(5),
  feedback: z.string().optional(),
})

export const CreateSessionNoteSchema = z.object({
  content: z.string().min(1, 'Not içeriği zorunlu'),
})

export const UpdateSessionNoteSchema = z.object({
  content: z.string().min(1),
})

// ─── Tipler ───────────────────────────────────────────────────────────────────

export type RegisterInput          = z.infer<typeof RegisterSchema>
export type LoginInput             = z.infer<typeof LoginSchema>
export type ForgotPasswordInput    = z.infer<typeof ForgotPasswordSchema>
export type ResetPasswordInput     = z.infer<typeof ResetPasswordSchema>
export type CreateAppointmentInput = z.infer<typeof CreateAppointmentSchema>
export type UpdateAppointmentInput = z.infer<typeof UpdateAppointmentSchema>
export type UpdateStatusInput      = z.infer<typeof UpdateStatusSchema>
export type CreatePatientInput     = z.infer<typeof CreatePatientSchema>
export type UpdatePatientInput     = z.infer<typeof UpdatePatientSchema>
export type UpdateProfileInput     = z.infer<typeof UpdateProfileSchema>
export type WorkingHoursInput      = z.infer<typeof WorkingHoursSchema>
export type BlockedDateInput       = z.infer<typeof BlockedDateSchema>
export type BookingSettingsInput   = z.infer<typeof BookingSettingsSchema>
export type PublicBookingInput     = z.infer<typeof PublicBookingSchema>
export type SurveyResponseInput    = z.infer<typeof SurveyResponseSchema>
export type CreateSessionNoteInput = z.infer<typeof CreateSessionNoteSchema>
export type UpdateSessionNoteInput = z.infer<typeof UpdateSessionNoteSchema>
