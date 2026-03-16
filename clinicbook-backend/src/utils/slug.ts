import { prisma } from './prisma'

// "Ahmet Kaya" → "ahmet-kaya"
function toSlug(firstName: string, lastName: string): string {
  return `${firstName}-${lastName}`
    .toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .trim()
}

// Çakışırsa ahmet-kaya-2, ahmet-kaya-3 şeklinde devam et
export async function generateUniqueSlug(firstName: string, lastName: string): Promise<string> {
  const base = toSlug(firstName, lastName)
  let slug = base
  let attempt = 1

  while (true) {
    const existing = await prisma.user.findUnique({ where: { slug } })
    if (!existing) return slug
    attempt++
    slug = `${base}-${attempt}`
  }
}
