"use client"

import React from "react"
import { Product } from "@/types"
import { Dialog, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Star, Tag, Utensils, Sun, Moon, Sparkles, CheckCircle, XCircle } from "lucide-react"

interface ProductDetailsDialogProps {
  product: Product | null
  isOpen: boolean
  onClose: () => void
  onEdit?: (product: Product) => void
}

export const ProductDetailsDialog: React.FC<ProductDetailsDialogProps> = ({
  product,
  isOpen,
  onClose,
  onEdit,
}) => {
  if (!product) return null

  const catName =
    typeof product.category === "string"
      ? product.category
      : (product.category as any)?.name || "General"

  const rawShift = product.dailyShift ? String(product.dailyShift).toLowerCase() : "ambos"
  const isAlmuerzo = rawShift === "almuerzo" || rawShift === "lunch"
  const isCena = rawShift === "cena" || rawShift === "dinner"
  const isAmbos = rawShift === "ambos" || rawShift === "both" || (!isAlmuerzo && !isCena)

  const isEntrada = product.dishType === "ENTRADA"
  const isFondo = product.dishType === "FONDO"

  return (
    <Dialog isOpen={isOpen} onClose={onClose} className="max-w-md">
      <DialogHeader
        title="Detalles del Plato del Día"
        description="Información detallada sobre este plato del menú."
        onClose={onClose}
      />

      <div className="p-6 space-y-5">
        {/* Header with Star Badge */}
        <div className="flex items-start justify-between gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <Star className="w-5 h-5 fill-amber-500 text-amber-500 shrink-0" />
              <h3 className="font-extrabold text-base text-zinc-900 dark:text-zinc-100">
                {product.name}
              </h3>
            </div>
            <div className="flex items-center gap-2 pl-6">
              <Badge variant="secondary" className="text-xs font-bold">
                {catName}
              </Badge>
              <Badge variant="outline" className="text-xs font-bold border-amber-500/40 text-amber-800 dark:text-amber-300">
                {isEntrada ? "Entrada" : isFondo ? "Plato de Fondo" : "Plato del Día"}
              </Badge>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 space-y-1">
            <span className="text-zinc-400 font-bold uppercase text-[10px] block">Disponibilidad</span>
            <div className="flex items-center gap-1.5 font-extrabold text-zinc-700 dark:text-zinc-200">
              {product.isSoldOut ? (
                <span className="text-rose-600 flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> Agotado
                </span>
              ) : (
                <span className="text-emerald-600 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" /> Disponible
                </span>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 space-y-1">
            <span className="text-zinc-400 font-bold uppercase text-[10px] block">Turno Asignado</span>
            <div className="flex items-center gap-1 font-bold text-zinc-800 dark:text-zinc-200">
              {isCena ? (
                <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-black">
                  <Moon className="w-3.5 h-3.5 text-indigo-500" /> Cena
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-black">
                  <Sun className="w-3.5 h-3.5 text-amber-500" /> Almuerzo
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="cursor-pointer"
          >
            Cerrar
          </Button>
          {onEdit && (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onClose()
                onEdit(product)
              }}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold cursor-pointer"
            >
              Editar Plato
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  )
}
