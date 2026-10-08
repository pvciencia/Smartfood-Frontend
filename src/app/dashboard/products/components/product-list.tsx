"use client"

import React, { useState, useEffect } from "react"
import { Search, Star, Trash2, Tag, UtensilsCrossed, Edit3, AlertTriangle, Loader2, Boxes, Diamond } from "lucide-react"
import { toast } from "sonner"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { useAuth } from "@/app/auth/useAuth"
import { Product } from "@/types"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { DataTablePagination } from "@/components/ui/data-table-pagination"
import { EditProductDialog } from "@/app/dashboard/menu/components/edit-product-dialog"

interface ProductListProps {
  onManageCategories?: () => void
}

export const ProductList: React.FC<ProductListProps> = ({ onManageCategories }) => {
  const { token } = useAuth()
  const {
    categories,
    categoryEntities,
    products,
    setProducts,
    fetchCatalog,
    deleteProduct,
    setDailyShift,
    updateProductAsync,
    toggleDailySpecialAsync,
    deleteProductAsync,
  } = useCatalog()

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [productToDelete, setProductToDelete] = useState<Product | null>(null)
  const [combosWithProduct, setCombosWithProduct] = useState<Product[]>([])
  const [isDeletingProduct, setIsDeletingProduct] = useState(false)

  const handleDeleteProductClick = (prod: Product) => {
    setProductToDelete(prod)
    if (!prod.isCombo) {
      const parentCombos = products.filter(
        (p) =>
          p.isCombo &&
          p.items &&
          p.items.some((item) => String(item.productId) === String(prod.id))
      )
      setCombosWithProduct(parentCombos)
    } else {
      setCombosWithProduct([])
    }
  }

  const closeDeleteProductModal = () => {
    setProductToDelete(null)
    setCombosWithProduct([])
    setIsDeletingProduct(false)
  }

  const handleConfirmDeleteProduct = async () => {
    if (!productToDelete) return
    setIsDeletingProduct(true)
    const prod = productToDelete

    try {
      if (token) {
        const ok = await deleteProductAsync(token, prod.id)
        if (ok) {
          toast.success(
            prod.isCombo
              ? `Combo "${prod.name}" eliminado exitosamente`
              : `Producto "${prod.name}" eliminado exitosamente`
          )
          await fetchCatalog(token)
          closeDeleteProductModal()
          return
        } else {
          toast.error("No se pudo eliminar el producto del servidor")
        }
      } else {
        deleteProduct(prod.id)
        toast.success(`Producto "${prod.name}" eliminado`)
        closeDeleteProductModal()
      }
    } finally {
      setIsDeletingProduct(false)
    }
  }

  const handleSaveEditedProduct = async (updated: Product) => {
    if (token) {
      const catEntity = categoryEntities.find(
        (c) => c.name.toLowerCase() === (updated.category || "").toLowerCase()
      )
      const categoryId = updated.categoryId || catEntity?.id

      const comboItemsPayload = updated.isCombo && updated.items
        ? updated.items.map((i) => ({ productId: Number(i.productId), quantity: Number(i.quantity) }))
        : undefined

      let shiftEnum: string | undefined = undefined
      if (updated.dailyShift === "almuerzo") shiftEnum = "LUNCH"
      else if (updated.dailyShift === "cena") shiftEnum = "DINNER"
      else if (updated.dailyShift === "ambos") shiftEnum = "BOTH"

      const ok = await updateProductAsync(token, updated.id, {
        name: updated.name,
        price: updated.price,
        categoryId,
        stock: updated.stock,
        dishType: updated.dishType,
        dailyShift: shiftEnum,
        isCombo: updated.isCombo,
        items: comboItemsPayload,
      })
      if (ok) {
        toast.success(
          updated.isCombo
            ? `Combo "${updated.name}" y su contenido actualizados`
            : `Producto "${updated.name}" actualizado`
        )
        await fetchCatalog(token)
      } else {
        toast.error("No se pudo actualizar el producto en el servidor")
      }
    } else {
      setProducts(products.map((p) => (String(p.id) === String(updated.id) ? updated : p)))
      toast.success(`Producto "${updated.name}" actualizado`)
    }
  }

  const allCategoryTabs = ["all", ...categories]

  // Filter & Sort products (Primando productos con estrella ⭐)
  const filteredProducts = products
    .filter((p) => {
      const matchesCategory =
        selectedCategory === "all"
          ? true
          : p.category === selectedCategory

      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase())

      return matchesCategory && matchesSearch
    })
    .sort((a, b) => {
      // 1. Primero los productos con estrella activa
      if (a.isDailySpecial && !b.isDailySpecial) return -1
      if (!a.isDailySpecial && b.isDailySpecial) return 1
      // 2. Secundariamente orden alfabético
      return a.name.localeCompare(b.name, "es", { sensitivity: "base" })
    })

  // Reset page to 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [selectedCategory, searchQuery])

  // Pagination Math
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize))
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = Math.min(startIndex + pageSize, filteredProducts.length)
  const paginatedProducts = filteredProducts.slice(startIndex, endIndex)

  const normalizeCatName = (name: string): string => {
    return (name || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
  }

  const isStarCategory = (catName: string, isCombo?: boolean): boolean => {
    if (isCombo) return false
    const n = normalizeCatName(catName)
    if (n.includes("combo")) return false

    const catEntity = categoryEntities.find(
      (c) => c.name.toLowerCase() === (catName || "").toLowerCase()
    )
    if (catEntity?.isDishCategory) return true

    return (
      n.includes("desayuno") ||
      n.includes("entrada") ||
      n.includes("segundo") ||
      n.includes("fondo") ||
      n.includes("plato") ||
      n.includes("dia") ||
      n.includes("menu") ||
      n.includes("menestra") ||
      n.includes("sopa") ||
      n.includes("especial")
    )
  }

  const handleToggleStar = async (prod: Product) => {
    const isEntrada =
      prod.dishType === "ENTRADA" ||
      (typeof prod.category === "string" && prod.category.toLowerCase().includes("entrada"))

    if (isEntrada) {
      const nextSpecial = !prod.isDailySpecial
      const nextExtra = false
      const toastMsg = nextSpecial
        ? `"${prod.name}" habilitada en las Entradas del Menú ⭐`
        : `"${prod.name}" deshabilitada del Menú`

      if (token) {
        const ok = await toggleDailySpecialAsync(token, prod.id, nextSpecial, undefined, nextExtra)
        if (ok) {
          toast.success(toastMsg)
          await fetchCatalog(token)
        }
      } else {
        setProducts(
          products.map((p) =>
            p.id === prod.id
              ? { ...p, isDailySpecial: nextSpecial, isDailyExtra: false }
              : p
          )
        )
        toast.success(toastMsg)
      }
      return
    }

    let nextSpecial = false
    let nextExtra = false
    let toastMsg = ""

    if (!prod.isDailySpecial && !prod.isDailyExtra) {
      nextSpecial = true
      nextExtra = false
      toastMsg = `"${prod.name}" habilitado en el Menú del Día ⭐`
    } else if (prod.isDailySpecial) {
      nextSpecial = false
      nextExtra = true
      toastMsg = `"${prod.name}" configurado como Extra (🔶 S/ 15.00)`
    } else {
      nextSpecial = false
      nextExtra = false
      toastMsg = `"${prod.name}" deshabilitado de la carta y menú`
    }

    if (token) {
      const ok = await toggleDailySpecialAsync(token, prod.id, nextSpecial, undefined, nextExtra)
      if (ok) {
        toast.success(toastMsg)
        await fetchCatalog(token)
      }
    } else {
      setProducts(
        products.map((p) =>
          p.id === prod.id
            ? { ...p, isDailySpecial: nextSpecial, isDailyExtra: nextExtra }
            : p
        )
      )
      toast.success(toastMsg)
    }
  }

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 space-y-5 shadow-xs">
      {/* Search & Categories Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {allCategoryTabs.map((cat, idx) => {
            const catStr = typeof cat === "string" ? cat : (cat as any)?.name || ""
            const isAllTab = catStr === "all"
            const isSelected = selectedCategory === catStr

            const label = isAllTab ? "Todos" : catStr
            const count = isAllTab
              ? products.length
              : products.filter((p) => p.category === catStr).length

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedCategory(catStr)}
                className={`px-8.5 py-4.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${isSelected
                  ? "bg-purple-600 text-white shadow-xs shadow-purple-600/30"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700 border border-transparent"
                  }`}
              >
                {label} <span className="opacity-70 text-[10px]">({count})</span>
              </button>
            )
          })}

          {/* Quick Manage Categories button inside category filter scroll */}
          {onManageCategories && (
            <button
              type="button"
              onClick={onManageCategories}
              className="px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/50 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ml-1"
              title="Gestionar categorías de productos"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Categorías</span>
            </button>
          )}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input
            type="text"
            placeholder="Buscar producto..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-xs bg-zinc-50 dark:bg-zinc-800/80 rounded-xl"
          />
        </div>
      </div>

      {/* Product Cards List */}
      {paginatedProducts.length === 0 ? (
        <div className="text-center py-12 text-zinc-400 text-sm font-medium">
          No se encontraron productos registrados.
        </div>
      ) : (
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {paginatedProducts.map((prod) => {
            const catNameStr =
              typeof prod.category === "string"
                ? prod.category
                : (prod.category as any)?.name || "General"
            const isComboProd = Boolean(prod.isCombo || catNameStr.toLowerCase().includes("combo"))
            const hasStarControl = !isComboProd && isStarCategory(catNameStr, prod.isCombo)

            return (
              <div
                key={prod.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 px-3 rounded-2xl transition-all"
              >
                {/* Product Info */}
                <div className="flex items-center gap-3">
                  {/* Category / Icon indicator with direct tap/click to toggle Star / Extra */}
                  {hasStarControl ? (
                    <button
                      type="button"
                      onClick={() => handleToggleStar(prod)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-2xs ${prod.isDailySpecial
                        ? "bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/60 dark:hover:bg-amber-800/80 text-amber-700 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700"
                        : prod.isDailyExtra
                          ? "bg-orange-100 hover:bg-orange-200 dark:bg-orange-950/70 dark:hover:bg-orange-900/80 text-orange-700 dark:text-orange-300 border border-orange-300/80 dark:border-orange-700"
                          : "bg-zinc-100 hover:bg-amber-50 dark:bg-zinc-800 dark:hover:bg-amber-950/40 text-zinc-400 hover:text-amber-600 border border-zinc-200/80 dark:border-zinc-700"
                        }`}
                      title={
                        prod.dishType === "ENTRADA" || catNameStr.toLowerCase().includes("entrada")
                          ? prod.isDailySpecial
                            ? "En Entradas del Menú (⭐). Clic para quitar"
                            : "Desactivado (☆). Clic para activar en Entradas del Menú (⭐)"
                          : prod.isDailySpecial
                            ? "En Menú del Día (⭐). Clic para cambiar a Extra (🔶)"
                            : prod.isDailyExtra
                              ? "En Extras (🔶 S/ 15.00). Clic para desactivar"
                              : "Desactivado (☆). Clic para activar en Menú (⭐)"
                      }
                    >
                      {prod.isDailySpecial ? (
                        <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
                      ) : prod.isDailyExtra ? (
                        <Diamond className="w-5 h-5 fill-orange-500 text-orange-500" />
                      ) : (
                        <Star className="w-5 h-5 text-zinc-400 hover:text-amber-500" />
                      )}
                    </button>
                  ) : (
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/50">
                      {isComboProd ? (
                        <Boxes className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      ) : (
                        <UtensilsCrossed className="w-5 h-5 text-zinc-400" />
                      )}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-base">
                        {prod.name}
                      </h3>
                      <span className="px-2.5 py-1 rounded-lg text-base font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
                        <Tag className="w-4 h-4 text-zinc-400" />
                        {catNameStr}
                      </span>

                      {/* Combo permanent badge */}
                      {isComboProd && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 flex items-center gap-1">
                          <Boxes className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                          Combo Carta
                        </span>
                      )}

                      {/* Star / Extra Status Badge for Star-Controlled Categories */}
                      {hasStarControl && (
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 ${prod.isDailySpecial
                            ? "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60"
                            : prod.isDailyExtra
                              ? "bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300 border border-orange-200 dark:border-orange-900/60"
                              : "bg-zinc-100 dark:bg-zinc-800/80 text-zinc-500 dark:text-zinc-400 border border-zinc-200/80 dark:border-zinc-700"
                            }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${prod.isDailySpecial
                              ? "bg-amber-500"
                              : prod.isDailyExtra
                                ? "bg-orange-500"
                                : "bg-zinc-400"
                              }`}
                          />
                          {prod.isDailySpecial
                            ? "En Menú (⭐)"
                            : prod.isDailyExtra
                              ? "Extra (🔶 S/ 15.00)"
                              : "No en Menú (☆)"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Price & Actions */}
                <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800">
                  <span className="font-black text-purple-700 dark:text-purple-400 text-base">
                    S/ {(Number(prod.price) || 0).toFixed(2)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {/* Edit Product (Available for ALL products) */}
                    <button
                      type="button"
                      onClick={() => setEditingProduct(prod)}
                      className="p-2 rounded-xl text-zinc-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/30 transition-all cursor-pointer"
                      title="Editar producto"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    {/* Delete Product */}
                    <button
                      type="button"
                      onClick={() => handleDeleteProductClick(prod)}
                      className="p-2 rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer"
                      title="Eliminar producto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* DataTable Pagination */}
      <DataTablePagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        totalItems={filteredProducts.length}
        onPageChange={(page) => setCurrentPage(page)}
        onPageSizeChange={(size) => setPageSize(size)}
        pageSizeOptions={[10, 20, 30]}
      />

      {/* Edit Product Modal for Permanent Products */}
      <EditProductDialog
        product={editingProduct}
        isOpen={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        onSave={handleSaveEditedProduct}
      />

      {/* Modal Confirmación de Eliminación de Producto */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          {combosWithProduct.length > 0 ? (
            /* Caso 1: El producto forma parte de uno o más combos */
            <div className="bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-900/50 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
              <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
                <Boxes className="w-6 h-6" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base">
                  Producto incluido en Combo
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  El producto <strong className="text-zinc-900 dark:text-zinc-100">&quot;{productToDelete.name}&quot;</strong> está incluido en{" "}
                  {combosWithProduct.length === 1 ? "el combo" : "los siguientes combos"}:
                </p>
                <div className="flex flex-wrap gap-1.5 justify-center py-1 max-h-32 overflow-y-auto">
                  {combosWithProduct.map((c) => (
                    <span
                      key={c.id}
                      className="px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                    >
                      🎁 {c.name}
                    </span>
                  ))}
                </div>
                <p className="text-[11px] text-zinc-500 font-medium">
                  Si decides eliminarlo, se quitará automáticamente de los combos donde participa.
                </p>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isDeletingProduct}
                  onClick={closeDeleteProductModal}
                  className="flex-1 py-2 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  disabled={isDeletingProduct}
                  onClick={handleConfirmDeleteProduct}
                  className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md shadow-rose-600/20 flex items-center justify-center gap-1.5"
                >
                  {isDeletingProduct ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Eliminando...</span>
                    </>
                  ) : (
                    <span>Eliminar de todas formas</span>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            /* Caso 2: Producto individual normal o Combo */
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
              <div className="w-12 h-12 bg-rose-50 dark:bg-rose-950/50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base">
                  ¿Eliminar {productToDelete.isCombo ? "el combo" : "el producto"} &quot;{productToDelete.name}&quot;?
                </h3>
                <p className="text-xs text-zinc-500">
                  Esta acción eliminará {productToDelete.isCombo ? "el combo" : "el producto"} del catálogo.
                </p>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isDeletingProduct}
                  onClick={closeDeleteProductModal}
                  className="flex-1 py-2 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  disabled={isDeletingProduct}
                  onClick={handleConfirmDeleteProduct}
                  className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md shadow-rose-600/20 flex items-center justify-center gap-1.5"
                >
                  {isDeletingProduct ? (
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
          )}
        </div>
      )}
    </div>
  )
}
