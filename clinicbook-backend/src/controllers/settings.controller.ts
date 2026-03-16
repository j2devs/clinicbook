import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../utils/prisma'
import type {
  UpdateProfileInput, WorkingHoursInput,
  BlockedDateInput, BookingSettingsInput,
} from '../types/schemas'

// ─── Profil ───────────────────────────────────────────────────────────────────

export async function updateProfile(
  req: FastifyRequest<{ Body: UpdateProfileInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }

  const user = await prisma.user.update({
    where: { id: userId },
    data: req.body,
    select: {
      id: true, email: true, firstName: true, lastName: true,
      phone: true, address: true, profession: true, slug: true, about: true,
    },
  })

  return reply.send({ user })
}

// ─── Çalışma Saatleri ─────────────────────────────────────────────────────────

export async function getWorkingHours(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }

  const workingHours = await prisma.workingHours.findMany({
    where: { userId },
    orderBy: { dayOfWeek: 'asc' },
  })

  return reply.send({ workingHours })
}

export async function updateWorkingHours(
  req: FastifyRequest<{ Body: WorkingHoursInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }

  // Upsert — her gün için güncelle veya oluştur
  const updated = await Promise.all(
    req.body.workingHours.map(day =>
      prisma.workingHours.upsert({
        where: { userId_dayOfWeek: { userId, dayOfWeek: day.dayOfWeek } },
        update: { isActive: day.isActive, startTime: day.startTime, endTime: day.endTime },
        create: { userId, ...day },
      })
    )
  )

  return reply.send({ workingHours: updated })
}

// ─── Bloke Tarihler ───────────────────────────────────────────────────────────

export async function listBlockedDates(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }

  const blockedDates = await prisma.blockedDate.findMany({
    where: { userId },
    orderBy: { date: 'asc' },
  })

  return reply.send({ blockedDates })
}

export async function createBlockedDate(
  req: FastifyRequest<{ Body: BlockedDateInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }

  const blockedDate = await prisma.blockedDate.create({
    data: {
      userId,
      date: new Date(req.body.date),
      reason: req.body.reason,
    },
  })

  return reply.status(201).send({ blockedDate })
}

export async function deleteBlockedDate(
  req: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id } = req.params

  const existing = await prisma.blockedDate.findFirst({ where: { id, userId } })
  if (!existing) return reply.status(404).send({ message: 'Kayıt bulunamadı' })

  await prisma.blockedDate.delete({ where: { id } })
  return reply.send({ message: 'Tarih engeli kaldırıldı' })
}

// ─── Booking Ayarları ─────────────────────────────────────────────────────────

export async function getBookingSettings(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }

  const settings = await prisma.bookingSettings.findUnique({ where: { userId } })
  return reply.send({ settings })
}

export async function updateBookingSettings(
  req: FastifyRequest<{ Body: BookingSettingsInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }

  const settings = await prisma.bookingSettings.upsert({
    where: { userId },
    update: req.body,
    create: { userId, ...req.body },
  })

  return reply.send({ settings })
}

// ─── Bildirim Ayarları ────────────────────────────────────────────────────────

export async function getNotificationSettings(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }
  const settings = await prisma.notificationSettings.findUnique({ where: { userId } })
  return reply.send({ settings })
}

export async function updateNotificationSettings(
  req: FastifyRequest<{ Body: any }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }

  const settings = await prisma.notificationSettings.upsert({
    where: { userId },
    update: req.body,
    create: { userId, ...req.body },
  })

  return reply.send({ settings })
}
