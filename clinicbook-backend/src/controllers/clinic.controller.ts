import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../utils/prisma'
import { subMonths, startOfMonth, endOfMonth } from 'date-fns'

export async function getMyClinic(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }

  const clinic = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      profession: true,
      slug: true,
      about: true,
      address: true,
      logoUrl: true,
      createdAt: true,
    }
  })

  if (!clinic) return reply.status(404).send({ message: 'Klinik bulunamadı' })

  return reply.send({ clinic })
}

export async function getClinicStats(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }

  // 1. Genel Sayılar
  const totalAppointments = await prisma.appointment.count({ where: { userId } })
  const totalPatients = await prisma.patient.count({ where: { userId } })
  
  const completedCount = await prisma.appointment.count({ 
    where: { userId, status: 'completed' } 
  })
  
  const noShowCount = await prisma.appointment.count({ 
    where: { userId, status: 'cancelled' } // No-show PRD'de iptal içinde veya ayrı statü olabilir, burada cancelled/no-show mantığı
  })

  // 2. Oranlar
  const completionRate = totalAppointments > 0 ? (completedCount / totalAppointments) * 100 : 0
  
  // 3. Anket Ortalaması
  const surveys = await prisma.survey.findMany({
    where: { appointment: { userId } },
    select: { score: true }
  })
  const avgSurveyScore = surveys.length > 0 
    ? surveys.reduce((acc, s) => acc + s.score, 0) / surveys.length 
    : 0

  // 4. Aylık Randevu Dağılımı (Son 6 Ay)
  const monthlyData = []
  for (let i = 5; i >= 0; i--) {
    const date = subMonths(new Date(), i)
    const start = startOfMonth(date)
    const end = endOfMonth(date)
    
    const count = await prisma.appointment.count({
      where: {
        userId,
        startTime: { gte: start, lte: end }
      }
    })
    
    monthlyData.push({
      month: date.toLocaleString('tr-TR', { month: 'long' }),
      count
    })
  }

  // 5. Kaynak Dağılımı
  const manualCount = await prisma.appointment.count({ where: { userId, source: 'manual' } })
  const bookingCount = await prisma.appointment.count({ where: { userId, source: 'booking' } })

  return reply.send({
    summary: {
      totalAppointments,
      totalPatients,
      completedCount,
      noShowCount,
      completionRate: Number(completionRate.toFixed(1)),
      avgSurveyScore: Number(avgSurveyScore.toFixed(2)),
    },
    monthlyData,
    sources: {
      manual: manualCount,
      booking: bookingCount
    }
  })
}
