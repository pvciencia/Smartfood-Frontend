"use client"

import React, { useState, useEffect } from "react"
import { X, Edit3, Package, DollarSign } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CustomSelect } from "@/components/ui/custom-select"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { useAuth } from "@/app/auth/useAuth"
import { Product } from "@/types"

interface EditBodegaProductModalProps {
  product: Product | null
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export const EditBodegaProductModal: React.FC<EditBodegaProductModalProps> = ({
  product,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { token } = useAuth()
  const { categoryEntities, updateProductAsync, fetchCatalog } = useCatalog()

  const bodegaCategories = categoryEntities.filter((c) => c.isBodega)

  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [stock, setStock] = useState("0")
  const [selectedCatName, setSelectedCatName] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (product) {
      setName(product.name || "")
      setPrice(product.price ? String(product.price) : "0.00")
      setStock(product.stock !== undefined ? String(product.stock) : "0")
      setSelectedCatName(product.category || "")
    }
  }, [product])

  if (!isOpen || !product) return null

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
      toast.error("Ingresa un stock válido.")
      return
    }

    const catEntity = categoryEntities.find(
      (c) => c.name.toLowerCase() === selectedCatName.toLowerCase()
    )

    if (!token) return

    setIsSubmitting(true)
    const ok = await updateProductAsync(token, product.id, {
      name: name.trim(),
      price: priceNum,
      categoryId: catEntity?.id,
      stock: stockNum,
    })

    if (ok) {
      toast.success(`Producto "${name.trim()}" actualizado`)
      await fetchCatalog(token)
      onSuccess?.()
      onClose()
    } else {
      toast.error("No se pudo actualizar el producto.")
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
              <Edit3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-zinc-900 dark:text-zinc-100">
                Editar Producto de Bodega
              </h2>
              <p className="text-[11px] text-zinc-500 font-medium">
                Actualiza datos y existencias del artículo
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
              placeholder="Ej. Inka Kola 500ml"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 rounded-xl font-bold"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Categoría de Bodega
            </Label>
            <CustomSelect
              options={categoryOptions}
              value={selectedCatName}
              onChange={(val) => setSelectedCatName(val)}
              placeholder="Selecciona una categoría..."
            />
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
                Stock
              </Label>
              <Input
                type="number"
                min="0"
                placeholder="0"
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
              disabled={isSubmitting}
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30"
            >
              {isSubmitting ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
