import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import { UserPayload, AuthResponse } from "./type"
import { refreshTokenApi } from "./api"

interface AuthState {
  accessToken: string | null
  token: string | null
  refreshToken: string | null
  user: UserPayload | null
  isAuthenticated: boolean
  hasHydrated: boolean
  setAuth: (data: AuthResponse) => void
  refreshSession: () => Promise<boolean>
  logout: () => void
  setHasHydrated: (state: boolean) => void
}

let isRefreshing = false

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      token: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      hasHydrated: false,

      setAuth: (data: AuthResponse) => {
        if (typeof window !== "undefined") {
          document.cookie = `auth-token=${data.accessToken}; path=/; max-age=2592000; SameSite=Lax`
        }
        set({
          accessToken: data.accessToken,
          token: data.accessToken,
          refreshToken: data.refreshToken,
          user: data.user,
          isAuthenticated: true,
        })
      },

      refreshSession: async () => {
        const { refreshToken } = get()
        if (!refreshToken || isRefreshing) return false

        isRefreshing = true
        try {
          const newAuth = await refreshTokenApi(refreshToken)
          if (newAuth && newAuth.accessToken) {
            get().setAuth(newAuth)
            return true
          }
          return false
        } catch (error) {
          console.warn("[Auto-Refresh Session Error]:", error)
          return false
        } finally {
          isRefreshing = false
        }
      },

      logout: () => {
        if (typeof window !== "undefined") {
          document.cookie = "auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
        }
        set({
          accessToken: null,
          token: null,
          refreshToken: null,
          user: null,
          isAuthenticated: false,
        })
      },

      setHasHydrated: (state: boolean) => set({ hasHydrated: state }),
    }),
    {
      name: "foodcore-auth-storage",
      storage: createJSONStorage(() => (typeof window !== "undefined" ? localStorage : (undefined as any))),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
      },
    }
  )
)
