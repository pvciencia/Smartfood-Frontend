"use client"

import React, { useState, useEffect } from "react"
import {
  Star,
  Diamond,
  Edit3,
  Trash2,
  Plus,
  Soup,
  Utensils,
  Search,
  Check,
} from "lucide-react"
import { Product } from "@/types"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"

interface DailyMenuSectionProps {
  products: Product[]
  dailyMenuPrice: number
  onUpdateMenuPrice: (newPrice: number) => Promise<void>
  onSetDailyShift: (id: string | number, shift: "almuerzo" | "cena" | "ambos") => void
  onToggleDailySpecial: (product: Product) => void
  onEditProduct: (product: Product) => void
  onDeleteProduct: (id: string | number) => void
  onOpenAddModal: (dishType: "ENTRADA" | "FONDO") => void
}

export const DailyMenuSection: React.FC<DailyMenuSectionProps> = ({
  products,
  dailyMenuPrice,
  onUpdateMenuPrice,
  onSetDailyShift,
  onToggleDailySpecial,
  onEditProduct,
  onDeleteProduct,
  onOpenAddModal,
}) => {
  const [isEditingPrice, setIsEditingPrice] = useState(false)
  const [priceInput, setPriceInput] = useState(dailyMenuPrice.toString())
  const [isSavingPrice, setIsSavingPrice] = useState(false)
  const [search, setSearch] = useState("")

  useEffect(() => {
    setPriceInput(dailyMenuPrice.toString())
  }, [dailyMenuPrice])

  // Determine current Peru shift name
  const [peruHour, setPeruHour] = useState(12)
  useEffect(() => {
    const updateHour = () => {
      const h = (new Date().getUTCHours() - 5 + 24) % 24
      setPeruHour(h)
    }
    updateHour()
    const interval = setInterval(updateHour, 60000)
    return () => clearInterval(interval)
  }, [])

  const isLunchTime = peruHour < 17
  const shiftText = isLunchTime ? "Almuerzo" : "Cena"

  const normalizeCatName = (name: string): string => {
    return (name || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
  }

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
  const isComboCategory = (name: string) => normalizeCatName(name).includes("combo")
  const isDesayunoCategory = (name: string) => normalizeCatName(name).includes("desayuno")
  const isBebidaCategory = (name: string) => {
    const n = normalizeCatName(name)
    return (
      n.includes("bebida") ||
      n.includes("gaseosa") ||
      n.includes("refresco") ||
      n.includes("jugo") ||
      n.includes("cerveza") ||
      n.includes("trago")
    )
  }

  const isComboProd = (p: Product) => {
    if (p.isCombo) return true
    const cat = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    return isComboCategory(cat)
  }

  // Filtrar todos los productos candidatos (excluyendo combos, bodega y desayunos)
  const candidateProducts = products.filter((p) => {
    if (p.isBodega) return false
    if (isComboProd(p)) return false
    const cat = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    if (isDesayunoCategory(cat)) return false
    return true
  })

  // Todas las entradas registradas
  const allEntries = candidateProducts.filter((p) => {
    const cat = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    return isEntradaCategory(cat) || p.dishType === "ENTRADA"
  })

  // Todos los platos de fondo registrados
  const allMainDishes = candidateProducts.filter((p) => {
    const cat = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    if (isEntradaCategory(cat) || p.dishType === "ENTRADA") return false
    if (isBebidaCategory(cat)) return false
    return (
      isPlatoDelDiaCategory(cat) ||
      p.dishType === "FONDO" ||
      p.isDishCategory ||
      p.isDailySpecial ||
      p.isDailyExtra
    )
  })

  // Ordenar: primero especiales (2), luego extras (1), luego inactivos (0), y por nombre
  const sortDailySpecialsFirst = (a: Product, b: Product) => {
    const rankA = a.isDailySpecial ? 2 : a.isDailyExtra ? 1 : 0
    const rankB = b.isDailySpecial ? 2 : b.isDailyExtra ? 1 : 0
    if (rankA !== rankB) {
      return rankB - rankA
    }
    return a.name.localeCompare(b.name, "es", { sensitivity: "base" })
  }

  // Aplicar buscador y ordenamiento con estrellas primero
  const cleanSearch = search.trim().toLowerCase()
  const filteredEntries = allEntries
    .filter((p) => p.name.toLowerCase().includes(cleanSearch))
    .sort(sortDailySpecialsFirst)

  const filteredMainDishes = allMainDishes
    .filter((p) => p.name.toLowerCase().includes(cleanSearch))
    .sort(sortDailySpecialsFirst)

  const activeEntriesCount = allEntries.filter((p) => p.isDailySpecial).length
  const activeMainDishesCount = allMainDishes.filter((p) => p.isDailySpecial).length
  const activeExtrasCount = allMainDishes.filter((p) => p.isDailyExtra).length

  const handleSavePrice = async () => {
    const num = parseFloat(priceInput)
    if (!isNaN(num) && num >= 0) {
      setIsSavingPrice(true)
      try {
        await onUpdateMenuPrice(num)
        setIsEditingPrice(false)
      } finally {
        setIsSavingPrice(false)
      }
    }
  }

  return (
    <Card className="space-y-6 shadow-xs border-amber-200/80 dark:border-amber-900/50 bg-gradient-to-b from-amber-50/30 to-white dark:from-amber-950/20 dark:to-zinc-900">
      <CardHeader className="pb-3 border-b border-amber-100 dark:border-amber-900/40 space-y-4">
        {/* Top Header: Title, Price Inline Edit */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
              <Star className="w-7 h-7 fill-amber-500 text-amber-500" />
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <CardTitle className="text-xl font-black text-zinc-900 dark:text-zinc-100">
                  Menú – {shiftText}: S/ {dailyMenuPrice.toFixed(2)}
                </CardTitle>

                {/* Edit General Menu Price Inline */}
                {!isEditingPrice ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsEditingPrice(true)}
                    className="h-7 px-2.5 text-xs text-amber-700 dark:text-amber-300 hover:bg-amber-100/80 rounded-xl cursor-pointer font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5 mr-1" /> Cambiar precio
                  </Button>
                ) : (
                  <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-900 p-1 rounded-xl border border-amber-300 dark:border-amber-800 shadow-xs">
                    <span className="text-xs font-black text-zinc-400 pl-1">S/</span>
                    <Input
                      type="number"
                      step="0.50"
                      min="0"
                      value={priceInput}
                      onChange={(e) => setPriceInput(e.target.value)}
                      className="w-20 h-7 text-xs font-black py-0 px-1 bg-transparent border-0"
                      autoFocus
                    />
                    <Button
                      size="sm"
                      onClick={handleSavePrice}
                      disabled={isSavingPrice}
                      className="h-7 px-2 bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer rounded-lg text-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setIsEditingPrice(false)}
                      className="h-7 px-2 text-zinc-400 hover:text-zinc-600 cursor-pointer rounded-lg text-xs"
                    >
                      ✕
                    </Button>
                  </div>
                )}
              </div>
              <p className="text-xs text-zinc-500 mt-1 font-medium">
                Haz clic en la estrella de cada plato para agregarlo o quitarlo del Menú del Día.
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar & Action Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar entrada o plato de fondo..."
              className="pl-9 pr-8 text-xs py-2 h-9 bg-white dark:bg-zinc-900 border-amber-200/80 dark:border-amber-900/60 rounded-xl focus-visible:ring-amber-500 shadow-2xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 p-0.5 rounded-md text-xs cursor-pointer"
                title="Limpiar búsqueda"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button
              onClick={() => onOpenAddModal("FONDO")}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold gap-2 rounded-2xl shadow-md shadow-amber-600/20 cursor-pointer text-xs py-2.5 px-4"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar producto</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* 2-Columns Layout: ENTRADAS | PLATOS DE FONDO */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Column 1: Entradas */}
          <div className="space-y-3.5 bg-white/80 dark:bg-zinc-900/60 p-4 rounded-3xl border border-amber-100 dark:border-amber-900/40 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2.5 border-b border-amber-100 dark:border-amber-900/40">
                <div className="flex items-center gap-2">
                  <Soup className="w-4 h-4 text-amber-600" />
                  <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                    Entradas
                  </h3>
                </div>
                <Badge variant="secondary" className="text-xs font-black bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                  {activeEntriesCount} activa(s) • {allEntries.length} total
                </Badge>
              </div>

              {filteredEntries.length === 0 ? (
                <div className="text-center py-8 px-4 my-2 border-2 border-dashed border-amber-200 dark:border-amber-900/40 rounded-2xl bg-amber-50/20">
                  <Soup className="w-7 h-7 text-amber-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                    {search
                      ? "No se encontraron entradas con ese nombre."
                      : "No hay entradas registradas en el catálogo."}
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onOpenAddModal("ENTRADA")}
                    className="mt-3 text-xs text-amber-700 dark:text-amber-400 font-bold hover:bg-amber-100/60 rounded-xl cursor-pointer"
                  >
                    + Agregar entrada
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5 pt-2.5">
                  {filteredEntries.map((p) => {
                    return (
                      <div
                        key={p.id}
                        className={`p-3 sm:p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 group ${
                          p.isDailySpecial
                            ? "bg-amber-50/40 dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-900/60 shadow-xs hover:shadow-md"
                            : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 opacity-85 hover:opacity-100"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-1 flex-1">
                          {/* Toggle Star Button */}
                          <button
                            type="button"
                            onClick={() => onToggleDailySpecial(p)}
                            className="p-1 rounded-xl hover:bg-amber-100/70 dark:hover:bg-amber-900/50 transition-all transform active:scale-90 cursor-pointer shrink-0"
                            title={p.isDailySpecial ? "Quitar del menú del día" : "Incluir en menú del día"}
                          >
                            <Star
                              className={`w-5 h-5 transition-all ${
                                p.isDailySpecial
                                  ? "fill-amber-500 text-amber-500 drop-shadow-xs"
                                  : "text-zinc-300 dark:text-zinc-600 hover:text-amber-500 hover:fill-amber-500/20 stroke-[1.5]"
                              }`}
                            />
                          </button>

                          <div className="space-y-0.5 min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-xs sm:text-sm font-bold truncate block ${
                                  p.isDailySpecial
                                    ? "text-zinc-950 dark:text-zinc-50"
                                    : "text-zinc-600 dark:text-zinc-400"
                                } ${p.isSoldOut ? "line-through opacity-60" : ""}`}
                              >
                                {p.name}
                              </span>
                              {p.isSoldOut && (
                                <Badge variant="danger" className="text-[9px] py-0 font-black">
                                  Agotado
                                </Badge>
                              )}
                              {p.isHidden && (
                                <Badge variant="muted" className="text-[9px] py-0 font-bold">
                                  Oculto
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="font-black text-amber-700 dark:text-amber-400">
                                S/ {(Number(p.price) || 0).toFixed(2)}
                              </span>
                              {p.isDailySpecial && (
                                <span className="text-[10px] font-bold text-amber-600/80 dark:text-amber-400/80 bg-amber-100/60 dark:bg-amber-950/40 px-1.5 py-0.2 rounded-md">
                                  En menú
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons: Editar, Eliminar */}
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-xl cursor-pointer"
                            onClick={() => onEditProduct(p)}
                            title="Editar entrada"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-zinc-400 hover:text-rose-600 rounded-xl cursor-pointer"
                            onClick={() => onDeleteProduct(p.id)}
                            title="Eliminar entrada"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {allEntries.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onOpenAddModal("ENTRADA")}
                className="w-full mt-3 border-dashed border-amber-300 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs font-bold rounded-xl cursor-pointer hover:bg-amber-50"
              >
                + Agregar otra entrada
              </Button>
            )}
          </div>

          {/* Column 2: Platos de Fondo */}
          <div className="space-y-3.5 bg-white/80 dark:bg-zinc-900/60 p-4 rounded-3xl border border-amber-100 dark:border-amber-900/40 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2.5 border-b border-amber-100 dark:border-amber-900/40">
                <div className="flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-amber-600" />
                  <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                    Platos de Fondo
                  </h3>
                </div>
                <Badge variant="secondary" className="text-xs font-black bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                  {activeMainDishesCount} en menú • {activeExtrasCount} extra(s) • {allMainDishes.length} total
                </Badge>
              </div>

              {filteredMainDishes.length === 0 ? (
                <div className="text-center py-8 px-4 my-2 border-2 border-dashed border-amber-200 dark:border-amber-900/40 rounded-2xl bg-amber-50/20">
                  <Utensils className="w-7 h-7 text-amber-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                    {search
                      ? "No se encontraron platos de fondo con ese nombre."
                      : "No hay platos de fondo registrados en el catálogo."}
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onOpenAddModal("FONDO")}
                    className="mt-3 text-xs text-amber-700 dark:text-amber-400 font-bold hover:bg-amber-100/60 rounded-xl cursor-pointer"
                  >
                    + Agregar plato de fondo
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5 pt-2.5">
                  {filteredMainDishes.map((p) => {
                    const isSpecial = !!p.isDailySpecial
                    const isExtra = !!p.isDailyExtra

                    return (
                      <div
                        key={p.id}
                        className={`p-3 sm:p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 group ${
                          isSpecial
                            ? "bg-amber-50/40 dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-900/60 shadow-xs hover:shadow-md"
                            : isExtra
                              ? "bg-orange-50/40 dark:bg-orange-950/20 border-orange-300/80 dark:border-orange-900/60 shadow-xs hover:shadow-md"
                              : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 opacity-85 hover:opacity-100"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-1 flex-1">
                          {/* Toggle Star / Extra Button (3-state) */}
                          <button
                            type="button"
                            onClick={() => onToggleDailySpecial(p)}
                            className={`p-1.5 rounded-xl transition-all transform active:scale-90 cursor-pointer shrink-0 ${
                              isSpecial
                                ? "bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700"
                                : isExtra
                                  ? "bg-orange-100 hover:bg-orange-200 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 border border-orange-300/80 dark:border-orange-700"
                                  : "hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-300 dark:text-zinc-600 hover:text-amber-500 border border-zinc-200/80 dark:border-zinc-700"
                            }`}
                            title={
                              isSpecial
                                ? "En Menú del Día (⭐). Clic para cambiar a Extra (🔶)"
                                : isExtra
                                  ? "En Extras (🔶 S/ 15.00). Clic para desactivar"
                                  : "Desactivado (☆). Clic para activar en Menú (⭐)"
                            }
                          >
                            {isSpecial ? (
                              <Star className="w-5 h-5 fill-amber-500 text-amber-500 drop-shadow-xs" />
                            ) : isExtra ? (
                              <Diamond className="w-5 h-5 fill-orange-500 text-orange-500 drop-shadow-xs" />
                            ) : (
                              <Star className="w-5 h-5 text-zinc-300 dark:text-zinc-600 hover:text-amber-500 hover:fill-amber-500/20 stroke-[1.5]" />
                            )}
                          </button>

                          <div className="space-y-0.5 min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-xs sm:text-sm font-bold truncate block ${
                                  isSpecial || isExtra
                                    ? "text-zinc-950 dark:text-zinc-50"
                                    : "text-zinc-600 dark:text-zinc-400"
                                } ${p.isSoldOut ? "line-through opacity-60" : ""}`}
                              >
                                {p.name}
                              </span>
                              {p.isSoldOut && (
                                <Badge variant="danger" className="text-[9px] py-0 font-black">
                                  Agotado
                                </Badge>
                              )}
                              {p.isHidden && (
                                <Badge variant="muted" className="text-[9px] py-0 font-bold">
                                  Oculto
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="font-black text-amber-700 dark:text-amber-400">
                                S/ {(Number(p.price) || 0).toFixed(2)}
                              </span>
                              {isSpecial && (
                                <span className="text-[10px] font-bold text-amber-600/80 dark:text-amber-400/80 bg-amber-100/60 dark:bg-amber-950/40 px-1.5 py-0.2 rounded-md">
                                  En menú
                                </span>
                              )}
                              {isExtra && (
                                <span className="text-[10px] font-bold text-orange-600/80 dark:text-orange-400/80 bg-orange-100/60 dark:bg-orange-950/40 px-1.5 py-0.2 rounded-md">
                                  Extra (🔶 S/ 15.00)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons: Editar, Eliminar */}
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-xl cursor-pointer"
                            onClick={() => onEditProduct(p)}
                            title="Editar plato de fondo"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-zinc-400 hover:text-rose-600 rounded-xl cursor-pointer"
                            onClick={() => onDeleteProduct(p.id)}
                            title="Eliminar plato de fondo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {allMainDishes.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onOpenAddModal("FONDO")}
                className="w-full mt-3 border-dashed border-amber-300 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs font-bold rounded-xl cursor-pointer hover:bg-amber-50"
              >
                + Agregar otro plato de fondo
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
