"use client"

import React, { useState } from "react"
import { Plus, PackagePlus } from "lucide-react"
import { toast } from "sonner"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { useAuth } from "@/app/auth/useAuth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CustomSelect } from "@/components/ui/custom-select"

interface ProductFormProps {
  onSuccess?: () => void
  onCancel?: () => void
  isModal?: boolean
  showHeader?: boolean
}

export const ProductForm: React.FC<ProductFormProps> = ({
  onSuccess,
  onCancel,
  isModal = false,
  showHeader = true,
}) => {
  const { token } = useAuth()
  const { categories, categoryEntities, fetchCatalog, addProduct, addProductAsync } = useCatalog()

  const [name, setName] = useState("")
  const [selectedCatName, setSelectedCatName] = useState(categories[0] || "")
  const [price, setPrice] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error("Ingresa el nombre del producto.")
      return
    }
    const numPrice = parseFloat(price)
    if (isNaN(numPrice) || numPrice < 0) {
      toast.error("Ingresa un precio válido mayor o igual a 0.")
      return
    }

    const categoryToUse = selectedCatName || categories[0]
    const targetCatStr = typeof categoryToUse === "string" ? categoryToUse : (categoryToUse as any)?.name || ""
    if (!targetCatStr) {
      toast.error("Debes crear al menos una categoría de producto primero.")
      return
    }

    setIsSubmitting(true)

    if (token) {
      const catEntity = categoryEntities.find(
        (c) => c.name.toLowerCase() === targetCatStr.toLowerCase()
      )
      const categoryId = catEntity ? catEntity.id : (categoryEntities[0]?.id || 1)

      const ok = await addProductAsync(token, name.trim(), numPrice, categoryId)
      setIsSubmitting(false)
      if (ok) {
        toast.success(`Producto "${name.trim()}" registrado en el sistema`)
        setName("")
        setPrice("")
        await fetchCatalog(token)
        onSuccess?.()
      } else {
        toast.error("No se pudo registrar el producto en el servidor.")
      }
      return
    } else {
      addProduct(name.trim(), numPrice, targetCatStr)
      toast.success(`Producto "${name.trim()}" agregado localmente`)
      setName("")
      setPrice("")
      setIsSubmitting(false)
      onSuccess?.()
    }
  }

  const containerClasses = isModal
    ? "p-7 space-y-6"
    : "bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl p-6 space-y-5 shadow-xs"

  return (
    <div className={containerClasses}>
      {showHeader && (
        <div className="border-b border-[#E5DFD3] dark:border-zinc-800 pb-3">
          <h2 className="text-base font-extrabold text-[#1A1A1A] dark:text-zinc-100 flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-[#F39200]" />
            Registrar Nuevo Producto
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5 font-medium">
            Añade platos, bebidas o adicionales a la carta
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Product Name */}
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
            Nombre del Producto
          </Label>
          <Input
            type="text"
            placeholder="Ej. Ceviche Mixto, Lomo Saltado, Chicha Morada"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 rounded-xl border-[#E5DFD3]"
            autoFocus={isModal}
          />
        </div>

        {/* Category Select & Price */}
        <div className={isModal ? "grid grid-cols-1 sm:grid-cols-2 gap-4" : "space-y-4"}>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Categoría
            </Label>
            <CustomSelect
              options={categories.map((cat) => {
                const catName = typeof cat === "string" ? cat : (cat as any)?.name || ""
                return { value: catName, label: catName }
              })}
              value={typeof selectedCatName === "string" ? selectedCatName : (selectedCatName as any)?.name || ""}
              onChange={(val) => setSelectedCatName(val)}
              placeholder="Selecciona una categoría..."
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Precio de Venta (S/)
            </Label>
            <Input
              type="number"
              step="0.50"
              min="0"
              placeholder="0.00"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 rounded-xl border-[#E5DFD3]"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-3 border-t border-[#E5DFD3] dark:border-zinc-800">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1 py-3 text-xs font-bold rounded-xl cursor-pointer"
            >
              Cancelar
            </Button>
          )}
          <Button
            type="submit"
            disabled={isSubmitting}
            className={`${
              onCancel ? "flex-1" : "w-full"
            } bg-[#F39200] hover:bg-[#D97706] text-white font-extrabold text-xs py-3 rounded-xl gap-2 shadow-md shadow-[#F39200]/20 cursor-pointer disabled:opacity-50`}
          >
            <Plus className="w-4 h-4" />
            <span>{isSubmitting ? "Guardando..." : "Agregar Producto"}</span>
          </Button>
        </div>
      </form>
    </div>
  )
}
