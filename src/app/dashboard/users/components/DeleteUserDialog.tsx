"use client"

import React, { useState } from "react"
import { AlertTriangle, Loader2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { UserItem } from "../type"

interface DeleteUserDialogProps {
  isOpen: boolean
  user: UserItem | null
  onClose: () => void
  onConfirm: (id: number) => Promise<void>
}

export function DeleteUserDialog({
  isOpen,
  user,
  onClose,
  onConfirm,
}: DeleteUserDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  if (!isOpen || !user) return null

  const handleConfirm = async () => {
    setIsDeleting(true)
    setErrorMessage(null)

    try {
      await onConfirm(user.id)
      onClose()
    } catch (err: any) {
      setErrorMessage(err.message || "Error al eliminar el usuario")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden p-6 space-y-5">
        <div className="flex items-start justify-between">
          <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/60 border border-red-200 dark:border-red-800/40 text-red-600 dark:text-red-400 flex items-center justify-center font-bold shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <h3 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight">
            Eliminar Usuario
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            ¿Estás seguro de que deseas eliminar a{" "}
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              {user.firstName} {user.lastName} ({user.email})
            </span>
            ? Esta acción no se puede deshacer.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-300 text-xs font-medium">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold px-5"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                <span>Eliminando...</span>
              </>
            ) : (
              <span>Eliminar</span>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
