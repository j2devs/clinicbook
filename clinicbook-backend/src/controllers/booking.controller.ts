import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../utils/prisma'
import { triggerActivepieces } from '../services/activepieces'
import type { PublicBookingInput } from '../types/schemas'

// GET /api/public/:slug/profile
export async function getPublicProfile(
  req: FastifyRequest<{ Params: { slug: string } }>,
  reply: FastifyReply
) {
  const { slug } = req.params

  const user = await prisma.user.findUnique({
    where: { slug },
    select: {
      firstName: true, lastName: true, profession: true,
      address: true, about: true, logoUrl: true,
      bookingSettings: {
        select: { isPublic: true, welcomeMessage: true, sessionDuration: true },
      },
    },
  })

  if (!user || !user.bookingSettings?.isPublic) {
    return reply.status(404).send({ message: 'Profil bulunamadı' })
  }

  return reply.send({ profile: user })
}

// GET /api/public/:slug/availability?date=2026-03-13
export async function getAvailability(
  req: FastifyRequest<{ Params: { slug: string }; Querystring: { date?: string; from?: string } }>,
  reply: FastifyReply
) {
  const { slug } = req.params
  const { date, from } = req.query

  const user = await prisma.user.findUnique({
    where: { slug },
    include: {
      workingHours: true,
      bookingSettings: true,
      blockedDates: true,
    },
  })

  if (!user || !user.bookingSettings?.isPublic) {
    return reply.status(404).send({ message: 'Profil bulunamadı' })
  }

  // Tarih verilmediyse önümüzdeki 14 gün; from verilirse o tarihten 7 gün
  const targetDates: string[] = []
  if (date) {
    targetDates.push(date)
  } else if (from) {
    const fromDate = new Date(from)
    for (let i = 0; i < 7; i++) {
      const d = new Date(fromDate)
      d.setDate(fromDate.getDate() + i)
      targetDates.push(d.toISOString().slice(0, 10))
    }
  } else {
    for (let i = 0; i < 14; i++) {
      const d = new Date()
      d.setDate(d.getDate() + i)
      targetDates.push(d.toISOString().slice(0, 10))
    }
  }

  const availability: Record<string, string[]> = {}

  for (const dateStr of targetDates) {
    const d = new Date(dateStr)
    // 0=Pazar → Pazartesi=0 sistemine çevir
    const dayOfWeek = (d.getDay() + 6) % 7

    // Bloke tarih mi?
    const isBlocked = user.blockedDates.some(b =>
      b.date.toISOString().slice(0, 10) === dateStr
    )
    if (isBlocked) continue

    const workDay = user.workingHours.find(w => w.dayOfWeek === dayOfWeek)
    if (!workDay?.isActive) continue

    // Slot'ları hesapla
    const sessionDuration = user.bookingSettings.sessionDuration
    const bufferTime = user.bookingSettings.bufferTime
    const [startH, startM] = workDay.startTime.split(':').map(Number)
    const [endH, endM]     = workDay.endTime.split(':').map(Number)

    const startMinutes = startH * 60 + startM
    const endMinutes   = endH   * 60 + endM
    const slotSize     = sessionDuration + bufferTime

    // O gün mevcut randevuları getir
    const dayStart = new Date(`${dateStr}T00:00:00`)
    const dayEnd   = new Date(`${dateStr}T23:59:59`)

    const existingAppointments = await prisma.appointment.findMany({
      where: {
        userId: user.id,
        status: { notIn: ['cancelled'] },
        startTime: { gte: dayStart, lte: dayEnd },
      },
    })

    const slots: string[] = []
    for (let m = startMinutes; m + sessionDuration <= endMinutes; m += slotSize) {
      const slotStart = new Date(`${dateStr}T${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00`)
      const slotEnd   = new Date(slotStart.getTime() + sessionDuration * 60000)

      // Geçmiş slot'ları atla
      if (slotStart <= new Date()) continue

      // Çakışma var mı?
      const hasConflict = existingAppointments.some(a =>
        slotStart < a.endTime && slotEnd > a.startTime
      )

      if (!hasConflict) {
        slots.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
      }
    }

    if (slots.length > 0) {
      availability[dateStr] = slots
    }
  }

  return reply.send({ availability })
}

// POST /api/public/:slug/book
export async function createPublicBooking(
  req: FastifyRequest<{ Params: { slug: string }; Body: PublicBookingInput }>,
  reply: FastifyReply
) {
  const { slug } = req.params
  const { startTime, guestName, guestPhone, guestEmail, notes } = req.body

  const user = await prisma.user.findUnique({
    where: { slug },
    include: { bookingSettings: true },
  })

  if (!user || !user.bookingSettings?.isPublic) {
    return reply.status(404).send({ message: 'Profil bulunamadı' })
  }

  const start = new Date(startTime)
  const end   = new Date(start.getTime() + user.bookingSettings.sessionDuration * 60000)

  // Çakışma kontrolü
  const conflict = await prisma.appointment.findFirst({
    where: {
      userId: user.id,
      status: { notIn: ['cancelled'] },
      AND: [
        { startTime: { lt: end } },
        { endTime:   { gt: start } },
      ],
    },
  })

  if (conflict) {
    return reply.status(409).send({ message: 'Bu saat artık müsait değil', code: 'CONFLICT' })
  }

  const appointment = await prisma.appointment.create({
    data: {
      userId: user.id,
      startTime: start,
      endTime: end,
      guestName,
      guestPhone,
      guestEmail: guestEmail || null,
      notes,
      status: 'pending',
      source: 'booking',
    },
  })

  // PRD 6.1: Yeni Randevu Tetikleyici
  await triggerActivepieces('new_appointment', {
    appointmentId: appointment.id,
    patientName: guestName,
    patientPhone: guestPhone,
    scheduledAt: appointment.startTime,
    clinicName: `${user.firstName} ${user.lastName}`,
  })

  return reply.status(201).send({
    message: 'Randevunuz alındı',
    appointment: {
      id: appointment.id,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
      status: appointment.status,
    },
  })
}
