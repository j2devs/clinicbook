export type Profession = 'physiotherapist' | 'dentist' | 'psychologist' | 'other'

export type UserRole = 'clinician' | 'admin'

export interface User {
    id: string
    email: string
    firstName: string
    lastName: string
    role: UserRole
    profession: Profession
    slug: string
    phone?: string
    address?: string
    logoUrl?: string
    createdAt: string
}

export interface LoginRequest {
    email: string
    password: string
}

export interface RegisterRequest {
    firstName: string
    lastName: string
    email: string
    password: string
    profession: Profession
}

export interface AuthResponse {
    accessToken: string
    user: User
}