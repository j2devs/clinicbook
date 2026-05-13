import { FastifyInstance } from 'fastify'
import { authenticate } from '../middleware/auth'
import * as auth from '../controllers/auth.controller'
import * as appointments from '../controllers/appointment.controller'
import * as patients from '../controllers/patient.controller'
import * as settings from '../controllers/settings.controller'
import * as booking from '../controllers/booking.controller'
import * as notes from '../controllers/session-note.controller'
import * as surveys from '../controllers/survey.controller'
import * as clinic from '../controllers/clinic.controller'
import * as webhooks from '../controllers/webhook.controller'
import {
  RegisterSchema, LoginSchema, RefreshSchema,
  ForgotPasswordSchema, ResetPasswordSchema,
  CreateAppointmentSchema, UpdateAppointmentSchema, UpdateStatusSchema,
  CreatePatientSchema, UpdatePatientSchema,
  UpdateProfileSchema, WorkingHoursSchema, BlockedDateSchema,
  BookingSettingsSchema, NotificationSettingsSchema, PublicBookingSchema,
  SurveyResponseSchema, CreateSessionNoteSchema, UpdateSessionNoteSchema,
} from '../types/schemas'

// Auth route'ları için sıkı rate limit (per-route override)
const AUTH_RATE_LIMIT = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }
const FORGOT_RATE_LIMIT = { config: { rateLimit: { max: 3, timeWindow: '15 minutes' } } }

export async function routes(app: FastifyInstance) {

  // ─── Auth ────────────────────────────────────────────────────────────────────
  app.post('/api/auth/register', AUTH_RATE_LIMIT, async (req, reply) => {
    const parsed = RegisterSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return auth.register(req as any, reply)
  })

  app.post('/api/auth/login', AUTH_RATE_LIMIT, async (req, reply) => {
    const parsed = LoginSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return auth.login(req as any, reply)
  })

  app.post('/api/auth/refresh', AUTH_RATE_LIMIT, async (req, reply) => {
    const parsed = RefreshSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return auth.refresh(req as any, reply)
  })

  app.post('/api/auth/forgot-password', FORGOT_RATE_LIMIT, async (req, reply) => {
    const parsed = ForgotPasswordSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return auth.forgotPassword(req as any, reply)
  })

  app.post('/api/auth/reset-password', FORGOT_RATE_LIMIT, async (req, reply) => {
    const parsed = ResetPasswordSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return auth.resetPassword(req as any, reply)
  })

  app.post('/api/auth/logout', auth.logout)
  app.post('/api/auth/logout-all', { preHandler: [authenticate] }, auth.logoutAll)
  app.get('/api/auth/me', { preHandler: [authenticate] }, auth.me)

  // ─── Appointments ────────────────────────────────────────────────────────────
  app.get('/api/appointments',    { preHandler: [authenticate] }, appointments.listAppointments as any)
  app.get('/api/appointments/:id',{ preHandler: [authenticate] }, appointments.getAppointment as any)

  app.post('/api/appointments', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = CreateAppointmentSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return appointments.createAppointment(req as any, reply)
  })

  app.put('/api/appointments/:id', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = UpdateAppointmentSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return appointments.updateAppointment(req as any, reply)
  })

  app.delete('/api/appointments/:id', { preHandler: [authenticate] }, appointments.deleteAppointment as any)

  app.patch('/api/appointments/:id/status', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = UpdateStatusSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return appointments.updateAppointmentStatus(req as any, reply)
  })

  // ─── Patients ────────────────────────────────────────────────────────────────
  app.get('/api/patients',    { preHandler: [authenticate] }, patients.listPatients as any)
  app.get('/api/patients/:id',{ preHandler: [authenticate] }, patients.getPatient as any)

  app.post('/api/patients', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = CreatePatientSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return patients.createPatient(req as any, reply)
  })

  app.put('/api/patients/:id', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = UpdatePatientSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return patients.updatePatient(req as any, reply)
  })

  app.delete('/api/patients/:id', { preHandler: [authenticate] }, patients.deletePatient as any)

  // ─── Settings ────────────────────────────────────────────────────────────────
  app.put('/api/settings/profile', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = UpdateProfileSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return settings.updateProfile(req as any, reply)
  })

  app.post('/api/settings/upload-logo', { preHandler: [authenticate] }, settings.uploadLogo as any)

  app.get('/api/settings/working-hours', { preHandler: [authenticate] }, settings.getWorkingHours as any)
  app.put('/api/settings/working-hours', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = WorkingHoursSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return settings.updateWorkingHours(req as any, reply)
  })

  app.get('/api/settings/blocked-dates',    { preHandler: [authenticate] }, settings.listBlockedDates as any)
  app.post('/api/settings/blocked-dates', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = BlockedDateSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return settings.createBlockedDate(req as any, reply)
  })
  app.delete('/api/settings/blocked-dates/:id', { preHandler: [authenticate] }, settings.deleteBlockedDate as any)

  app.get('/api/settings/booking', { preHandler: [authenticate] }, settings.getBookingSettings as any)
  app.put('/api/settings/booking', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = BookingSettingsSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return settings.updateBookingSettings(req as any, reply)
  })

  app.get('/api/settings/notifications', { preHandler: [authenticate] }, settings.getNotificationSettings as any)
  app.put('/api/settings/notifications', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = NotificationSettingsSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return settings.updateNotificationSettings(req as any, reply)
  })

  // ─── Clinic & Stats (PRD 5.3) ───────────────────────────────────────────────
  app.get('/api/clinics/me',       { preHandler: [authenticate] }, clinic.getMyClinic as any)
  app.get('/api/clinics/me/stats', { preHandler: [authenticate] }, clinic.getClinicStats as any)

  // ─── Session Notes (PRD 5.6) ────────────────────────────────────────────────
  app.get('/api/appointments/:id/notes', { preHandler: [authenticate] }, notes.listNotes as any)
  app.post('/api/appointments/:id/notes', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = CreateSessionNoteSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return notes.createNote(req as any, reply)
  })
  app.put('/api/notes/:id', { preHandler: [authenticate] }, async (req, reply) => {
    const parsed = UpdateSessionNoteSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return notes.updateNote(req as any, reply)
  })
  app.delete('/api/notes/:id', { preHandler: [authenticate] }, notes.deleteNote as any)

  // ─── Surveys (PRD 5.7) ──────────────────────────────────────────────────────
  app.post('/api/public/surveys/:appointmentId', async (req, reply) => {
    const parsed = SurveyResponseSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return surveys.createSurveyResponse(req as any, reply)
  })

  app.get('/api/surveys', { preHandler: [authenticate] }, surveys.listSurveys as any)
  app.get('/api/surveys/summary', { preHandler: [authenticate] }, surveys.getSurveySummary as any)

  // ─── Public Booking ──────────────────────────────────────────────────────────
  app.get('/api/public/:slug/profile',      booking.getPublicProfile as any)
  app.get('/api/public/:slug/availability', booking.getAvailability as any)


  app.post('/api/public/:slug/book', async (req, reply) => {
    const parsed = PublicBookingSchema.safeParse(req.body)
    if (!parsed.success) return reply.status(400).send({ message: parsed.error.flatten() })
    req.body = parsed.data
    return booking.createPublicBooking(req as any, reply)
  })

  // ─── Webhooks (PRD 5.8) ───────────────────────────────────────────────────
  app.post('/api/webhooks/sms-status',   webhooks.handleSmsStatus)
  app.post('/api/webhooks/survey-notify', webhooks.handleSurveyNotify)

  // ─── Health check ────────────────────────────────────────────────────────────
  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }))
}
