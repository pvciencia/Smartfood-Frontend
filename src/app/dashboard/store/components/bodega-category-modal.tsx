"use client"

import React, { useState } from "react"
import { Plus, X, Tag, Trash2, FolderPlus, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { useAuth } from "@/app/auth/useAuth"

interface BodegaCategoryModalProps {
  isOpen: boolean
  onClose: () => void
}

export const BodegaCategoryModal: React.FC<BodegaCategoryModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { token } = useAuth()
  const {
    categoryEntities,
    addCategoryAsync,
    deleteCategoryAsync,
    toggleBodegaCategoryAsync,
    fetchCatalog,
  } = useCatalog()

  const [newCatName, setNewCatName] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  const bodegaCategories = categoryEntities.filter((c) => c.isBodega)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCatName.trim()) {
      toast.error("Ingresa el nombre de la categoría.")
      return
    }

    if (!token) return

    setIsSubmitting(true)
    const ok = await addCategoryAsync(token, newCatName.trim(), true)
    if (ok) {
      toast.success(`Categoría de Bodega "${newCatName.trim()}" creada`)
      setNewCatName("")
      await fetchCatalog(token)
    } else {
      toast.error("No se pudo crear la categoría.")
    }
    setIsSubmitting(false)
  }

  const handleDelete = async (id: number, name: string) => {
    if (!token) return
    const ok = await deleteCategoryAsync(token, id)
    if (ok) {
      toast.success(`Categoría "${name}" eliminada`)
      await fetchCatalog(token)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <FolderPlus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-zinc-900 dark:text-zinc-100">
                Categorías de Bodega
              </h2>
              <p className="text-[11px] text-zinc-500 font-medium">
                Organiza las secciones de productos de mostrador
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

        {/* Create Form */}
        <form onSubmit={handleCreate} className="flex gap-2">
          <Input
            type="text"
            placeholder="Ej. Bebidas, Golosinas, Snacks..."
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2 rounded-xl flex-1"
          />
          <Button
            type="submit"
            disabled={isSubmitting || !newCatName.trim()}
            className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shrink-0 shadow-md shadow-emerald-600/20"
          >
            <Plus className="w-4 h-4 mr-1" />
            {isSubmitting ? "..." : "Crear"}
          </Button>
        </form>

        {/* Existing Categories List */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">
            Categorías registradas ({bodegaCategories.length})
          </span>

          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
            {bodegaCategories.length === 0 ? (
              <p className="text-xs text-zinc-400 text-center py-6">
                No hay categorías de bodega creadas aún.
              </p>
            ) : (
              bodegaCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-100 dark:border-zinc-800"
                >
                  <div className="flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                      {cat.name}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id, cat.name)}
                    className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                    title="Eliminar categoría"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            type="button"
            onClick={onClose}
            className="bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-xl text-xs font-bold"
          >
            Listo
          </Button>
        </div>
      </div>
    </div>
  )
}
