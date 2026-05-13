import Fastify from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import jwt from '@fastify/jwt'
import multipart from '@fastify/multipart'
import fastifyStatic from '@fastify/static'
import path from 'path'
import fs from 'fs'
import { routes } from './routes'
import { initScheduler } from './services/scheduler'

// ─── Fail-fast: kritik env değişkenleri eksikse ayağa kalkma ───────────────────
const REQUIRED_ENV = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'DATABASE_URL']
for (const key of REQUIRED_ENV) {
  if (!process.env[key] || process.env[key]!.length < 16) {
    console.error(`❌ ${key} tanımlı değil veya çok kısa. .env dosyanızı kontrol edin.`)
    process.exit(1)
  }
}

const app = Fastify({
  bodyLimit: 10485760, // 10MB
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
    transport: process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
  },
})

async function bootstrap() {
  // ─── Plugins ──────────────────────────────────────────────────────────────
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc:  ["'self'"],
        styleSrc:   ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc:    ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc:     ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: ["'self'"],
        objectSrc:  ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })

  await app.register(cors, {
    origin: (process.env.CORS_ORIGINS ?? 'http://localhost:5173').split(','),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })

  // Genel rate limit (auth route'ları için stricter limit per-route'da override edilir)
  await app.register(rateLimit, {
    global: true,
    max: 200,
    timeWindow: '1 minute',
    keyGenerator: (req) => req.ip,
  })

  await app.register(jwt, {
    secret: process.env.JWT_ACCESS_SECRET!,
  })

  await app.register(multipart, {
    limits: {
      fileSize: 5242880, // 5MB limit
    }
  })

  const uploadsDir = path.join(process.cwd(), 'uploads')
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true })
  }

  await app.register(fastifyStatic, {
    root: uploadsDir,
    prefix: '/uploads/',
    decorateReply: false, // Diğer pluginlerle çakışmaması için
  })

  // ─── Routes ───────────────────────────────────────────────────────────────
  await app.register(routes)

  // ─── Global error handler ─────────────────────────────────────────────────
  app.setErrorHandler((error: any, _req, reply) => {
    app.log.error(error)

    if (error.statusCode === 429) {
      return reply.status(429).send({ message: 'Çok fazla istek. Lütfen bekleyin.' })
    }

    const statusCode = error.statusCode ?? 500
    let message = error.message

    if (statusCode >= 500) {
      message = 'Sunucu hatası oluştu'
    }

    // Prisma hataları için daha anlamlı mesajlar (opsiyonel ama iyi olur)
    if (error.code === 'P2002') {
      return reply.status(409).send({ message: 'Bu kayıt zaten mevcut' })
    }

    return reply.status(statusCode).send({ message })
  })

  // ─── Start ────────────────────────────────────────────────────────────────
  const port = Number(process.env.PORT ?? 3000)
  const host = process.env.HOST ?? '0.0.0.0'

  initScheduler()

  await app.listen({ port, host })
  app.log.info(`🚀 ClinicBook API → http://${host}:${port}`)
}

bootstrap().catch((err) => {
  console.error('❌ Server başlatılamadı:', err)
  process.exit(1)
})
