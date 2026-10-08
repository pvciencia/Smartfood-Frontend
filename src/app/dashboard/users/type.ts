export type UserRole = "ADMIN" | "USER"

export interface UserItem {
  id: number
  email: string
  firstName?: string | null
  lastName?: string | null
  role: UserRole
  createdAt: string
  updatedAt: string
}

export interface CreateUserPayload {
  email: string
  password: string
  firstName: string
  lastName: string
  role: UserRole
}

export interface UpdateUserPayload {
  email?: string
  password?: string
  firstName?: string
  lastName?: string
  role?: UserRole
}
