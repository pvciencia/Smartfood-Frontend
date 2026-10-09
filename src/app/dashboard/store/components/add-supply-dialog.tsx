"use client"

import React, { useState } from "react"
import { Dialog, DialogHeader } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { useStore } from "@/app/dashboard/store/useStore"

interface AddSupplyDialogProps {
  isOpen: boolean
  onClose: () => void
}

export const AddSupplyDialog: React.FC<AddSupplyDialogProps> = ({
  isOpen,
  onClose,
}) => {
  const { categories, units, addSupply } = useStore()

  const [name, setName] = useState("")
  const [unit, setUnit] = useState(units[0] || "kg")
  const [category, setCategory] = useState(categories[0] || "Abarrotes")
  const [stock, setStock] = useState("0")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    const numStock = parseFloat(stock) || 0
    addSupply(name.trim(), unit, category, numStock)
    setName("")
    setStock("0")
    onClose()
  }

  return (
    <Dialog isOpen={isOpen} onClose={onClose} className="max-w-md">
      <DialogHeader
        title="Registrar Nuevo Insumo"
        description="Añade un producto al inventario y control de bodega."
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Nombre del Insumo / Producto
          </Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Arroz Extra, Aceite Vegetal"
            required
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Categoría
            </Label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-xs text-zinc-900 dark:text-zinc-100 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Unidad de Medida
            </Label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-xs text-zinc-900 dark:text-zinc-100 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {units.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Stock Inicial
          </Label>
          <Input
            type="number"
            min="0"
            step="any"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            required
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
          >
            Agregar a Bodega
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
