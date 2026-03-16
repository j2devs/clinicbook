import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../utils/prisma'

/**
 * İletimerkezi SMS Durum Webhook'u (PRD 5.8)
 * SMS'in iletilip iletilmediğini takip eder.
 */
export async function handleSmsStatus(req: FastifyRequest, reply: FastifyReply) {
  const payload = req.body as any
  
  // İletimerkezi genellikle query param veya body ile status, message_id vb. gönderir.
  // Burada basitçe logluyoruz, gerçek entegrasyonda ilgili randevuyu bulup status güncellenebilir.
  console.log('[Webhook] SMS Status Received:', payload)

  // Örnek: Eğer payload içinde custom_id (appointmentId) varsa:
  if (payload.custom_id && payload.status) {
    // Burada smsLog gibi bir tablo olsa orayı güncelleyebilirdik.
    // Şimdilik sadece başarılı döndürüyoruz.
  }

  return reply.send({ received: true })
}

/**
 * Anket Bildirim Webhook'u (PRD 5.8)
 * Activepieces veya harici bir sistemden gelen anket verilerini işlemek için.
 */
export async function handleSurveyNotify(req: FastifyRequest, reply: FastifyReply) {
  const payload = req.body as any
  console.log('[Webhook] Survey Notify Received:', payload)

  // Harici bir sistem anket sonucunu buraya pushlarsa burada işlenebilir.
  
  return reply.send({ received: true })
}
