import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../utils/prisma'
import { triggerActivepieces } from '../services/activepieces'
import type { CreateAppointmentInput, UpdateAppointmentInput, UpdateStatusInput } from '../types/schemas'

// Çakışma kontrolü — aynı klinisyenin aynı saatte başka randevusu var mı?
async function hasConflict(
  userId: string,
  startTime: Date,
  endTime: Date,
  excludeId?: string
): Promise<boolean> {
  const conflict = await prisma.appointment.findFirst({
    where: {
      userId,
      id: excludeId ? { not: excludeId } : undefined,
      status: { notIn: ['cancelled'] },
      AND: [
        { startTime: { lt: endTime } },
        { endTime:   { gt: startTime } },
      ],
    },
  })
  return !!conflict
}

export async function listAppointments(req: FastifyRequest<{
  Querystring: { from?: string; to?: string; status?: string }
}>, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }
  const { from, to, status } = req.query

  const appointments = await prisma.appointment.findMany({
    where: {
      userId,
      ...(from || to ? {
        startTime: {
          ...(from ? { gte: new Date(from) } : {}),
          ...(to   ? { lte: new Date(to)   } : {}),
        },
      } : {}),
      ...(status ? { status: status as any } : {}),
    },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true } },
    },
    orderBy: { startTime: 'asc' },
  })

  return reply.send({ appointments })
}

export async function createAppointment(
  req: FastifyRequest<{ Body: CreateAppointmentInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { startTime, endTime, ...rest } = req.body

  const start = new Date(startTime)
  const end   = new Date(endTime)

  if (start >= end) {
    return reply.status(400).send({ message: 'Bitiş zamanı başlangıçtan sonra olmalı' })
  }

  const conflict = await hasConflict(userId, start, end)
  if (conflict) {
    return reply.status(409).send({ message: 'Bu saatte başka bir randevu mevcut', code: 'CONFLICT' })
  }

  // Boş string'leri null'a çevir
  const data = {
    ...rest,
    guestEmail: rest.guestEmail || null,
  }

  const appointment = await prisma.appointment.create({
    data: { userId, startTime: start, endTime: end, ...data },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true } },
      user: { select: { firstName: true, lastName: true } }
    },
  })

  // PRD 6.1: Yeni Randevu Tetikleyici
  await triggerActivepieces('new_appointment', {
    appointmentId: appointment.id,
    patientName: appointment.patient?.firstName || appointment.guestName,
    patientPhone: appointment.patient?.phone || appointment.guestPhone,
    scheduledAt: appointment.startTime,
    clinicName: `${appointment.user.firstName} ${appointment.user.lastName}`,
  })

  return reply.status(201).send({ appointment })
}

export async function getAppointment(
  req: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id } = req.params

  const appointment = await prisma.appointment.findFirst({
    where: { id, userId },
    include: {
      patient: true,
    },
  })

  if (!appointment) return reply.status(404).send({ message: 'Randevu bulunamadı' })
  return reply.send({ appointment })
}

export async function updateAppointment(
  req: FastifyRequest<{ Params: { id: string }; Body: UpdateAppointmentInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id } = req.params
  const { startTime, endTime, ...rest } = req.body

  const existing = await prisma.appointment.findFirst({ where: { id, userId } })
  if (!existing) return reply.status(404).send({ message: 'Randevu bulunamadı' })

  const start = startTime ? new Date(startTime) : existing.startTime
  const end   = endTime   ? new Date(endTime)   : existing.endTime

  if (start >= end) {
    return reply.status(400).send({ message: 'Bitiş zamanı başlangıçtan sonra olmalı' })
  }

  if (startTime || endTime) {
    const conflict = await hasConflict(userId, start, end, id)
    if (conflict) {
      return reply.status(409).send({ message: 'Bu saatte başka bir randevu mevcut', code: 'CONFLICT' })
    }
  }

  const appointment = await prisma.appointment.update({
    where: { id },
    data: { startTime: start, endTime: end, ...rest },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true } },
    },
  })

  return reply.send({ appointment })
}

export async function deleteAppointment(
  req: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id } = req.params

  const existing = await prisma.appointment.findFirst({ where: { id, userId } })
  if (!existing) return reply.status(404).send({ message: 'Randevu bulunamadı' })

  await prisma.appointment.delete({ where: { id } })
  return reply.send({ message: 'Randevu silindi' })
}

export async function updateAppointmentStatus(
  req: FastifyRequest<{ Params: { id: string }; Body: UpdateStatusInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id } = req.params
  const { status } = req.body

  const existing = await prisma.appointment.findFirst({ 
    where: { id, userId },
    include: { patient: true, user: true }
  })
  if (!existing) return reply.status(404).send({ message: 'Randevu bulunamadı' })

  const appointment = await prisma.appointment.update({
    where: { id },
    data: { status },
  })

  // PRD 6.1: Randevu İptali Tetikleyici
  if (status === 'cancelled') {
    await triggerActivepieces('appointment_cancelled', {
      appointmentId: id,
      patientName: existing.patient?.firstName || existing.guestName,
      patientPhone: existing.patient?.phone || existing.guestPhone,
      scheduledAt: existing.startTime,
      clinicName: `${existing.user.firstName} ${existing.user.lastName}`,
    })
  }

  return reply.send({ appointment })
}
