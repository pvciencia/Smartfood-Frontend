"use client"

import React, { useState, useEffect } from "react"
import { Dialog, DialogHeader } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { ProductCategory } from "@/app/dashboard/products/type"
import { Sun, Moon, Plus, Soup, Utensils, Star, Tag } from "lucide-react"

interface AddDailySpecialDialogProps {
  isOpen: boolean
  onClose: () => void
  initialDishType?: "ENTRADA" | "FONDO"
  categories: ProductCategory[]
  onAdd: (payload: {
    name: string
    price: number
    categoryId: number
    dailyShift: "almuerzo" | "cena" | "ambos"
    dishType: "ENTRADA" | "FONDO"
  }) => Promise<void>
}

export const AddDailySpecialDialog: React.FC<AddDailySpecialDialogProps> = ({
  isOpen,
  onClose,
  initialDishType = "FONDO",
  categories,
  onAdd,
}) => {
  const [dishType, setDishType] = useState<"ENTRADA" | "FONDO">(initialDishType)
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Automatic shift calculation based on Peru time (< 17:00 -> Almuerzo, >= 17:00 -> Cena)
  const peruHour = (new Date().getUTCHours() - 5 + 24) % 24
  const isLunch = peruHour < 17
  const autoShift: "almuerzo" | "cena" = isLunch ? "almuerzo" : "cena"

  useEffect(() => {
    if (isOpen) {
      setName("")
      setPrice("")
      setDishType(initialDishType || "FONDO")
    }
  }, [isOpen, initialDishType])

  const normalizeCat = (s: string) =>
    (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()

  // Buscar categoría automática correspondiente
  const resolvedCategory = React.useMemo(() => {
    const nonBodega = categories.filter((c) => !c.isBodega)
    if (dishType === "ENTRADA") {
      const found = nonBodega.find((c) => normalizeCat(c.name).includes("entrada"))
      return found || nonBodega[0] || { id: 1, name: "Entradas" }
    } else {
      const found = nonBodega.find(
        (c) =>
          !normalizeCat(c.name).includes("entrada") &&
          (normalizeCat(c.name).includes("plato") ||
            normalizeCat(c.name).includes("fondo") ||
            normalizeCat(c.name).includes("menu") ||
            c.isDishCategory)
      )
      return found || nonBodega[0] || { id: 1, name: "Platos del Día" }
    }
  }, [categories, dishType])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const numPrice = parseFloat(price)

    if (!name.trim() || isNaN(numPrice) || numPrice < 0) {
      return
    }

    setIsSubmitting(true)
    try {
      await onAdd({
        name: name.trim(),
        price: numPrice,
        categoryId: resolvedCategory.id,
        dailyShift: autoShift,
        dishType,
      })
      setName("")
      setPrice("")
      onClose()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog isOpen={isOpen} onClose={onClose} className="max-w-md">
      <DialogHeader
        title="Agregar Producto a la Carta"
        description="Selecciona el tipo de producto, indica su nombre y precio individual. Aparecerá activo con estrella (⭐) por defecto."
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {/* Step 1: Dish Type Selector (Entrada vs Plato del Día) */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
            ¿Qué tipo de producto es?
          </Label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDishType("ENTRADA")}
              className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                dishType === "ENTRADA"
                  ? "bg-amber-500 text-white border-amber-600 shadow-md shadow-amber-500/20 font-black"
                  : "bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 font-bold"
              }`}
            >
              <Soup className="w-5 h-5" />
              <span className="text-xs">Entrada</span>
            </button>

            <button
              type="button"
              onClick={() => setDishType("FONDO")}
              className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                dishType === "FONDO"
                  ? "bg-amber-500 text-white border-amber-600 shadow-md shadow-amber-500/20 font-black"
                  : "bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 font-bold"
              }`}
            >
              <Utensils className="w-4 h-4" />
              <span className="text-xs">Plato del Día</span>
            </button>
          </div>
        </div>

        {/* Auto Category & Star Notice */}
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-2xl space-y-1 text-xs">
          <div className="flex items-center justify-between text-amber-900 dark:text-amber-300 font-bold">
            <span className="flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-amber-600" />
              Categoría automática:
            </span>
            <span className="px-2 py-0.5 bg-amber-200/70 dark:bg-amber-900/80 rounded-md text-[11px] font-black text-amber-950 dark:text-amber-200">
              {resolvedCategory.name}
            </span>
          </div>
          <p className="text-[11px] text-amber-800/80 dark:text-amber-400 flex items-center gap-1 pt-0.5">
            <Star className="w-3 h-3 fill-amber-500 text-amber-500 shrink-0" />
            Se agregará con estrella activa (⭐) para la carta y el menú de hoy.
          </p>
        </div>

        {/* Product Name */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
            Nombre del Producto
          </Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              dishType === "ENTRADA"
                ? "Ej. Sopa Wantán, Ensalada de Palta, Tequeños"
                : "Ej. Ají de Gallina, Arroz con Pollo, Lentejas"
            }
            required
            autoFocus
          />
        </div>

        {/* Product Individual Price */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
            Precio Individual (S/)
          </Label>
          <Input
            type="number"
            step="0.50"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder={dishType === "ENTRADA" ? "Ej. 5.00" : "Ej. 13.00"}
            required
          />
          <p className="text-[10px] text-zinc-400">
            Precio que se cobrará si el cliente pide este plato solo (sin menú).
          </p>
        </div>

        {/* Modal Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting || !name.trim() || !price || parseFloat(price) < 0}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold gap-1.5 cursor-pointer rounded-xl px-4"
          >
            <Plus className="w-4 h-4" />
            {isSubmitting ? "Guardando..." : "Guardar Producto"}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}



