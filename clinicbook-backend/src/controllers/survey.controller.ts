import { FastifyRequest, FastifyReply } from 'fastify'
import crypto from 'crypto'
import { prisma } from '../utils/prisma'
import { triggerActivepieces } from '../services/activepieces'
import type { SurveyResponseInput } from '../types/schemas'

export async function createSurveyResponse(
  req: FastifyRequest<{
    Params: { appointmentId: string }
    Querystring: { token?: string }
    Body: SurveyResponseInput
  }>,
  reply: FastifyReply
) {
  const { appointmentId } = req.params
  const { token } = req.query
  const { score, feedback } = req.body

  if (!token) {
    return reply.status(401).send({ message: 'Anket linki geçersiz' })
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: { user: true, patient: true }
  })

  if (!appointment) {
    return reply.status(404).send({ message: 'Randevu bulunamadı' })
  }

  // Token doğrulama — timing-safe karşılaştırma
  if (!appointment.surveyToken) {
    return reply.status(401).send({ message: 'Anket linki geçersiz' })
  }

  const a = Buffer.from(token)
  const b = Buffer.from(appointment.surveyToken)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return reply.status(401).send({ message: 'Anket linki geçersiz' })
  }

  // Randevu zaten bir ankete sahip mi?
  const existingSurvey = await prisma.survey.findUnique({
    where: { appointmentId }
  })

  if (existingSurvey) {
    return reply.status(400).send({ message: 'Bu randevu için zaten anket doldurulmuş' })
  }

  const survey = await prisma.survey.create({
    data: { appointmentId, score, feedback }
  })

  // PRD 5.8: Olumsuz anket → Telegram uyarısı (Activepieces üzerinden)
  if (score <= 3) {
    await triggerActivepieces('survey_response', {
      appointmentId: appointment.id,
      score,
      feedback,
      patientName: appointment.patient?.firstName || appointment.guestName,
      clinicName: `${appointment.user.firstName} ${appointment.user.lastName}`,
    })
  }

  return reply.status(201).send({ survey })
}

export async function listSurveys(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }

  const surveys = await prisma.survey.findMany({
    where: {
      appointment: { userId }
    },
    include: {
      appointment: {
        include: { patient: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  return reply.send({ surveys })
}

export async function getSurveySummary(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }

  const surveys = await prisma.survey.findMany({
    where: {
      appointment: { userId }
    }
  })

  const total = surveys.length
  if (total === 0) {
    return reply.send({ total: 0, averageScore: 0, counts: {} })
  }

  const averageScore = surveys.reduce((acc, s) => acc + s.score, 0) / total
  
  const counts = surveys.reduce((acc: any, s) => {
    acc[s.score] = (acc[s.score] || 0) + 1
    return acc
  }, {})

  return reply.send({
    total,
    averageScore: Number(averageScore.toFixed(2)),
    counts
  })
}
