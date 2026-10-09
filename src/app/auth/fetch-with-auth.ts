import { useAuth } from "./useAuth"
import { refreshTokenApi } from "./api"
import { AuthResponse } from "./type"

let refreshPromise: Promise<AuthResponse> | null = null

/**
 * Robust HTTP client with automatic token refreshing and mutex to prevent race conditions
 */
export async function fetchWithAuth(
  url: string,
  token: string,
  options: RequestInit = {},
  isRetry = false
): Promise<any> {
  const currentToken = isRetry ? (useAuth.getState().token || token) : token

  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${currentToken}`,
        ...(options.headers || {}),
      },
    })

    // Handle 401 Unauthorized (Access token expired)
    if (res.status === 401 && !isRetry) {
      const state = useAuth.getState()
      const refreshToken = state.refreshToken

      if (refreshToken) {
        try {
          // Singleton promise mutex for concurrent 401 requests
          if (!refreshPromise) {
            refreshPromise = refreshTokenApi(refreshToken).finally(() => {
              refreshPromise = null
            })
          }

          const newAuthData = await refreshPromise
          state.setAuth(newAuthData)

          // Retry request with new token
          return await fetchWithAuth(url, newAuthData.accessToken, options, true)
        } catch (refreshErr) {
          console.warn("[Auth Refresh Token Failed]:", refreshErr)
          // If refresh token fails, log out
          if (typeof window !== "undefined") {
            state.logout()
            window.location.href = "/auth/login"
          }
          throw new Error("Tu sesión ha expirado. Por favor inicia sesión nuevamente.")
        }
      }

      // No refresh token available
      if (typeof window !== "undefined") {
        state.logout()
        window.location.href = "/auth/login"
      }
      throw new Error("Sesión no autenticada.")
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      const errorMessage = Array.isArray(err.message)
        ? err.message.join(", ")
        : err.message || `Error ${res.status}: ${res.statusText}`
      throw new Error(errorMessage)
    }

    if (res.status === 204) {
      return null
    }

    return await res.json()
  } catch (error: any) {
    if (error?.name === "TypeError" && error?.message?.toLowerCase().includes("failed to fetch")) {
      const friendlyErr = new Error("No se pudo conectar con el servidor backend (puerto 4000). Asegúrate de que el backend esté iniciado.")
      console.error("[fetchWithAuth Error]:", friendlyErr.message, { url })
      throw friendlyErr
    }
    throw error
  }
}
