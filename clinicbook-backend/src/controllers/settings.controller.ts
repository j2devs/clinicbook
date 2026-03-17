import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../utils/prisma'
import path from 'path'
import fs from 'fs'
import { pipeline } from 'stream'
import { promisify } from 'util'
import type {
  UpdateProfileInput, WorkingHoursInput,
  BlockedDateInput, BookingSettingsInput,
} from '../types/schemas'

const pump = promisify(pipeline)

// ─── Profil ───────────────────────────────────────────────────────────────────

export async function uploadLogo(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }
  req.log.info({ userId, user: req.user }, 'Upload attempt')
  const data = await req.file()
  
  if (!data) {
    req.log.error('No file in request')
    return reply.status(400).send({ message: 'Dosya seçilmedi' })
  }

  // Sadece resim dosyalarına izin ver
  const allowedMimetypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  if (!allowedMimetypes.includes(data.mimetype)) {
    req.log.error({ mimetype: data.mimetype }, 'Invalid mimetype')
    return reply.status(400).send({ message: 'Sadece resim dosyaları (JPG, PNG, WEBP, GIF) yüklenebilir.' })
  }

  const ext = path.extname(data.filename)
  const filename = `${userId}-${Date.now()}${ext}`
  const uploadsDir = path.join(process.cwd(), 'uploads')
  const saveTo = path.join(uploadsDir, filename)
  
  req.log.info({ filename, saveTo }, 'Preparing to save file')

  try {
    // Eski logoyu bul ve sil
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { logoUrl: true }
    })

    if (user?.logoUrl && user.logoUrl.startsWith('/uploads/')) {
      const oldFilename = user.logoUrl.replace('/uploads/', '')
      const oldPath = path.join(uploadsDir, oldFilename)
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath)
      }
    }

    // Yeni dosyayı kaydet
    try {
      await pump(data.file, fs.createWriteStream(saveTo))
    } catch (saveErr: any) {
      req.log.error(saveErr, 'File saving error')
      return reply.status(500).send({ message: 'Dosya sunucuya kaydedilemedi' })
    }

    // URL'i veritabanına kaydet
    try {
      const logoUrl = `/uploads/${filename}`
      await prisma.user.update({
        where: { id: userId },
        data: { logoUrl },
      })
      return reply.send({ logoUrl })
    } catch (dbErr: any) {
      req.log.error(dbErr, 'Database update error')
      return reply.status(500).send({ message: 'Logo URL veritabanına kaydedilemedi' })
    }
  } catch (err: any) {
    req.log.error(err, 'General upload error')
    return reply.status(500).send({ message: 'Logo yüklenirken bir hata oluştu' })
  }
}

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
      phone: true, address: true, profession: true, slug: true, about: true, logoUrl: true,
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
  const body = req.body as any

  const settings = await prisma.notificationSettings.upsert({
    where: { userId },
    update: body,
    create: { userId, ...body },
  })

  return reply.send({ settings })
}
