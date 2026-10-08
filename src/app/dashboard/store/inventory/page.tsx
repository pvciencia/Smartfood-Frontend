"use client"

import React, { useState, useEffect, useMemo } from "react"
import {
  Package,
  Plus,
  Minus,
  Trash2,
  FolderPlus,
  Tag,
  Search,
  AlertCircle,
  Boxes,
  Edit3,
  X,
  Store,
  UtensilsCrossed,
} from "lucide-react"
import { toast } from "sonner"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { useAuth } from "@/app/auth/useAuth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DataTablePagination } from "@/components/ui/data-table-pagination"
import { BodegaProductModal } from "../components/bodega-product-modal"
import { BodegaCategoryModal } from "../components/bodega-category-modal"
import { EditBodegaProductModal } from "../components/edit-bodega-product-modal"
import { Product } from "@/types"

export default function StoreInventoryPage() {
  const { token } = useAuth()
  const {
    products,
    categoryEntities,
    fetchCatalog,
    updateStockAsync,
    deleteProductAsync,
  } = useCatalog()

  useEffect(() => {
    if (token) {
      fetchCatalog(token)
    }
  }, [token, fetchCatalog])

  // Modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  // Floating Action Button Speed Dial state
  const [isFabOpen, setIsFabOpen] = useState(false)

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [stockInputs, setStockInputs] = useState<Record<string | number, string>>({})

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Filter only Bodega products and categories
  const bodegaCategoryEntities = categoryEntities.filter((c) => c.isBodega)
  const bodegaCategories = bodegaCategoryEntities.map((c) => c.name)

  const bodegaProducts = useMemo(() => {
    return products.filter((p) => {
      const catEntity = categoryEntities.find((c) => c.name === p.category)
      return !!catEntity?.isBodega
    })
  }, [products, categoryEntities])

  // Filtered by search and category
  const filteredProducts = useMemo(() => {
    return bodegaProducts.filter((prod) => {
      const matchesCategory =
        selectedCategory === "all" || prod.category === selectedCategory
      const matchesSearch =
        prod.name.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
        prod.category.toLowerCase().includes(searchTerm.toLowerCase().trim())
      return matchesCategory && matchesSearch
    })
  }, [bodegaProducts, selectedCategory, searchTerm])

  const totalPages = Math.ceil(filteredProducts.length / pageSize) || 1
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredProducts.slice(start, start + pageSize)
  }, [filteredProducts, currentPage, pageSize])

  // Adjust stock via increment / decrement buttons
  const handleAdjustStock = async (prodId: string | number, delta: number) => {
    const prod = bodegaProducts.find((p) => p.id === prodId)
    if (!prod) return

    const currentStock = prod.stock ?? 0
    const newStock = Math.max(0, currentStock + delta)

    setStockInputs((prev) => ({ ...prev, [prodId]: newStock.toString() }))

    if (token) {
      const ok = await updateStockAsync(token, prodId, delta)
      if (ok) {
        toast.success(`Stock de "${prod.name}" actualizado a ${newStock}`)
      }
    }
  }

  // Handle direct typed stock value
  const handleTypedStockBlur = async (prodId: string | number) => {
    const inputVal = stockInputs[prodId]
    if (inputVal === undefined) return

    const newTargetStock = parseInt(inputVal, 10)
    if (isNaN(newTargetStock) || newTargetStock < 0) {
      toast.error("El stock debe ser un número entero mayor o igual a 0.")
      return
    }

    const prod = bodegaProducts.find((p) => p.id === prodId)
    if (!prod) return

    const currentStock = prod.stock ?? 0
    const delta = newTargetStock - currentStock
    if (delta === 0) return

    if (token) {
      const ok = await updateStockAsync(token, prodId, delta)
      if (ok) {
        toast.success(`Stock de "${prod.name}" actualizado a ${newTargetStock}`)
        await fetchCatalog(token)
      }
    }
  }

  // Delete product
  const handleDeleteProduct = async (prodId: string | number, name: string) => {
    if (!token) return
    const ok = await deleteProductAsync(token, prodId)
    if (ok) {
      toast.success(`Producto "${name}" eliminado de Bodega`)
      await fetchCatalog(token)
    }
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-4xl mx-auto space-y-4 relative pb-28">
      {/* 1. Header Area */}
      <div className="flex items-center justify-between gap-3 pb-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-100">
            Catálogo de Bodega
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
            {bodegaCategories.length} categorías
          </span>
        </div>

        {/* Desktop Quick Header Buttons */}
        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
          >
            <FolderPlus className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>Categorías</span>
          </button>

          <button
            type="button"
            onClick={() => setIsProductModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-md shadow-purple-600/20 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>+ Nuevo Producto</span>
          </button>
        </div>
      </div>

      {/* 2. Main Card Container (Identical to requested image design) */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
        {/* Category Filter Pills (Top) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all")
              setCurrentPage(1)
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              selectedCategory === "all"
                ? "bg-purple-600 text-white shadow-sm shadow-purple-600/20"
                : "bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 border border-zinc-200/60 dark:border-zinc-700/60 hover:bg-zinc-200/60 dark:hover:bg-zinc-700"
            }`}
          >
            Todos ({bodegaProducts.length})
          </button>

          {bodegaCategories.map((cat) => {
            const count = bodegaProducts.filter((p) => p.category === cat).length
            const isSelected = selectedCategory === cat

            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat)
                  setCurrentPage(1)
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-purple-600 text-white shadow-sm shadow-purple-600/20"
                    : "bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 border border-zinc-200/60 dark:border-zinc-700/60 hover:bg-zinc-200/60 dark:hover:bg-zinc-700"
                }`}
              >
                {cat} ({count})
              </button>
            )
          })}
        </div>

        {/* Search Bar (Below Categories) */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input
            type="text"
            placeholder="Buscar producto..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setCurrentPage(1)
            }}
            className="pl-10 pr-4 py-2.5 bg-zinc-50/70 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-800 rounded-2xl text-xs font-medium text-zinc-900 dark:text-zinc-100 shadow-2xs placeholder:text-zinc-400 w-full"
          />
        </div>

        {/* Products List (Cards) */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 space-y-2">
            <AlertCircle className="w-8 h-8 text-zinc-400 mx-auto" />
            <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              No hay productos de bodega en esta categoría.
            </p>
            <p className="text-xs text-zinc-400">
              Usa el botón flotante (+) para registrar productos y categorías.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {paginatedProducts.map((prod) => (
              <div
                key={prod.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 px-2 rounded-2xl transition-all"
              >
                {/* Product Name & Tag */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200/60 dark:border-zinc-700/60">
                    <Package className="w-5 h-5 text-zinc-400" />
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                        {prod.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 flex items-center gap-1">
                        <Tag className="w-3 h-3 text-zinc-400" />
                        {prod.category}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Price, Stock Control & Actions */}
                <div className="flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0">
                  <span className="font-black text-purple-700 dark:text-purple-400 text-base">
                    S/ {(Number(prod.price) || 0).toFixed(2)}
                  </span>

                  {/* Stock Controls */}
                  <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-zinc-200 dark:border-zinc-700">
                    <button
                      type="button"
                      onClick={() => handleAdjustStock(prod.id, -1)}
                      className="w-6 h-6 rounded-lg bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 flex items-center justify-center font-extrabold hover:bg-rose-50 hover:text-rose-600 transition-all cursor-pointer shrink-0"
                      title="Restar 1 unidad"
                    >
                      <Minus className="w-3 h-3" />
                    </button>

                    <input
                      type="number"
                      min="0"
                      value={
                        stockInputs[prod.id] !== undefined
                          ? stockInputs[prod.id]
                          : (prod.stock ?? 0)
                      }
                      onChange={(e) =>
                        setStockInputs((prev) => ({ ...prev, [prod.id]: e.target.value }))
                      }
                      onBlur={() => handleTypedStockBlur(prod.id)}
                      onKeyDown={(e) => e.key === "Enter" && handleTypedStockBlur(prod.id)}
                      className="w-11 text-center font-black text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md py-0.5 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-text"
                      title="Stock disponible"
                    />

                    <button
                      type="button"
                      onClick={() => handleAdjustStock(prod.id, 1)}
                      className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center font-extrabold hover:bg-purple-700 transition-all cursor-pointer shrink-0"
                      title="Sumar 1 unidad"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Edit & Delete Action Buttons */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingProduct(prod)}
                      className="p-1.5 rounded-xl text-zinc-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/30 transition-all cursor-pointer"
                      title="Editar producto"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(prod.id, prod.name)}
                      className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer"
                      title="Eliminar producto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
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
      </div>

      {/* 3. Floating Action Button (FAB / Speed Dial in Bottom Right) */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2.5">
        {/* Speed Dial Options Menu (Animated when open) */}
        {isFabOpen && (
          <div className="flex flex-col items-end gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
            <button
              type="button"
              onClick={() => {
                setIsCategoryModalOpen(true)
                setIsFabOpen(false)
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 font-extrabold text-xs shadow-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all cursor-pointer active:scale-95"
            >
              <Tag className="w-4 h-4 text-purple-600" />
              <span>Categorías</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsProductModalOpen(true)
                setIsFabOpen(false)
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs shadow-xl shadow-purple-600/30 transition-all cursor-pointer active:scale-95"
            >
              <Package className="w-4 h-4" />
              <span>Nuevo Producto</span>
            </button>
          </div>
        )}

        {/* Main Floating Action Button */}
        <button
          type="button"
          onClick={() => setIsFabOpen((prev) => !prev)}
          className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-200 cursor-pointer active:scale-95 ${
            isFabOpen
              ? "bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 rotate-90"
              : "bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 hover:scale-105"
          }`}
          title={isFabOpen ? "Cerrar menú" : "Opciones rápidas"}
        >
          {isFabOpen ? (
            <X className="w-6 h-6 stroke-[2.5]" />
          ) : (
            <Plus className="w-6 h-6 stroke-[2.5]" />
          )}
        </button>
      </div>

      {/* Modals */}
      <BodegaProductModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
      />

      <BodegaCategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
      />

      <EditBodegaProductModal
        product={editingProduct}
        isOpen={!!editingProduct}
        onClose={() => setEditingProduct(null)}
      />
    </div>
  )
}
