import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../utils/prisma'
import type { CreatePatientInput, UpdatePatientInput } from '../types/schemas'

export async function listPatients(req: FastifyRequest<{
  Querystring: { search?: string }
}>, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }
  const { search } = req.query

  const patients = await prisma.patient.findMany({
    where: {
      userId,
      ...(search ? {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName:  { contains: search, mode: 'insensitive' } },
          { phone:     { contains: search } },
        ],
      } : {}),
    },
    include: {
      _count: { select: { appointments: true } },
      appointments: {
        orderBy: { startTime: 'desc' },
        take: 1,
        select: { startTime: true, status: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return reply.send({ patients })
}

export async function createPatient(
  req: FastifyRequest<{ Body: CreatePatientInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }

  const patient = await prisma.patient.create({
    data: { userId, ...req.body },
  })

  return reply.status(201).send({ patient })
}

export async function getPatient(
  req: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id } = req.params

  const patient = await prisma.patient.findFirst({
    where: { id, userId },
    include: {
      appointments: {
        orderBy: { startTime: 'desc' },
        take: 10,
      },
    },
  })

  if (!patient) return reply.status(404).send({ message: 'Hasta bulunamadı' })
  return reply.send({ patient })
}

export async function updatePatient(
  req: FastifyRequest<{ Params: { id: string }; Body: UpdatePatientInput }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id } = req.params

  const existing = await prisma.patient.findFirst({ where: { id, userId } })
  if (!existing) return reply.status(404).send({ message: 'Hasta bulunamadı' })

  const patient = await prisma.patient.update({
    where: { id },
    data: req.body,
  })

  return reply.send({ patient })
}

export async function deletePatient(
  req: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply
) {
  const { userId } = req.user as { userId: string }
  const { id } = req.params

  const existing = await prisma.patient.findFirst({ where: { id, userId } })
  if (!existing) return reply.status(404).send({ message: 'Hasta bulunamadı' })

  await prisma.patient.delete({ where: { id } })
  return reply.send({ message: 'Hasta silindi' })
}
