"use client"

import React, { useState, useEffect } from "react"
import {
  Search,
  Plus,
  Minus,
  Check,
  Tag,
  Package,
  UtensilsCrossed,
  Sun,
  Moon,
  Sparkles,
  Diamond,
} from "lucide-react"
import { Product, OrderLine } from "@/types/table"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { SelectMenuDialog } from "./select-menu-dialog"
import { getMenuSettingsApi } from "@/app/dashboard/menu/api"
import { useAuth } from "@/app/auth/useAuth"

interface ProductCatalogProps {
  products?: Product[]
  draftLines: OrderLine[]
  onAddProduct: (product: Product, qty?: number) => void
  onAddMenu?: (payload: {
    entry: Product
    fondo: Product
    qty: number
    notes?: string
    price: number
  }) => void
  onUpdateDraftQty: (lineId: string, delta: number) => void
}

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  draftLines,
  onAddProduct,
  onAddMenu,
  onUpdateDraftQty,
  products: overrideProducts,
}) => {
  const { token } = useAuth()
  const { products: storeProducts, categoryEntities, categories } = useCatalog()
  const catalogProducts = overrideProducts || storeProducts

  const [searchQuery, setSearchQuery] = useState("")
  const [bodegaSearchQuery, setBodegaSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedBodegaSubCat, setSelectedBodegaSubCat] = useState<string>("all")
  const [dailyMenuPrice, setDailyMenuPrice] = useState<number>(15.0)
  const [isMenuDialogOpen, setIsMenuDialogOpen] = useState<boolean>(false)

  const MENU_CAT = "Menú"
  const EXTRAS_CAT = "Extras"
  const BODEGA_CAT = "Bodega"

  // Fetch daily menu price
  useEffect(() => {
    if (token) {
      getMenuSettingsApi(token)
        .then((data) => {
          if (data && typeof data.dailyMenuPrice === "number") {
            setDailyMenuPrice(data.dailyMenuPrice)
          }
        })
        .catch((err) => console.error("Error cargando configuración del menú:", err))
    }
  }, [token])

  // Calculate Peru Time (UTC-5 / America/Lima)
  const getPeruHour = () => {
    try {
      const peruDateStr = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Lima",
        hour: "numeric",
        hour12: false,
      }).format(new Date())
      return parseInt(peruDateStr, 10)
    } catch {
      return (new Date().getUTCHours() - 5 + 24) % 24
    }
  }

  const peruHour = getPeruHour()
  const isLunchTime = peruHour < 17 // 00:00 - 16:59 -> Almuerzo, >= 17:00 -> Cena

  const visibleCategoryButtons = categories
  const bodegaCategoryEntities = categoryEntities.filter((c) => c.isBodega)
  const bodegaCategories: string[] = bodegaCategoryEntities.map((c) => c.name)

  // Helper search filters
  const matchesSearch = (p: Product) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      p.name.toLowerCase().includes(q) ||
      (typeof p.category === "string" ? p.category : (p.category as any)?.name || "")
        .toLowerCase()
        .includes(q)
    )
  }

  const matchesBodegaSearch = (p: Product) => {
    if (!bodegaSearchQuery.trim()) return true
    const q = bodegaSearchQuery.toLowerCase()
    return (
      p.name.toLowerCase().includes(q) ||
      (typeof p.category === "string" ? p.category : (p.category as any)?.name || "")
        .toLowerCase()
        .includes(q)
    )
  }

  const normalizeCatName = (name: string): string => {
    return (name || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
  }

  const isDesayunoCategory = (name: string) => normalizeCatName(name).includes("desayuno")
  const isEntradaCategory = (name: string) => normalizeCatName(name).includes("entrada")
  const isPlatoDelDiaCategory = (name: string) => {
    const n = normalizeCatName(name)
    return (
      (n.includes("plato") && (n.includes("dia") || n.includes("fondo"))) ||
      n === "menu" ||
      n === "platos del dia" ||
      n === "plato del dia"
    )
  }
  const isStarControlledCategory = (name: string) =>
    isDesayunoCategory(name) || isEntradaCategory(name) || isPlatoDelDiaCategory(name)

  const isProductAvailableForOrder = (p: Product) => {
    if (p.isHidden || p.isSoldOut) return false
    if (p.isCombo) return true
    if (p.isDailyExtra) return true
    const catName = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    if (normalizeCatName(catName).includes("combo")) return true
    if (isStarControlledCategory(catName)) {
      return p.isDailySpecial === true
    }
    return true
  }

  // Count available Entries & Fondos for daily menu
  const dailySpecialProducts = catalogProducts.filter((p) => {
    const isSpecial = !!p.isDailySpecial && !p.isDailyExtra
    if (!isSpecial) return false

    const pShift = (p.dailyShift || "ambos").toLowerCase()
    const isAlmuerzo = pShift === "almuerzo" || pShift === "lunch"
    const isCena = pShift === "cena" || pShift === "dinner"
    const isAmbos = pShift === "ambos" || pShift === "both" || (!isAlmuerzo && !isCena)

    return isLunchTime ? (isAlmuerzo || isAmbos) : (isCena || isAmbos)
  })

  const availableEntriesCount = dailySpecialProducts.filter((p) => {
    const catName = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    return isEntradaCategory(catName) || p.dishType === "ENTRADA"
  }).length

  const availableFondosCount = dailySpecialProducts.filter((p) => {
    const catName = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    return isPlatoDelDiaCategory(catName) || p.dishType === "FONDO" || (!p.dishType && p.isDailySpecial)
  }).length

  // Extras list
  const extraProducts = catalogProducts.filter((p) => {
    if (!p.isDailyExtra || p.isHidden || p.isSoldOut) return false
    return matchesSearch(p)
  })

  // Bodega Products list
  const bodegaProducts = catalogProducts.filter((p) => {
    const catEntity = categoryEntities.find((c) => c.name === p.category)
    const isBodega = !!catEntity?.isBodega
    if (!isBodega) return false
    return matchesBodegaSearch(p)
  })

  // Restaurant Active Category Sections (muestra todas las categorías de carta y menú activas)
  const categorySectionsToRender = visibleCategoryButtons.filter((catName) => {
    if (selectedCategory !== "all" && selectedCategory !== catName) {
      return false
    }
    const catProducts = catalogProducts.filter((p) => {
      const pCat = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
      return isProductAvailableForOrder(p) && !p.isDailyExtra && pCat === catName && matchesSearch(p)
    })
    return catProducts.length > 0
  })

  // Bodega Active Category Sections
  const bodegaSectionsToRender = bodegaCategories.filter((catName) => {
    if (selectedBodegaSubCat !== "all" && selectedBodegaSubCat !== catName) {
      return false
    }
    const catProducts = bodegaProducts.filter((p) => p.category === catName)
    return catProducts.length > 0
  })

  const getDraftLine = (productId: string | number) => {
    return draftLines.find((l) => !l.isMenu && String(l.productId) === String(productId))
  }

  // Render Product Card for Regular products & Extras
  const renderProductCard = (prod: Product, isBodegaCard = false) => {
    const draftLine = getDraftLine(prod.id)
    const inDraftQty = draftLine?.qty || 0
    const isExtra = !!prod.isDailyExtra
    const displayPrice = isExtra ? 15.0 : (Number(prod.price) || 0)
    const prodToAdd: Product = isExtra ? { ...prod, price: 15.0, isDailyExtra: true } : prod

    return (
      <div
        key={prod.id}
        onClick={() => onAddProduct(prodToAdd, 1)}
        className={`group relative bg-white dark:bg-zinc-900 border rounded-2xl p-4 flex flex-col justify-between hover:shadow-md cursor-pointer transition-all duration-200 ${
          isBodegaCard
            ? "border-emerald-200/90 dark:border-emerald-900/60 shadow-xs hover:border-emerald-400"
            : isExtra
            ? "border-orange-300/90 dark:border-orange-800/80 bg-orange-50/20 dark:bg-orange-950/10 shadow-xs hover:border-orange-400"
            : inDraftQty > 0
            ? "border-purple-400/80 dark:border-purple-600/80 bg-purple-50/20 dark:bg-purple-950/10 shadow-xs"
            : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
        }`}
      >
        <div>
          {/* Header Badges */}
          <div className="flex items-center justify-between mb-2 flex-wrap gap-1">
            <div className="flex items-center gap-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                <Tag className="w-3 h-3 text-zinc-400" />
                {typeof prod.category === "string" ? prod.category : (prod.category as any)?.name || "General"}
              </span>

              {isExtra && (
                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-orange-100 dark:bg-orange-950/80 text-orange-800 dark:text-orange-300 px-2 py-0.5 rounded-md border border-orange-300/60 dark:border-orange-800">
                  <Diamond className="w-3 h-3 fill-orange-500 text-orange-500" />
                  Extra
                </span>
              )}

              {isBodegaCard && (
                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-md border border-emerald-300/60 dark:border-emerald-800">
                  <Package className="w-3 h-3" />
                  Stock: {prod.stock ?? 0}
                </span>
              )}
            </div>

            {inDraftQty > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] font-black text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-950/60 px-2 py-0.5 rounded-md border border-purple-200 dark:border-purple-900">
                <Check className="w-3 h-3" />
                {inDraftQty}x
              </span>
            )}
          </div>

          {/* Product Name */}
          <h3 className={`font-extrabold text-sm transition-colors leading-tight ${isExtra ? "text-orange-950 dark:text-orange-100 group-hover:text-orange-600" : "text-zinc-900 dark:text-zinc-100 group-hover:text-purple-600 dark:group-hover:text-purple-400"}`}>
            {prod.name}
          </h3>
        </div>

        {/* Price & Action Button */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
          <span className={`text-base font-black ${isExtra ? "text-orange-600 dark:text-orange-400" : "text-purple-700 dark:text-purple-400"}`}>
            S/ {displayPrice.toFixed(2)}
          </span>

          {inDraftQty > 0 ? (
            <div
              className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => draftLine && onUpdateDraftQty(draftLine.id, -1)}
                className="w-7 h-7 rounded-lg bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 flex items-center justify-center font-black shadow-2xs hover:bg-zinc-50 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <span className="w-5 text-center text-xs font-black text-zinc-900 dark:text-zinc-100">
                {inDraftQty}
              </span>

              <button
                type="button"
                onClick={() => onAddProduct(prodToAdd, 1)}
                className={`w-7 h-7 rounded-lg text-white flex items-center justify-center font-black shadow-2xs hover:scale-105 transition-all cursor-pointer ${isExtra ? "bg-orange-600 dark:bg-orange-500" : "bg-purple-600 dark:bg-purple-500"}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onAddProduct(prodToAdd, 1)
              }}
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shadow-2xs cursor-pointer ${
                isExtra
                  ? "bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 group-hover:bg-orange-600 group-hover:text-white dark:group-hover:bg-orange-500"
                  : "bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 group-hover:bg-purple-600 group-hover:text-white dark:group-hover:bg-purple-500"
              }`}
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    )
  }
  const handleSelectMenuFromDialog = (payload: {
    entry: Product
    fondo: Product
    qty: number
    notes?: string
    price: number
  }) => {
    if (onAddMenu) {
      onAddMenu(payload)
    }
  }

  return (
    <div className="space-y-6">
      {/* Selection Modal for Daily Menu */}
      <SelectMenuDialog
        isOpen={isMenuDialogOpen}
        onClose={() => setIsMenuDialogOpen(false)}
        menuPrice={dailyMenuPrice}
        products={catalogProducts}
        onAddMenu={handleSelectMenuFromDialog}
      />

      {/* Category Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {/* Todos Pill */}
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`px-4.5 py-2.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
            selectedCategory === "all"
              ? "bg-purple-600 text-white shadow-xs shadow-purple-600/30"
              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-transparent"
          }`}
        >
          Todos
        </button>

        {/* Featured "Extras" Pill (if extra products exist) */}
        {extraProducts.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedCategory(EXTRAS_CAT)}
            className={`px-4.5 py-2.5 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 cursor-pointer ${
              selectedCategory === EXTRAS_CAT
                ? "bg-orange-600 text-white shadow-md shadow-orange-600/20"
                : "bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 border border-orange-300 dark:border-orange-900/60 hover:bg-orange-100"
            }`}
          >
            <Diamond className="w-3.5 h-3.5 fill-orange-500" />
            <span>Extras</span>
            <span
              className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                selectedCategory === EXTRAS_CAT
                  ? "bg-white/20 text-white"
                  : "bg-orange-200/80 dark:bg-orange-900 text-orange-900 dark:text-orange-200"
              }`}
            >
              {extraProducts.length}
            </span>
          </button>
        )}

        {/* Featured "Bodega" Pill (if bodega products exist) */}
        {bodegaProducts.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedCategory(BODEGA_CAT)}
            className={`px-4.5 py-2.5 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 cursor-pointer ${
              selectedCategory === BODEGA_CAT
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-900/60 hover:bg-emerald-100"
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Bodega</span>
            <span
              className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                selectedCategory === BODEGA_CAT
                  ? "bg-white/20 text-white"
                  : "bg-emerald-200/80 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-200"
              }`}
            >
              {bodegaProducts.length}
            </span>
          </button>
        )}

        {/* Dynamic Restaurant Category Buttons */}
        {visibleCategoryButtons.map((cat) => {
          const count = catalogProducts.filter((p) => {
            const pCat = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
            return isProductAvailableForOrder(p) && !p.isDailyExtra && pCat === cat
          }).length
          const isSelected = selectedCategory === cat

          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4.5 py-2.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                isSelected
                  ? "bg-purple-600 text-white shadow-xs shadow-purple-600/30"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-transparent"
              }`}
            >
              {cat} <span className="opacity-70 text-[10px]">({count})</span>
            </button>
          )
        })}
      </div>

      {/* VIEW A: RESTAURANT CATALOG (when selectedCategory !== BODEGA_CAT) */}
      {selectedCategory !== BODEGA_CAT && (
        <div className="space-y-6">
          {/* Clean Full-Width Restaurant Search Bar */}
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <Input
              type="text"
              placeholder="Buscar por nombre de producto o categoría..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2.5 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs text-sm w-full"
            />
          </div>

          {/* RESTAURANT CATEGORIZED SECTIONS */}
          <div className="space-y-8">
            {/* EXTRAS SECTION (If selectedCategory is 'all' or 'Extras') */}
            {(selectedCategory === "all" || selectedCategory === EXTRAS_CAT) && extraProducts.length > 0 && (
              <div className="space-y-3 p-4 rounded-3xl bg-orange-50/40 dark:bg-orange-950/20 border border-orange-200/80 dark:border-orange-900/40 shadow-2xs">
                {/* Category Section Header */}
                <div className="flex items-center justify-between border-b border-orange-200/80 dark:border-orange-900/60 pb-2">
                  <h4 className="text-xs font-black uppercase tracking-widest text-orange-900 dark:text-orange-300 flex items-center gap-1.5">
                    <Diamond className="w-3.5 h-3.5 fill-orange-500 text-orange-500" />
                    Extras (No incluye entrada) - S/ 15.00
                  </h4>
                  <span className="text-[10px] font-black text-orange-800 dark:text-orange-200 bg-orange-100 dark:bg-orange-900/60 px-2 py-0.5 rounded-full border border-orange-300 dark:border-orange-800">
                    {extraProducts.length}
                  </span>
                </div>

                {/* Category Products Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                  {extraProducts.map((prod) => renderProductCard(prod, false))}
                </div>
              </div>
            )}

            {categorySectionsToRender.map((catName) => {
              const catProducts = catalogProducts.filter((p) => {
                const pCat = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
                return isProductAvailableForOrder(p) && !p.isDailyExtra && pCat === catName && matchesSearch(p)
              })

              return (
                <div key={catName} className="space-y-3">
                  {/* Category Section Header */}
                  <div className="flex items-center gap-2 border-b border-zinc-200/80 dark:border-zinc-800 pb-2">
                    <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-zinc-400" />
                      {catName}
                    </h4>
                    <span className="text-[10px] font-black text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">
                      {catProducts.length}
                    </span>
                  </div>

                  {/* Category Products Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                    {catProducts.map((prod) => renderProductCard(prod, false))}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Empty State */}
          {categorySectionsToRender.length === 0 && (selectedCategory !== EXTRAS_CAT || extraProducts.length === 0) && selectedCategory !== MENU_CAT && (
            <div className="text-center py-16 bg-white dark:bg-zinc-900 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl">
              <p className="text-zinc-500 dark:text-zinc-400 text-sm font-medium">
                No se encontraron productos coincidentes en la carta.
              </p>
            </div>
          )}
        </div>
      )}

      {/* VIEW B: DEDICATED BODEGA VIEW (when selectedCategory === BODEGA_CAT) */}
      {selectedCategory === BODEGA_CAT && (
        <div className="space-y-6">
          {/* Bodega Search & Filters Header */}
          <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border-2 border-emerald-200/80 dark:border-emerald-900/60 rounded-3xl p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-emerald-200/60 dark:border-emerald-900/40 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-600 text-white rounded-2xl shadow-xs">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-emerald-900 dark:text-emerald-300">
                    CATÁLOGO DE BODEGA
                  </h3>
                  <p className="text-xs text-emerald-700/80 dark:text-emerald-400 font-medium">
                    Golosinas, cigarrillos, bebidas envasadas e insumos comerciales
                  </p>
                </div>
              </div>

              {/* Bodega Search Bar */}
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
                <Input
                  type="text"
                  placeholder="Buscar en Bodega..."
                  value={bodegaSearchQuery}
                  onChange={(e) => setBodegaSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-white dark:bg-zinc-900 border-emerald-300 dark:border-emerald-800 rounded-xl text-xs font-semibold"
                />
              </div>
            </div>

            {/* Bodega Sub-Category Filter Pills */}
            {bodegaCategories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setSelectedBodegaSubCat("all")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedBodegaSubCat === "all"
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "bg-white dark:bg-zinc-900 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100/50"
                  }`}
                >
                  Todas las subcategorías
                </button>

                {bodegaCategories.map((subCat) => {
                  const count = bodegaProducts.filter((p) => p.category === subCat).length
                  const isSel = selectedBodegaSubCat === subCat

                  return (
                    <button
                      key={subCat}
                      type="button"
                      onClick={() => setSelectedBodegaSubCat(subCat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isSel
                          ? "bg-emerald-700 text-white shadow-xs"
                          : "bg-white dark:bg-zinc-900 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100/50"
                      }`}
                    >
                      {subCat} ({count})
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Bodega Categorized Sections */}
          {bodegaSectionsToRender.length > 0 ? (
            <div className="space-y-8">
              {bodegaSectionsToRender.map((catName) => {
                const catProducts = bodegaProducts.filter((p) => p.category === catName)

                return (
                  <div key={catName} className="space-y-3">
                    <div className="flex items-center gap-2 border-b border-emerald-200/80 dark:border-emerald-900/60 pb-2">
                      <h4 className="text-xs font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        {catName}
                      </h4>
                      <span className="text-[10px] font-black text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full">
                        {catProducts.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                      {catProducts.map((prod) => renderProductCard(prod, true))}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-16 bg-white dark:bg-zinc-900 border border-dashed border-emerald-200 dark:border-emerald-800 rounded-3xl">
              <p className="text-zinc-500 dark:text-zinc-400 text-sm font-medium">
                No se encontraron productos en el catálogo de bodega.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
