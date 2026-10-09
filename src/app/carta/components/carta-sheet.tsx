"use client"

import React, { useState } from "react"
import Image from "next/image"
import { Sun, Moon, Sparkles, ChevronLeft, ChevronRight, BookOpen, Star, Diamond } from "lucide-react"
import { Product } from "@/app/dashboard/products/type"
import { Badge } from "@/components/ui/badge"

interface CategorizedSection {
  category: string
  items: Product[]
}

interface CartaSheetProps {
  dailySpecials: Product[]
  dailyMenuPrice?: number
  categorizedMenu: CategorizedSection[]
  restaurantName?: string
}

export const CartaSheet: React.FC<CartaSheetProps> = ({
  dailySpecials,
  dailyMenuPrice = 15.0,
  categorizedMenu,
  restaurantName = "Restaurante Anticuchería Matías",
}) => {
  // Peru hour computation for automatic labeling
  const peruHour = (new Date().getUTCHours() - 5 + 24) % 24
  const isLunchTime = peruHour < 17
  const shiftTitle = isLunchTime ? "Almuerzo" : "Cena"

  const normalizeCatName = (name: string): string => {
    return (name || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
  }

  const getCategoryRank = (catName: string): number => {
    const norm = normalizeCatName(catName)
    if (norm.includes("combo")) return 1
    if (norm.includes("chicharron")) return 2
    if (
      norm.includes("menu") ||
      (norm.includes("plato") && (norm.includes("dia") || norm.includes("fondo"))) ||
      norm.includes("entrada")
    ) return 3
    if (norm.includes("jugo")) return 4
    if (norm.includes("bebida") || norm.includes("gaseosa") || norm.includes("refresco")) return 5
    if (norm.includes("desayuno")) return 6
    if (norm.includes("sandwich") || norm.includes("sanguch") || norm.includes("pan")) return 7
    if (
      norm.includes("complemento") ||
      norm.includes("adicional") ||
      norm.includes("guarnicion") ||
      norm.includes("acompañamiento") ||
      norm.includes("acompanamiento")
    ) return 8
    return 99
  }

  const sortedCategorizedMenu = [...(categorizedMenu || [])]
    .map((c) => ({ ...c, rank: getCategoryRank(c.category) }))
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank
      return a.category.localeCompare(b.category, "es", { sensitivity: "base" })
    })

  const isComboProd = (p: Product) => {
    if (p.isCombo) return true
    const cat = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    return normalizeCatName(cat).includes("combo")
  }

  // Separate daily specials into entries, main dishes and extras (excluye combos)
  const entries = dailySpecials.filter(
    (p) => !isComboProd(p) && p.dishType === "ENTRADA"
  )
  const mainDishes = dailySpecials.filter(
    (p) =>
      !isComboProd(p) &&
      !p.isDailyExtra &&
      (p.dishType === "FONDO" || (!p.dishType && p.isDailySpecial))
  )
  const dailyExtras = dailySpecials.filter(
    (p) => !isComboProd(p) && p.isDailyExtra
  )

  // Dynamic Sheets / Pages system
  const sheets: { title: string; subtitle?: string; content: React.ReactNode }[] = []

  // Sheet 1: ⭐ Menú (Entradas & Platos del Día con Precio General y Extras)
  sheets.push({
    title: `Menú – ${shiftTitle}: S/ ${dailyMenuPrice.toFixed(2)}`,
    subtitle: "Incluye una entrada y un plato del día",
    content: (
      <div className="space-y-6">
        {/* Daily Specials Showcase */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-1.5 border-b-2 border-amber-500/30">
            <div className="flex items-center gap-1.5 text-amber-900 dark:text-amber-300 font-black text-xs uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              Menú – {shiftTitle}: S/ ${dailyMenuPrice.toFixed(2)}
            </div>
            <span className="text-[11px] font-extrabold text-amber-800 dark:text-amber-400">
              {entries.length + mainDishes.length + dailyExtras.length} opciones
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Column 1: Entradas */}
            <div className="p-3 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 space-y-2.5">
              <h4 className="text-xs font-black uppercase text-amber-900 dark:text-amber-300 flex items-center gap-1">
                Entradas
              </h4>
              {entries.length === 0 ? (
                <p className="text-[11px] text-zinc-400 italic">No hay entradas disponibles en este turno.</p>
              ) : (
                <div className="space-y-1.5">
                  {entries.map((p) => (
                    <div
                      key={p.id}
                      className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                        p.isSoldOut
                          ? "bg-zinc-100/80 dark:bg-zinc-900/80 border-zinc-300 dark:border-zinc-800 opacity-70"
                          : "bg-white dark:bg-zinc-950 border-amber-200/80 dark:border-amber-900/50 shadow-2xs"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
                        <span className={`font-bold text-xs truncate ${p.isSoldOut ? "line-through text-zinc-400" : "text-zinc-900 dark:text-zinc-100"}`}>
                          {p.name}
                        </span>
                      </div>
                      {p.isSoldOut && (
                        <span className="px-1.5 py-0.5 text-[8px] font-black uppercase bg-rose-500 text-white rounded">
                          AGOTADO
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Column 2: Platos del Día */}
            <div className="p-3 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 space-y-2.5">
              <h4 className="text-xs font-black uppercase text-amber-900 dark:text-amber-300 flex items-center gap-1">
                Platos del Día
              </h4>
              {mainDishes.length === 0 ? (
                <p className="text-[11px] text-zinc-400 italic">No hay platos de fondo en este turno.</p>
              ) : (
                <div className="space-y-1.5">
                  {mainDishes.map((p) => (
                    <div
                      key={p.id}
                      className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                        p.isSoldOut
                          ? "bg-zinc-100/80 dark:bg-zinc-900/80 border-zinc-300 dark:border-zinc-800 opacity-70"
                          : "bg-white dark:bg-zinc-950 border-amber-200/80 dark:border-amber-900/50 shadow-2xs"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
                        <span className={`font-bold text-xs truncate ${p.isSoldOut ? "line-through text-zinc-400" : "text-zinc-900 dark:text-zinc-100"}`}>
                          {p.name}
                        </span>
                      </div>
                      {p.isSoldOut && (
                        <span className="px-1.5 py-0.5 text-[8px] font-black uppercase bg-rose-500 text-white rounded">
                          AGOTADO
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Subcategory: Extra (No incluye entrada) */}
          {dailyExtras.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200/80 dark:border-orange-900/40 space-y-2.5">
              <div className="flex items-center justify-between pb-1.5 border-b border-orange-200/60 dark:border-orange-900/40">
                <h4 className="text-xs font-black uppercase text-orange-900 dark:text-orange-300 flex items-center gap-1.5">
                  <Diamond className="w-3.5 h-3.5 fill-orange-500 text-orange-500 shrink-0" />
                  Extra (No incluye entrada)
                </h4>
                <span className="text-xs font-extrabold text-orange-800 dark:text-orange-300 bg-orange-100 dark:bg-orange-900/60 px-2 py-0.5 rounded-lg border border-orange-200 dark:border-orange-800">
                  S/ 15.00
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {dailyExtras.map((p) => (
                  <div
                    key={p.id}
                    className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                      p.isSoldOut
                        ? "bg-zinc-100/80 dark:bg-zinc-900/80 border-zinc-300 dark:border-zinc-800 opacity-70"
                        : "bg-white dark:bg-zinc-950 border-orange-200/80 dark:border-orange-900/50 shadow-2xs"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Diamond className="w-3.5 h-3.5 fill-orange-500 text-orange-500 shrink-0" />
                      <span
                        className={`font-bold text-xs truncate ${
                          p.isSoldOut
                            ? "line-through text-zinc-400"
                            : "text-zinc-900 dark:text-zinc-100"
                        }`}
                      >
                        {p.name}
                      </span>
                    </div>
                    {p.isSoldOut ? (
                      <span className="px-1.5 py-0.5 text-[8px] font-black uppercase bg-rose-500 text-white rounded">
                        AGOTADO
                      </span>
                    ) : (
                      <span className="text-[11px] font-black text-orange-700 dark:text-orange-300">
                        S/ 15.00
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* If sortedCategorizedMenu has at least 1 section, include the first one here if total items in first sheet is modest */}
        {sortedCategorizedMenu.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between pb-1 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-black text-xs uppercase tracking-widest text-zinc-700 dark:text-zinc-300">
                {sortedCategorizedMenu[0].category}
              </h3>
            </div>
            <div className="space-y-2">
              {sortedCategorizedMenu[0].items.map((prod) => (
                <div
                  key={prod.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                    prod.isSoldOut
                      ? "bg-zinc-100/70 dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 opacity-75"
                      : "bg-white/85 dark:bg-zinc-900/85 border-zinc-200/80 dark:border-zinc-800 shadow-2xs"
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <span className={`font-bold text-xs sm:text-sm block truncate ${prod.isSoldOut ? "line-through text-zinc-400" : "text-zinc-900 dark:text-zinc-100"}`}>
                      {prod.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-extrabold text-xs sm:text-sm text-zinc-900 dark:text-zinc-100">
                      S/ {(Number(prod.price) || 0).toFixed(2)}
                    </span>
                    {prod.isSoldOut && (
                      <span className="px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider bg-rose-500 text-white rounded">
                        AGOTADO
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    ),
  })

  // Build remaining sheets for the rest of categories (skip 1st if already rendered in Sheet 1, or group remaining)
  const remainingCategories = sortedCategorizedMenu.slice(1)
  if (remainingCategories.length > 0) {
    // Chunk remaining categories by 2 categories per sheet to prevent overflow
    const chunkSize = 2
    for (let i = 0; i < remainingCategories.length; i += chunkSize) {
      const chunk = remainingCategories.slice(i, i + chunkSize)
      const pageNum = sheets.length + 1
      sheets.push({
        title: `Carta Permanente (Pág. ${pageNum})`,
        subtitle: chunk.map((c) => c.category).join(" & "),
        content: (
          <div className="space-y-6">
            {chunk.map((catSec) => (
              <div key={catSec.category} className="space-y-3">
                <div className="flex items-center justify-between pb-1 border-b border-zinc-200 dark:border-zinc-800">
                  <h3 className="font-black text-xs uppercase tracking-widest text-zinc-700 dark:text-zinc-300">
                    {catSec.category}
                  </h3>
                  <span className="text-[10px] font-bold text-zinc-400">
                    {catSec.items.length} opciones
                  </span>
                </div>
                <div className="space-y-2">
                  {catSec.items.map((prod) => (
                    <div
                      key={prod.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                        prod.isSoldOut
                          ? "bg-zinc-100/70 dark:bg-zinc-900/70 border-zinc-200 dark:border-zinc-800 opacity-75"
                          : "bg-white/85 dark:bg-zinc-900/85 border-zinc-200/80 dark:border-zinc-800 shadow-2xs"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <span className={`font-bold text-xs sm:text-sm block truncate ${prod.isSoldOut ? "line-through text-zinc-400" : "text-zinc-900 dark:text-zinc-100"}`}>
                          {prod.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-extrabold text-xs sm:text-sm text-zinc-900 dark:text-zinc-100">
                          S/ {(Number(prod.price) || 0).toFixed(2)}
                        </span>
                        {prod.isSoldOut && (
                          <span className="px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider bg-rose-500 text-white rounded">
                            AGOTADO
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ),
      })
    }
  }

  const [activeSheetIndex, setActiveSheetIndex] = useState(0)
  const currentSheet = sheets[activeSheetIndex] || sheets[0]

  return (
    <div className="w-full max-w-md mx-auto space-y-4">
      {/* Top Shift & Navigation Controls */}
      <div className="flex items-center justify-between gap-2 px-1">
        {/* Active Turn Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-zinc-900/80 backdrop-blur-md border border-zinc-800 text-white shadow-lg text-xs font-black">
          {isLunchTime ? (
            <>
              <Sun className="w-3.5 h-3.5 text-[#F39200]" />
              <span className="text-[#F39200]">Turno: Almuerzo</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-zinc-400" />
              <span className="text-zinc-300">Turno: Cena</span>
            </>
          )}
        </div>

        {/* Sheet / Page Navigation if multiple sheets */}
        {sheets.length > 1 && (
          <div className="flex items-center gap-1 bg-zinc-900/80 backdrop-blur-md border border-zinc-800 p-1 rounded-2xl text-white shadow-lg">
            <button
              type="button"
              disabled={activeSheetIndex === 0}
              onClick={() => setActiveSheetIndex((prev) => Math.max(0, prev - 1))}
              className="p-1.5 rounded-xl text-zinc-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-zinc-800 cursor-pointer"
              title="Hoja anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-black font-mono px-1 text-amber-400">
              {activeSheetIndex + 1}/{sheets.length}
            </span>
            <button
              type="button"
              disabled={activeSheetIndex === sheets.length - 1}
              onClick={() => setActiveSheetIndex((prev) => Math.min(sheets.length - 1, prev + 1))}
              className="p-1.5 rounded-xl text-zinc-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-zinc-800 cursor-pointer"
              title="Siguiente hoja"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Main Physical Menu Sheet Container (Aspect 2:3 vertical matching 1024x1536) */}
      <div className="relative w-full rounded-3xl overflow-hidden shadow-2xl border-4 border-amber-950/20 dark:border-amber-500/20 bg-zinc-950">
        {/* Background Image Layer */}
        <div className="absolute inset-0 pointer-events-none select-none z-0">
          <Image
            src="/images/carta/background-carta.jpg"
            alt="Fondo de la Carta"
            fill
            priority
            className="object-cover object-center"
          />
          {/* Subtle contrast gradient overlay to ensure text readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-white/55 to-white/75 dark:from-zinc-950/80 dark:via-zinc-950/70 dark:to-zinc-950/85 backdrop-blur-[1px]" />
        </div>

        {/* Safe Inner Area Content (Centered inside the decorative frame) */}
        <div className="relative z-10 px-6 sm:px-9 py-8 sm:py-10 flex flex-col min-h-[620px] justify-between">
          {/* Sheet Header Branding */}
          <div className="text-center space-y-1.5 pb-4 border-b border-amber-600/30">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[10px] font-black tracking-widest uppercase">
              <BookOpen className="w-3 h-3" /> Carta Digital
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950 dark:text-white uppercase">
              {restaurantName}
            </h1>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 font-extrabold uppercase tracking-wider">
              {currentSheet.title} {currentSheet.subtitle && `• ${currentSheet.subtitle}`}
            </p>
          </div>

          {/* Sheet Main Body */}
          <div className="py-4 flex-1">
            {currentSheet.content}
          </div>

          {/* Sheet Footer Pagination Tabs */}
          {sheets.length > 1 && (
            <div className="pt-4 border-t border-amber-600/20 flex flex-col items-center gap-2">
              <div className="flex items-center gap-1.5">
                {sheets.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveSheetIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      activeSheetIndex === idx
                        ? "w-7 bg-amber-600 dark:bg-amber-400"
                        : "w-2 bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-400"
                    }`}
                    title={`Ir a Hoja ${idx + 1}`}
                  />
                ))}
              </div>
              <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400">
                Toca o desliza para ver más secciones de la carta
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
