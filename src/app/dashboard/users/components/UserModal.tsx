"use client"

import React, { useEffect, useState } from "react"
import { Eye, EyeOff, Loader2, Lock, Mail, Shield, User, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CreateUserPayload, UpdateUserPayload, UserItem, UserRole } from "../type"

interface UserModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (payload: CreateUserPayload | UpdateUserPayload) => Promise<void>
  initialData?: UserItem | null
}

export function UserModal({
  isOpen,
  onClose,
  onSave,
  initialData,
}: UserModalProps) {
  const isEditing = !!initialData

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [role, setRole] = useState<UserRole>("USER")
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (initialData) {
      setEmail(initialData.email)
      setFirstName(initialData.firstName || "")
      setLastName(initialData.lastName || "")
      setRole(initialData.role)
      setPassword("")
    } else {
      setEmail("")
      setPassword("")
      setFirstName("")
      setLastName("")
      setRole("USER")
    }
    setErrorMessage(null)
  }, [initialData, isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      if (isEditing) {
        const payload: UpdateUserPayload = {
          email,
          firstName,
          lastName,
          role,
        }
        if (password.trim()) {
          payload.password = password
        }
        await onSave(payload)
      } else {
        const payload: CreateUserPayload = {
          email,
          password,
          firstName,
          lastName,
          role,
        }
        await onSave(payload)
      }
      onClose()
    } catch (err: any) {
      setErrorMessage(err.message || "Error al procesar la solicitud")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800/40 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight">
                {isEditing ? "Editar Usuario" : "Nuevo Usuario"}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isEditing
                  ? "Modifica los datos del usuario seleccionado"
                  : "Registra un nuevo usuario en el sistema"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-300 text-xs font-medium">
              {errorMessage}
            </div>
          )}

          {/* First & Last Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Nombre
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ej. Juan"
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-purple-600 dark:focus:border-purple-500 focus:ring-4 focus:ring-purple-600/15 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                Apellido
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ej. Pérez"
                className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-purple-600 dark:focus:border-purple-500 focus:ring-4 focus:ring-purple-600/15 transition-all"
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
              Correo Electrónico
            </label>
            <div className="relative flex items-center">
              <Mail className="absolute left-3.5 w-4 h-4 text-zinc-400 dark:text-zinc-500 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@foodcore.com"
                className="w-full pl-10 pr-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-purple-600 dark:focus:border-purple-500 focus:ring-4 focus:ring-purple-600/15 transition-all"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
              {isEditing ? "Contraseña (Opcional)" : "Contraseña"}
            </label>
            <div className="relative flex items-center">
              <Lock className="absolute left-3.5 w-4 h-4 text-zinc-400 dark:text-zinc-500 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                required={!isEditing}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isEditing ? "Dejar en blanco para conservar la actual" : "••••••••"}
                className="w-full pl-10 pr-10 py-2.5 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-purple-600 dark:focus:border-purple-500 focus:ring-4 focus:ring-purple-600/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Role Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
              Rol del Usuario
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("ADMIN")}
                className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  role === "ADMIN"
                    ? "bg-purple-50 dark:bg-purple-950/50 border-purple-600 dark:border-purple-500 text-purple-700 dark:text-purple-300 ring-2 ring-purple-600/20"
                    : "bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700/80 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300"
                }`}
              >
                <Shield className="w-5 h-5 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Administrador</div>
                  <div className="text-[10px] opacity-75">Acceso completo</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole("USER")}
                className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  role === "USER"
                    ? "bg-purple-50 dark:bg-purple-950/50 border-purple-600 dark:border-purple-500 text-purple-700 dark:text-purple-300 ring-2 ring-purple-600/20"
                    : "bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700/80 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300"
                }`}
              >
                <User className="w-5 h-5 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Empleado</div>
                  <div className="text-[10px] opacity-75">Acceso operativo</div>
                </div>
              </button>
            </div>
          </div>

          {/* Modal Footer Buttons */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-zinc-200 dark:border-zinc-800">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold px-5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  <span>Guardando...</span>
                </>
              ) : (
                <span>{isEditing ? "Actualizar Usuario" : "Crear Usuario"}</span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
