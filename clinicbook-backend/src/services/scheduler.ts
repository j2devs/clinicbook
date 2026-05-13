import cron from 'node-cron'
import crypto from 'crypto'
import { prisma } from '../utils/prisma'
import { addHours } from 'date-fns'
import { triggerActivepieces } from './activepieces'

export function initScheduler() {
  console.log('🚀 Scheduler initialized')

  // 1. 24 Saat Hatırlatma — Her gün 09:00'da çalışır (PRD 6.3)
  // Not: Geliştirme aşamasında test için her dakika çalışacak şekilde de ayarlanabilir.
  cron.schedule('0 9 * * *', async () => {
    console.log('[Scheduler] Running 24h reminders...')
    const now = new Date()
    const targetStart = addHours(now, 23)
    const targetEnd = addHours(now, 25)

    const appointments = await prisma.appointment.findMany({
      where: {
        status: 'confirmed',
        sms24hSent: false,
        startTime: {
          gte: targetStart,
          lte: targetEnd,
        },
      },
      include: {
        patient: true,
        user: true,
      },
    })

    for (const apt of appointments) {
      const name = apt.patient?.firstName || apt.guestName
      const phone = apt.patient?.phone || apt.guestPhone
      
      if (phone) {
        await triggerActivepieces('24h_reminder', {
          appointmentId: apt.id,
          patientName: name,
          patientPhone: phone,
          startTime: apt.startTime,
          clinicName: `${apt.user.firstName} ${apt.user.lastName}`,
        })

        await prisma.appointment.update({
          where: { id: apt.id },
          data: { sms24hSent: true },
        })
      }
    }
  })

  // 2. 2 Saat Hatırlatma — Her saat başı çalışır (PRD 6.3)
  cron.schedule('0 * * * *', async () => {
    console.log('[Scheduler] Running 2h reminders...')
    const now = new Date()
    const targetStart = addHours(now, 1)
    const targetEnd = addHours(now, 3)

    const appointments = await prisma.appointment.findMany({
      where: {
        status: 'confirmed',
        sms2hSent: false,
        startTime: {
          gte: targetStart,
          lte: targetEnd,
        },
      },
      include: {
        patient: true,
        user: true,
      },
    })

    for (const apt of appointments) {
      const name = apt.patient?.firstName || apt.guestName
      const phone = apt.patient?.phone || apt.guestPhone

      if (phone) {
        await triggerActivepieces('2h_reminder', {
          appointmentId: apt.id,
          patientName: name,
          patientPhone: phone,
          startTime: apt.startTime,
          clinicName: `${apt.user.firstName} ${apt.user.lastName}`,
        })

        await prisma.appointment.update({
          where: { id: apt.id },
          data: { sms2hSent: true },
        })
      }
    }
  })

  // 3. Anket Tetikleyici — Her 30 dakikada bir (PRD 6.3)
  // Biten randevular için anket linki gönderir
  cron.schedule('*/30 * * * *', async () => {
    console.log('[Scheduler] Checking for finished appointments to send surveys...')
    const now = new Date()
    
    const appointments = await prisma.appointment.findMany({
      where: {
        status: 'completed',
        surveySent: false,
        endTime: {
          lte: now,
          gte: addHours(now, -2), // Son 2 saat içinde bitenler (çok eski randevulara gitmesin)
        },
      },
      include: {
        patient: true,
        user: true,
      },
    })

    for (const apt of appointments) {
      const name = apt.patient?.firstName || apt.guestName
      const phone = apt.patient?.phone || apt.guestPhone

      if (phone) {
        const surveyToken = crypto.randomBytes(24).toString('hex')

        await prisma.appointment.update({
          where: { id: apt.id },
          data: { surveySent: true, surveyToken },
        })

        await triggerActivepieces('survey_invite', {
          appointmentId: apt.id,
          patientName: name,
          patientPhone: phone,
          clinicName: `${apt.user.firstName} ${apt.user.lastName}`,
          surveyLink: `${process.env.FRONTEND_URL}/survey/${apt.id}?token=${surveyToken}`,
        })
      }
    }
  })
}
