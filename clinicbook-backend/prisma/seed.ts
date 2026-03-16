import { PrismaClient, Profession } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding...')

  const password = await bcrypt.hash('password123', 12)

  const user = await prisma.user.upsert({
    where: { email: 'demo@clinicbook.com' },
    update: {},
    create: {
      email: 'demo@clinicbook.com',
      password,
      firstName: 'Ahmet',
      lastName: 'Kaya',
      phone: '0532 000 0000',
      profession: Profession.physiotherapist,
      slug: 'ahmet-kaya',
      about: 'Sporcu rehabilitasyonu ve manuel terapi alanlarında uzman fizyoterapist.',
      address: 'Kadıköy, İstanbul',

      workingHours: {
        create: [
          { dayOfWeek: 0, isActive: true,  startTime: '09:00', endTime: '18:00' },
          { dayOfWeek: 1, isActive: true,  startTime: '09:00', endTime: '18:00' },
          { dayOfWeek: 2, isActive: true,  startTime: '09:00', endTime: '18:00' },
          { dayOfWeek: 3, isActive: true,  startTime: '09:00', endTime: '18:00' },
          { dayOfWeek: 4, isActive: true,  startTime: '09:00', endTime: '17:00' },
          { dayOfWeek: 5, isActive: false, startTime: '10:00', endTime: '14:00' },
          { dayOfWeek: 6, isActive: false, startTime: '10:00', endTime: '14:00' },
        ],
      },

      bookingSettings: {
        create: { sessionDuration: 45, bufferTime: 0, isPublic: true },
      },

      notifications: {
        create: {},
      },
    },
  })

  console.log(`✅ Demo user: ${user.email} / password123`)
  console.log(`✅ Booking URL: /book/${user.slug}`)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
