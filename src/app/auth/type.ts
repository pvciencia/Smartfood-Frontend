export interface UserPayload {
  id: number
  email: string
  firstName?: string | null
  lastName?: string | null
  role: string
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  user: UserPayload
}

export interface LoginCredentials {
  email: string
  password: string
}
