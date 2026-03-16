import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../utils/prisma'
import type { CreateSessionNoteInput, UpdateSessionNoteInput } from '../types/schemas'

export async function listNotes(
  req: FastifyRequest<{ Params: { id: string } }>, // appointmentId
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id: appointmentId } = req.params

  const appointment = await prisma.appointment.findFirst({
    where: { id: appointmentId, userId }
  })

  if (!appointment) {
    return reply.status(404).send({ message: 'Randevu bulunamadı' })
  }

  const notes = await prisma.sessionNote.findMany({
    where: { appointmentId },
    orderBy: { createdAt: 'desc' }
  })

  return reply.send({ notes })
}

export async function createNote(
  req: FastifyRequest<{ Params: { id: string }; Body: CreateSessionNoteInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id: appointmentId } = req.params
  const { content } = req.body

  const appointment = await prisma.appointment.findFirst({
    where: { id: appointmentId, userId }
  })

  if (!appointment) {
    return reply.status(404).send({ message: 'Randevu bulunamadı' })
  }

  const note = await prisma.sessionNote.create({
    data: { appointmentId, content }
  })

  return reply.status(201).send({ note })
}

export async function updateNote(
  req: FastifyRequest<{ Params: { id: string }; Body: UpdateSessionNoteInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id } = req.params // noteId
  const { content } = req.body

  const existingNote = await prisma.sessionNote.findFirst({
    where: { id },
    include: { appointment: true }
  })

  if (!existingNote || existingNote.appointment.userId !== userId) {
    return reply.status(404).send({ message: 'Not bulunamadı' })
  }

  const note = await prisma.sessionNote.update({
    where: { id },
    data: { content }
  })

  return reply.send({ note })
}

export async function deleteNote(
  req: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id } = req.params // noteId

  const existingNote = await prisma.sessionNote.findFirst({
    where: { id },
    include: { appointment: true }
  })

  if (!existingNote || existingNote.appointment.userId !== userId) {
    return reply.status(404).send({ message: 'Not bulunamadı' })
  }

  await prisma.sessionNote.delete({ where: { id } })
  return reply.send({ message: 'Not silindi' })
}
