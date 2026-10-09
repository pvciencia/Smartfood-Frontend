"use client"

import React, { useState } from "react"
import { Plus, Trash2, Tag, AlertTriangle, Loader2, Edit2, Check, X, ArrowRightLeft } from "lucide-react"
import { toast } from "sonner"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { useAuth } from "@/app/auth/useAuth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface CategoryManagerProps {
  onClose?: () => void
  isModal?: boolean
  showHeader?: boolean
}

type DeleteStep = "NONE" | "HAS_PRODUCTS" | "CONFIRM_FORCE" | "CONFIRM_EMPTY"

export const CategoryManager: React.FC<CategoryManagerProps> = ({
  onClose,
  isModal = false,
  showHeader = true,
}) => {
  const { token } = useAuth()
  const {
    categories,
    categoryEntities,
    products,
    fetchCatalog,
    addCategory,
    deleteCategory,
    addCategoryAsync,
    updateCategoryAsync,
    deleteCategoryAsync,
    toggleBodegaCategoryAsync,
  } = useCatalog()

  const [newCategoryName, setNewCategoryName] = useState("")
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState("")
  const [isUpdating, setIsUpdating] = useState(false)

  // Delete modal states
  const [deleteTarget, setDeleteTarget] = useState<{ name: string; id?: number; count: number } | null>(null)
  const [deleteStep, setDeleteStep] = useState<DeleteStep>("NONE")
  const [reassignTargetId, setReassignTargetId] = useState<number | "">("")
  const [isDeleting, setIsDeleting] = useState(false)

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCategoryName.trim()) return

    if (token) {
      const ok = await addCategoryAsync(token, newCategoryName.trim())
      if (ok) {
        toast.success(`Categoría "${newCategoryName.trim()}" creada exitosamente`)
        setNewCategoryName("")
        await fetchCatalog(token)
      } else {
        toast.error("No se pudo crear la categoría en el servidor.")
      }
      return
    }

    const success = addCategory(newCategoryName.trim())
    if (success) {
      toast.success(`Categoría "${newCategoryName.trim()}" agregada localmente`)
      setNewCategoryName("")
    } else {
      toast.error("La categoría ya existe o no es válida.")
    }
  }

  const startEditing = (catName: string) => {
    const catEntity = categoryEntities.find((c) => c.name === catName)
    if (catEntity) {
      setEditingId(catEntity.id)
      setEditingName(catEntity.name)
    }
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditingName("")
  }

  const handleSaveRename = async (id: number) => {
    const trimmed = editingName.trim()
    if (!trimmed) {
      toast.error("El nombre de la categoría no puede estar vacío.")
      return
    }

    setIsUpdating(true)
    try {
      if (token) {
        const res = await updateCategoryAsync(token, id, trimmed)
        if (res.success) {
          toast.success(`Categoría renombrada a "${trimmed}"`)
          setEditingId(null)
          setEditingName("")
          await fetchCatalog(token)
          return
        } else {
          toast.error(res.error || "No se pudo renombrar la categoría.")
        }
      }
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDeleteRequest = (cat: string) => {
    const catEntity = categoryEntities.find((c) => c.name === cat)
    const count = products.filter((p) => p.category === cat).length
    setDeleteTarget({ name: cat, id: catEntity?.id, count })

    // Seleccionar por defecto la primera otra categoría para reasignación si existe
    const otherCats = categoryEntities.filter((c) => c.name !== cat)
    if (otherCats.length > 0) {
      setReassignTargetId(otherCats[0].id)
    } else {
      setReassignTargetId("")
    }

    if (count > 0) {
      setDeleteStep("HAS_PRODUCTS")
    } else {
      setDeleteStep("CONFIRM_EMPTY")
    }
  }

  const closeDeleteModal = () => {
    setDeleteTarget(null)
    setDeleteStep("NONE")
    setReassignTargetId("")
    setIsDeleting(false)
  }

  // Eliminar reasignando productos
  const handleReassignAndDelete = async () => {
    if (!deleteTarget || !deleteTarget.id || !reassignTargetId) return
    setIsDeleting(true)
    const { name, id } = deleteTarget
    const targetCat = categoryEntities.find((c) => c.id === Number(reassignTargetId))

    try {
      if (token) {
        const res = await deleteCategoryAsync(token, id, false, Number(reassignTargetId))
        if (res.success) {
          toast.success(
            `Categoría "${name}" eliminada. Sus productos fueron movidos a "${targetCat?.name || "otra categoría"}".`
          )
          await fetchCatalog(token)
          closeDeleteModal()
        } else {
          toast.error(res.error || "No se pudo reasignar y eliminar la categoría.")
        }
      }
    } finally {
      setIsDeleting(false)
    }
  }

  // Eliminar forzado (o directo si está vacía)
  const executeDelete = async (force: boolean) => {
    if (!deleteTarget) return
    setIsDeleting(true)
    const { name, id } = deleteTarget

    try {
      if (token && id) {
        const res = await deleteCategoryAsync(token, id, force)
        if (res.success) {
          toast.success(
            force
              ? `Categoría "${name}" y sus productos eliminados exitosamente.`
              : `Categoría "${name}" eliminada exitosamente.`
          )
          await fetchCatalog(token)
          closeDeleteModal()
          return
        } else {
          toast.error(res.error || "No se pudo eliminar la categoría del servidor.")
        }
      } else {
        const success = deleteCategory(name)
        if (success) {
          toast.success(`Categoría "${name}" eliminada exitosamente.`)
          closeDeleteModal()
          return
        } else {
          toast.error("No se pudo eliminar la categoría.")
        }
      }
    } finally {
      setIsDeleting(false)
    }
  }

  const otherCategories = categoryEntities.filter(
    (c) => c.id !== deleteTarget?.id && c.name !== deleteTarget?.name
  )

  const containerClasses = isModal
    ? "p-6 space-y-4"
    : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 space-y-4 shadow-xs"

  return (
    <div className={containerClasses}>
      {showHeader && (
        <div className="border-b border-[#E5DFD3] dark:border-zinc-800 pb-3 space-y-3">
          <div>
            <h2 className="text-base font-extrabold text-[#1A1A1A] dark:text-zinc-100 flex items-center gap-2">
              <Tag className="w-5 h-5 text-[#F39200]" />
              Gestión de Categorías
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5 font-medium">
              Crea, renombra o elimina categorías disponibles en la carta
            </p>
          </div>

          {/* Add Category Form */}
          <form onSubmit={handleAddCategory} className="flex items-center gap-2">
            <Input
              type="text"
              placeholder="Nueva categoría..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="text-xs py-2 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl flex-1 border-[#E5DFD3]"
            />
            <Button
              type="submit"
              size="sm"
              className="gap-1 bg-[#F39200] hover:bg-[#D97706] text-white font-bold text-xs shrink-0 rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Crear
            </Button>
          </form>
        </div>
      )}

      {!showHeader && (
        <form onSubmit={handleAddCategory} className="flex items-center gap-2 pb-2">
          <Input
            type="text"
            placeholder="Nombre de la nueva categoría..."
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            className="text-xs py-2 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl flex-1 border-[#E5DFD3]"
            autoFocus={isModal}
          />
          <Button
            type="submit"
            size="sm"
            className="gap-1 bg-[#F39200] hover:bg-[#D97706] text-white font-bold text-xs shrink-0 rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Crear
          </Button>
        </form>
      )}

      {/* Categories List */}
      <div className={`flex flex-col gap-2.5 ${isModal ? "max-h-[380px]" : "max-h-[300px]"} overflow-y-auto pr-1.5 scrollbar-thin`}>
        {categories.map((cat) => {
          const catEntity = categoryEntities.find((c) => c.name === cat)
          const itemCount = products.filter((p) => p.category === cat).length
          const isCurrentEditing = catEntity && editingId === catEntity.id

          return (
            <div
              key={cat}
              className="p-3 rounded-2xl border border-[#E5DFD3] dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 flex items-center justify-between gap-3 text-xs transition-all hover:border-[#F39200]/40"
            >
              {isCurrentEditing ? (
                <div className="flex items-center gap-2 flex-1 mr-2">
                  <Input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveRename(catEntity.id)
                      if (e.key === "Escape") cancelEditing()
                    }}
                    className="text-xs py-1 h-8 bg-white dark:bg-zinc-900 rounded-lg flex-1 border-[#E5DFD3]"
                    autoFocus
                    disabled={isUpdating}
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveRename(catEntity.id)}
                    disabled={isUpdating}
                    className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors cursor-pointer"
                    title="Guardar nombre"
                  >
                    {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={isUpdating}
                    className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-700/50 rounded-lg transition-colors cursor-pointer"
                    title="Cancelar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-extrabold truncate text-[#1A1A1A] dark:text-zinc-100">{cat}</span>
                </div>
              )}

              {!isCurrentEditing && (
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#ECE8DE] dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-700 font-bold text-zinc-600 shrink-0">
                    {itemCount} {itemCount === 1 ? "producto" : "productos"}
                  </span>

                  {/* Edit/Rename Button */}
                  {catEntity && (
                    <button
                      type="button"
                      onClick={() => startEditing(cat)}
                      className="p-1.5 text-zinc-400 hover:text-[#F39200] hover:bg-[#F39200]/10 rounded-lg transition-colors cursor-pointer"
                      title={`Renombrar categoría ${cat}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => handleDeleteRequest(cat)}
                    className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                    title={`Eliminar categoría ${cat}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* MODAL: Opciones cuando la categoría contiene productos */}
      {deleteStep === "HAS_PRODUCTS" && deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center shrink-0 shadow-xs">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-[#1A1A1A] dark:text-zinc-100 text-base">
                  Eliminar &quot;{deleteTarget.name}&quot;
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                  Esta categoría tiene <strong className="text-[#1A1A1A] dark:text-zinc-100">{deleteTarget.count} productos</strong> asociados. ¿Qué deseas hacer con ellos?
                </p>
              </div>
            </div>

            {/* OPCIÓN 1: Reasignar a otra categoría */}
            {otherCategories.length > 0 && (
              <div className="p-4 rounded-2xl bg-[#F8F5EE] dark:bg-zinc-800/50 border border-[#E5DFD3] dark:border-zinc-700 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#874800] dark:text-[#F39200]">
                  <ArrowRightLeft className="w-4 h-4 text-[#F39200]" />
                  Opción 1: Mover productos a otra categoría
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={reassignTargetId}
                    onChange={(e) => setReassignTargetId(Number(e.target.value))}
                    className="flex-1 bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-700 text-xs rounded-xl px-3 py-2 text-zinc-900 dark:text-zinc-100 font-medium focus:outline-none focus:ring-2 focus:ring-[#F39200]"
                  >
                    {otherCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    disabled={isDeleting || !reassignTargetId}
                    onClick={handleReassignAndDelete}
                    className="bg-[#F39200] hover:bg-[#D97706] text-white text-xs font-bold rounded-xl px-3 py-2 cursor-pointer shadow-xs shrink-0 flex items-center gap-1.5"
                  >
                    {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Mover y Borrar"}
                  </Button>
                </div>
              </div>
            )}

            {/* OPCIÓN 2: Borrado total forzado */}
            <div className="p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-950 dark:text-rose-300">
                <Trash2 className="w-4 h-4 text-rose-600" />
                Opción 2: Eliminar categoría y todos sus productos
              </div>
              <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80 leading-relaxed">
                Se eliminarán los {deleteTarget.count} productos de la carta y del catálogo.
              </p>
              <div className="pt-1">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isDeleting}
                  onClick={() => setDeleteStep("CONFIRM_FORCE")}
                  className="w-full text-xs font-bold text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/60 hover:bg-rose-100/50 dark:hover:bg-rose-950/40 rounded-xl cursor-pointer"
                >
                  Eliminar categoría y productos
                </Button>
              </div>
            </div>

            {/* Botón Cancelar */}
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={isDeleting}
                onClick={closeDeleteModal}
                className="w-full py-2 text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PASO 2: Confirmación destructiva de categoría y todos sus productos */}
      {deleteStep === "CONFIRM_FORCE" && deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-900/50 rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base">
                ¿Confirmar eliminación definitiva?
              </h3>
              <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold leading-relaxed">
                Se eliminará la categoría &quot;{deleteTarget.name}&quot; junto con sus {deleteTarget.count} productos.
              </p>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={isDeleting}
                onClick={() => setDeleteStep("HAS_PRODUCTS")}
                className="flex-1 py-2 text-xs font-bold rounded-xl cursor-pointer"
              >
                Volver
              </Button>
              <Button
                type="button"
                disabled={isDeleting}
                onClick={() => executeDelete(true)}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md shadow-rose-600/20 flex items-center justify-center gap-1.5"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Eliminando...</span>
                  </>
                ) : (
                  <span>Sí, Eliminar Todo</span>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DIRECTO: Confirmación normal para categorías sin productos asociados */}
      {deleteStep === "CONFIRM_EMPTY" && deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 bg-rose-50 dark:bg-rose-950/50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base">
                ¿Eliminar categoría &quot;{deleteTarget.name}&quot;?
              </h3>
              <p className="text-xs text-zinc-500">
                Esta acción eliminará la categoría del catálogo.
              </p>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={isDeleting}
                onClick={closeDeleteModal}
                className="flex-1 py-2 text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={isDeleting}
                onClick={() => executeDelete(false)}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md shadow-rose-600/20 flex items-center justify-center gap-1.5"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Eliminando...</span>
                  </>
                ) : (
                  <span>Sí, Eliminar</span>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
