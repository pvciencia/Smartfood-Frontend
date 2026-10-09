"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, Sparkles, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { loginApi } from "@/app/auth/api"
import { useAuth } from "@/app/auth/useAuth"

export function LoginForm() {
  const router = useRouter()
  const setAuth = useAuth((state) => state.setAuth)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Load remembered email only if user previously saved it
  useEffect(() => {
    try {
      const savedEmail =
        localStorage.getItem("smartfood_saved_email") ||
        localStorage.getItem("foodcore_saved_email")
      if (savedEmail) {
        setEmail(savedEmail)
        setRememberMe(true)
      }
    } catch {
      // Ignore localStorage errors
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await loginApi({ email: email.trim(), password })
      
      // Save or remove remembered email
      try {
        if (rememberMe && email.trim()) {
          localStorage.setItem("smartfood_saved_email", email.trim())
        } else {
          localStorage.removeItem("smartfood_saved_email")
          localStorage.removeItem("foodcore_saved_email")
        }
      } catch {}

      setAuth(response)
      router.push("/dashboard/tables")
    } catch (err: any) {
      setErrorMessage(err.message || "Error al autenticar. Por favor verifica tus credenciales.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md mx-auto space-y-8">
      {/* Mobile Brand Header (Visible only on mobile/tablet screens) */}
      <div className="flex lg:hidden flex-col items-center text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#874800] to-[#F39200] text-white flex items-center justify-center font-black text-xl shadow-lg shadow-[#F39200]/30">
          SF
        </div>
        <span className="text-2xl font-extrabold text-[#1A1A1A] dark:text-[#F8F5EE] tracking-tight">
          SmartFood
        </span>
      </div>

      {/* Main Login Card */}
      <div className="bg-white dark:bg-[#1A1A1A] border border-[#E5DFD3] dark:border-[#262626] shadow-xl shadow-black/5 rounded-3xl p-7 sm:p-9 transition-all">
        {/* Form Title & Subtitle */}
        <div className="space-y-2 text-center sm:text-left mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F39200]/15 dark:bg-[#F39200]/20 border border-[#F39200]/30 text-[#874800] dark:text-[#FDBA74] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-[#F39200]" />
            <span>Acceso al Sistema</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A] dark:text-white tracking-tight">
            Bienvenido de nuevo
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Ingresa tu correo y contraseña para continuar
          </p>
        </div>

        {/* Error Alert Message */}
        {errorMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200/80 dark:border-red-800/50 flex items-start gap-3 text-red-700 dark:text-red-300 text-xs font-medium animate-in fade-in slide-in-from-top-2 duration-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email Field */}
          <div className="space-y-2">
            <label
              htmlFor="email"
              className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
            >
              Correo Electrónico
            </label>
            <div className="relative flex items-center">
              <Mail className="absolute left-3.5 w-5 h-5 text-zinc-400 dark:text-zinc-500 pointer-events-none transition-colors" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ejemplo@smartfood.com"
                className="w-full pl-11 pr-4 py-3 bg-[#FAF8F3] dark:bg-zinc-800/60 border border-[#E5DFD3] dark:border-zinc-700 rounded-xl text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:border-[#F39200] dark:focus:border-[#F39200] focus:ring-4 focus:ring-[#F39200]/20 transition-all"
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300"
              >
                Contraseña
              </label>
              <a
                href="#forgot"
                onClick={(e) => {
                  e.preventDefault()
                  alert("Por favor contacta al administrador de la sucursal para restablecer tu contraseña.")
                }}
                className="text-xs font-semibold text-[#874800] hover:text-[#F39200] dark:text-[#FDBA74] dark:hover:text-amber-200 transition-colors hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </a>
            </div>

            <div className="relative flex items-center">
              <Lock className="absolute left-3.5 w-5 h-5 text-zinc-400 dark:text-zinc-500 pointer-events-none transition-colors" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-11 py-3 bg-[#FAF8F3] dark:bg-zinc-800/60 border border-[#E5DFD3] dark:border-zinc-700 rounded-xl text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:border-[#F39200] dark:focus:border-[#F39200] focus:ring-4 focus:ring-[#F39200]/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 focus:outline-hidden transition-colors cursor-pointer"
                title={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          {/* Remember Me Checkbox */}
          <div className="flex items-center gap-2.5 pt-1">
            <input
              id="remember"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded-sm border-[#E5DFD3] dark:border-zinc-700 text-[#F39200] focus:ring-[#F39200]/30 accent-[#F39200] cursor-pointer"
            />
            <label
              htmlFor="remember"
              className="text-xs font-medium text-zinc-600 dark:text-zinc-400 cursor-pointer select-none"
            >
              Recordar mi correo en este dispositivo
            </label>
          </div>

          {/* Submit Button ("Entrar") */}
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 mt-2 bg-gradient-to-r from-[#874800] via-[#D97706] to-[#F39200] hover:from-[#703A00] hover:to-[#D97706] text-white font-bold rounded-xl shadow-lg shadow-[#F39200]/30 hover:shadow-[#F39200]/40 transition-all duration-200 active:scale-[0.98] group flex items-center justify-center gap-2 text-base cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-white" />
                <span>Iniciando sesión...</span>
              </>
            ) : (
              <>
                <span>Entrar al Sistema</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </Button>
        </form>
      </div>

      {/* Footer Info */}
      <div className="text-center text-xs text-zinc-400 dark:text-zinc-500">
        ¿Dudas con tu acceso? Contacta a Soporte Técnico de SmartFood
      </div>
    </div>
  )
}
