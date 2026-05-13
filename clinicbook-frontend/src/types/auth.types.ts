export type Profession =
    | 'physiotherapist'
    | 'psychologist'
    | 'dentist'
    | 'doctor'
    | 'dietitian'
    | 'other'

export interface User {
    id: string
    email: string
    firstName: string
    lastName: string
    profession: Profession
    slug: string
    phone?: string
    address?: string
    about?: string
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
    refreshToken: string
    user: User
}
