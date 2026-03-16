import { FastifyRequest, FastifyReply } from 'fastify'
import bcrypt from 'bcryptjs'
import { prisma } from '../utils/prisma'
import {
  signAccessToken, generateRefreshToken,
  saveRefreshToken, revokeRefreshToken, revokeAllRefreshTokens, cleanExpiredTokens,
} from '../utils/jwt'
import { generateUniqueSlug } from '../utils/slug'
import type { RegisterInput, LoginInput } from '../types/schemas'

export async function register(req: FastifyRequest<{ Body: RegisterInput }>, reply: FastifyReply) {
  const { email, password, firstName, lastName, profession } = req.body

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return reply.status(409).send({ message: 'Bu e-posta zaten kayıtlı' })
  }

  const hashedPassword = await bcrypt.hash(password, 12)
  const slug = await generateUniqueSlug(firstName, lastName)

  const user = await prisma.user.create({
    data: {
      email, password: hashedPassword, firstName, lastName, slug,
      profession: profession ?? 'other',
      workingHours: {
        create: Array.from({ length: 7 }, (_, i) => ({
          dayOfWeek: i,
          isActive: i < 5,
          startTime: '09:00',
          endTime: '18:00',
        })),
      },
      bookingSettings: {
        create: { sessionDuration: 45, bufferTime: 0, isPublic: true },
      },
      notifications: { create: {} },
    },
    select: { id: true, email: true, firstName: true, lastName: true, profession: true, slug: true },
  })

  const accessToken = signAccessToken(req.server, { userId: user.id, email: user.email })
  const refreshToken = generateRefreshToken()
  await saveRefreshToken(user.id, refreshToken)

  return reply.status(201).send({ accessToken, refreshToken, user })
}

export async function login(req: FastifyRequest<{ Body: LoginInput }>, reply: FastifyReply) {
  const { email, password } = req.body

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    return reply.status(401).send({ message: 'E-posta veya şifre hatalı' })
  }

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) {
    return reply.status(401).send({ message: 'E-posta veya şifre hatalı' })
  }

  // Süresi dolmuş token'ları temizle
  await cleanExpiredTokens()

  const accessToken = signAccessToken(req.server, { userId: user.id, email: user.email })
  const refreshToken = generateRefreshToken()
  await saveRefreshToken(user.id, refreshToken)

  const { password: _, ...userWithoutPassword } = user

  return reply.send({ accessToken, refreshToken, user: userWithoutPassword })
}

export async function refresh(req: FastifyRequest<{ Body: { refreshToken: string } }>, reply: FastifyReply) {
  const { refreshToken } = req.body

  const stored = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
    include: { user: true },
  })

  if (!stored || stored.expiresAt < new Date()) {
    if (stored) await revokeRefreshToken(refreshToken)
    return reply.status(401).send({ message: 'Refresh token geçersiz veya süresi dolmuş' })
  }

  // Token rotation — eskiyi sil, yenisini üret
  await revokeRefreshToken(refreshToken)

  const newAccessToken = signAccessToken(req.server, { userId: stored.user.id, email: stored.user.email })
  const newRefreshToken = generateRefreshToken()
  await saveRefreshToken(stored.user.id, newRefreshToken)

  return reply.send({ accessToken: newAccessToken, refreshToken: newRefreshToken })
}

export async function logout(req: FastifyRequest<{ Body: { refreshToken?: string } }>, reply: FastifyReply) {
  const { refreshToken } = req.body
  if (refreshToken) {
    await revokeRefreshToken(refreshToken)
  }
  return reply.send({ message: 'Çıkış yapıldı' })
}

export async function logoutAll(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }
  await revokeAllRefreshTokens(userId)
  return reply.send({ message: 'Tüm cihazlardan çıkış yapıldı' })
}

export async function me(req: FastifyRequest, reply: FastifyReply) {
  const { userId } = req.user as { userId: string }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, email: true, firstName: true, lastName: true,
      phone: true, address: true, profession: true, slug: true,
      about: true, logoUrl: true, createdAt: true,
    },
  })

  if (!user) return reply.status(404).send({ message: 'Kullanıcı bulunamadı' })
  return reply.send({ user })
}
