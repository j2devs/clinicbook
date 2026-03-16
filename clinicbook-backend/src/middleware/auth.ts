import { FastifyRequest, FastifyReply } from 'fastify'

export async function authenticate(req: FastifyRequest, reply: FastifyReply) {
  try {
    await req.jwtVerify()
    const payload = req.user as { userId: string; type: string }

    if (payload.type !== 'access') {
      return reply.status(401).send({ message: 'Geçersiz token tipi' })
    }
  } catch {
    return reply.status(401).send({ message: 'Yetkisiz erişim' })
  }
}
