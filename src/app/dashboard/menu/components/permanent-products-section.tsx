"use client"

import React, { useState } from "react"
import { Search, Tag, Utensils } from "lucide-react"
import { Product } from "@/types"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { DataTablePagination } from "@/components/ui/data-table-pagination"

interface PermanentProductsSectionProps {
  products: Product[]
}

export const PermanentProductsSection: React.FC<
  PermanentProductsSectionProps
> = ({ products }) => {
  const [search, setSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos")

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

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
  const isDesayunoCategory = (name: string) => normalizeCatName(name).includes("desayuno")

  // Filter products visible in the permanent menu section
  const permanentProducts = products.filter((p) => {
    if (p.isCombo) return true
    const catName = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    if (catName.toLowerCase().includes("combo")) return true
    if (isEntradaCategory(catName) || isPlatoDelDiaCategory(catName)) {
      return false // Van agrupados en la sección Menú
    }
    if (isDesayunoCategory(catName)) {
      return p.isDailySpecial === true // Solo desayunos con estrella activada
    }
    return !p.isDailySpecial
  })

  const categories = Array.from(
    new Set(
      permanentProducts.map((p) =>
        typeof p.category === "string"
          ? p.category
          : (p.category as any)?.name || "General",
      ),
    ),
  )

  const allCategories = ["Todos", ...categories]

  const filtered = permanentProducts.filter((p) => {
    const pCat =
      typeof p.category === "string"
        ? p.category
        : (p.category as any)?.name || "General"
    const matchesCat =
      selectedCategory === "Todos" ||
      pCat.toLowerCase() === selectedCategory.toLowerCase()
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase())
    return matchesCat && matchesSearch
  })

  // Pagination Logic
  const totalPages = Math.ceil(filtered.length / pageSize) || 1
  const startIndex = (currentPage - 1) * pageSize
  const paginatedProducts = filtered.slice(startIndex, startIndex + pageSize)

  return (
    <Card className="space-y-4 shadow-xs border-[#E5DFD3] dark:border-zinc-800">
      <CardHeader className="pb-0 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg font-extrabold text-[#1A1A1A] dark:text-zinc-100 flex items-center gap-2">
              <Utensils className="w-5 h-5 text-[#F39200]" />
              Carta Permanente
            </CardTitle>
            <p className="text-xs text-zinc-500 mt-0.5 font-medium">
              Platos y bebidas de la carta fija (gestión administrativa disponible en el módulo de Productos).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-48 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar plato en la carta..."
                className="pl-8 text-xs py-2 h-9 bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border-[#E5DFD3]"
              />
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 pb-1 scrollbar-none">
          {allCategories.map((cat) => {
            const isSelected = selectedCategory === cat
            const count =
              cat === "Todos"
                ? permanentProducts.length
                : permanentProducts.filter((p) => {
                  const cName =
                    typeof p.category === "string"
                      ? p.category
                      : (p.category as any)?.name || ""
                  return cName.toLowerCase() === cat.toLowerCase()
                }).length

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${isSelected
                    ? "bg-[#1A1A1A] text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
                    : "bg-white text-zinc-600 border border-[#E5DFD3] hover:bg-[#ECE8DE] dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400"
                  }`}
              >
                {cat} <span className="opacity-60 text-[10px]">({count})</span>
              </button>
            )
          })}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="divide-y divide-[#E5DFD3] dark:divide-zinc-800 border border-[#E5DFD3] dark:border-zinc-800 rounded-2xl overflow-hidden bg-white dark:bg-zinc-900">
          {paginatedProducts.length === 0 ? (
            <div className="p-10 text-center text-sm font-semibold text-zinc-400">
              No se encontraron platos en esta categoría de la carta permanente.
            </div>
          ) : (
            paginatedProducts.map((p) => {
              const isSoldOut = !!p.isSoldOut
              const isHidden = !!p.isHidden
              const catName =
                typeof p.category === "string"
                  ? p.category
                  : (p.category as any)?.name || "General"

              return (
                <div
                  key={p.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8F5EE] dark:hover:bg-zinc-800/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#F39200]/15 dark:bg-[#F39200]/25 text-[#874800] dark:text-[#F39200] flex items-center justify-center font-bold text-xs shrink-0">
                      <Tag className="w-4 h-4" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold text-sm ${isHidden
                              ? "line-through text-zinc-400"
                              : "text-zinc-900 dark:text-zinc-100"
                            }`}
                        >
                          {p.name}
                        </span>
                        {isSoldOut && (
                          <Badge variant="danger" className="text-[10px] py-0 font-bold">
                            Agotado
                          </Badge>
                        )}
                        {isHidden && (
                          <Badge variant="muted" className="text-[10px] py-0 font-bold">
                            Oculto
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-zinc-500 mt-1 font-medium">
                        <span className="flex items-center gap-1">
                          <Tag className="w-3 h-3 text-zinc-400" />
                          {catName}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center">
                    <span className="font-black text-[#874800] dark:text-[#F39200] text-sm">
                      S/ {(Number(p.price) || 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* DataTable Pagination */}
        <DataTablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={(page) => setCurrentPage(page)}
          onPageSizeChange={(size) => setPageSize(size)}
          pageSizeOptions={[10, 20, 30]}
        />
      </CardContent>
    </Card>
  )
}

