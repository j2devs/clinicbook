import { FastifyInstance } from 'fastify'
import { prisma } from './prisma'
import crypto from 'crypto'

export interface JwtPayload {
  userId: string
  email: string
  type: 'access' | 'refresh'
}

// Access token — 15 dakika
export function signAccessToken(app: FastifyInstance, payload: Omit<JwtPayload, 'type'>) {
  return app.jwt.sign(
    { ...payload, type: 'access' },
    { expiresIn: process.env.JWT_ACCESS_EXPIRES ?? '15m' }
  )
}

// Refresh token — rastgele string, DB'ye kaydedilir
export function generateRefreshToken() {
  return crypto.randomBytes(64).toString('hex')
}

// Refresh token'ı DB'ye kaydet
export async function saveRefreshToken(userId: string, token: string) {
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 7) // 7 gün

  return prisma.refreshToken.create({
    data: { userId, token, expiresAt },
  })
}

// Eski refresh token'ları temizle (logout veya rotation)
export async function revokeRefreshToken(token: string) {
  await prisma.refreshToken.deleteMany({ where: { token } })
}

// Kullanıcının tüm refresh token'larını geçersiz kıl (tüm cihazlardan çıkış)
export async function revokeAllRefreshTokens(userId: string) {
  await prisma.refreshToken.deleteMany({ where: { userId } })
}

// Süresi geçmiş token'ları temizle (cron job veya her login'de tetiklenebilir)
export async function cleanExpiredTokens() {
  await prisma.refreshToken.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  })
}
