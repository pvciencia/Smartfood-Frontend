"use client"

import React, { useState } from "react"
import { Plus, X, Package, Tag, DollarSign, Boxes } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CustomSelect } from "@/components/ui/custom-select"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { useAuth } from "@/app/auth/useAuth"

interface BodegaProductModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export const BodegaProductModal: React.FC<BodegaProductModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { token } = useAuth()
  const { categoryEntities, addProductAsync, fetchCatalog } = useCatalog()

  const bodegaCategories = categoryEntities.filter((c) => c.isBodega)

  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [stock, setStock] = useState("10")
  const [selectedCatName, setSelectedCatName] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error("Ingresa el nombre del producto.")
      return
    }

    const priceNum = parseFloat(price)
    if (isNaN(priceNum) || priceNum < 0) {
      toast.error("Ingresa un precio válido.")
      return
    }

    const stockNum = parseInt(stock, 10)
    if (isNaN(stockNum) || stockNum < 0) {
      toast.error("Ingresa un stock inicial válido.")
      return
    }

    const targetCatEntity = bodegaCategories.find(
      (c) => c.name === (selectedCatName || bodegaCategories[0]?.name)
    )
    if (!targetCatEntity) {
      toast.error("Primero debes crear al menos una categoría de bodega.")
      return
    }

    if (!token) return

    setIsSubmitting(true)
    const ok = await addProductAsync(
      token,
      name.trim(),
      priceNum,
      targetCatEntity.id,
      stockNum
    )

    if (ok) {
      toast.success(`Producto de bodega "${name.trim()}" creado`)
      setName("")
      setPrice("")
      setStock("10")
      await fetchCatalog(token)
      onSuccess?.()
      onClose()
    } else {
      toast.error("No se pudo crear el producto.")
    }
    setIsSubmitting(false)
  }

  const categoryOptions = bodegaCategories.map((c) => ({
    value: c.name,
    label: c.name,
  }))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-zinc-900 dark:text-zinc-100">
                Nuevo Producto de Bodega
              </h2>
              <p className="text-[11px] text-zinc-500 font-medium">
                Golosinas, bebidas, abarrotes y mostrador
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Nombre del Producto
            </Label>
            <Input
              type="text"
              placeholder="Ej. Inka Kola 500ml, Galleta Oreo..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 rounded-xl"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Categoría de Bodega
            </Label>
            {categoryOptions.length > 0 ? (
              <CustomSelect
                options={categoryOptions}
                value={selectedCatName || categoryOptions[0]?.value}
                onChange={(val) => setSelectedCatName(val)}
                placeholder="Selecciona una categoría..."
              />
            ) : (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl text-xs text-amber-700 dark:text-amber-300">
                No hay categorías de bodega creadas. Crea una categoría primero.
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Precio Venta (S/)
              </Label>
              <Input
                type="number"
                step="0.10"
                placeholder="0.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 rounded-xl font-bold text-emerald-700 dark:text-emerald-400"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Stock Inicial
              </Label>
              <Input
                type="number"
                min="0"
                placeholder="10"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 rounded-xl font-bold text-zinc-800 dark:text-zinc-200"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || categoryOptions.length === 0}
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              {isSubmitting ? "Guardando..." : "Guardar Producto"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
