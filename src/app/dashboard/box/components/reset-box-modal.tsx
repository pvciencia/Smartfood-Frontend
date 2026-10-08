"use client"

import React from "react"
import {
  RotateCcw,
  Archive,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  Table as TableIcon,
} from "lucide-react"
import { Dialog, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface ResetBoxModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
  isResetting: boolean
  currentTotal: number
  currentOrdersCount: number
}

export const ResetBoxModal: React.FC<ResetBoxModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isResetting,
  currentTotal,
  currentOrdersCount,
}) => {
  return (
    <Dialog isOpen={isOpen} onClose={isResetting ? () => {} : onClose} className="max-w-md">
      <DialogHeader
        title="Vaciar Caja y Reiniciar a Cero"
        description="Reinicio de caja actual y archivo de historial"
        onClose={isResetting ? undefined : onClose}
      />

      <div className="p-6 space-y-4">
        {/* Warning Banner */}
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-300 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold">
              ¿Estás seguro de que deseas vaciar la caja y dejar todos los balances en 0?
            </p>
            <p className="text-amber-800/80 dark:text-amber-300/80">
              Esta acción pondrá en 0 el dinero recaudado y limpiará el historial de ventas tanto en la caja como en todas las mesas.
            </p>
          </div>
        </div>

        {/* Current State Info */}
        <div className="p-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-800/60 flex items-center justify-between text-xs font-semibold">
          <span className="text-zinc-600 dark:text-zinc-400">Total a archivar en caja:</span>
          <span className="text-sm font-black text-purple-700 dark:text-purple-300">
            S/ {currentTotal.toFixed(2)} ({currentOrdersCount} {currentOrdersCount === 1 ? "venta" : "ventas"})
          </span>
        </div>

        {/* Feature Explanations */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
            <Archive className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-zinc-900 dark:text-zinc-200">Respaldo Oculto Guardado:</strong>{" "}
              Toda la información se preserva oculta en la base de datos para futuros cambios, reportes y auditorías.
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
            <TableIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-zinc-900 dark:text-zinc-200">Historial de Mesas en 0:</strong>{" "}
              Se limpian las ventas concluidas de todas las mesas para iniciar el nuevo turno limpiamente.
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
            <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-zinc-900 dark:text-zinc-200">Vaciado Diario a Medianoche:</strong>{" "}
              La caja se vacía y archiva automáticamente todas las noches a las 12:00 AM (00:00).
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isResetting}
            className="rounded-xl text-xs font-bold cursor-pointer"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={isResetting}
            className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black gap-2 cursor-pointer shadow-md shadow-rose-600/20"
          >
            {isResetting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Vaciando Caja...</span>
              </>
            ) : (
              <>
                <RotateCcw className="w-4 h-4" />
                <span>Sí, Vaciar Caja y Reiniciar</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
