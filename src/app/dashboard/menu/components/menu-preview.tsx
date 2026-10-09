"use client"

import React from "react"
import { ArrowLeft, ExternalLink } from "lucide-react"
import { Product } from "@/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CartaSheet } from "@/app/carta/components/carta-sheet"

interface MenuPreviewProps {
  products: Product[]
  dailyMenuPrice?: number
  onBack: () => void
}

export const MenuPreview: React.FC<MenuPreviewProps> = ({
  products,
  dailyMenuPrice = 15.0,
  onBack,
}) => {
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
  const isStarControlledCategory = (name: string) =>
    isEntradaCategory(name) || isPlatoDelDiaCategory(name) || isDesayunoCategory(name)

  const isComboProd = (p: { isCombo?: boolean; category?: string | { name?: string } }) => {
    if (p.isCombo) return true
    const cat = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    return normalizeCatName(cat).includes("combo")
  }

  const visibleProducts = products.filter((p) => {
    if (p.isHidden) return false
    if (isComboProd(p)) return true
    const cat = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    if (isStarControlledCategory(cat)) {
      return p.isDailySpecial === true || p.isDailyExtra === true
    }
    return true
  })

  const dailySpecials = visibleProducts.filter(
    (p) =>
      !isComboProd(p) &&
      (isEntradaCategory(typeof p.category === "string" ? p.category : (p.category as any)?.name || "") ||
        isPlatoDelDiaCategory(typeof p.category === "string" ? p.category : (p.category as any)?.name || "") ||
        ((p.isDailySpecial || p.isDailyExtra) && !isDesayunoCategory(typeof p.category === "string" ? p.category : (p.category as any)?.name || "")))
  )

  const regularProducts = visibleProducts.filter(
    (p) =>
      !isEntradaCategory(typeof p.category === "string" ? p.category : (p.category as any)?.name || "") &&
      !isPlatoDelDiaCategory(typeof p.category === "string" ? p.category : (p.category as any)?.name || "")
  )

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

  const categories = Array.from(
    new Set(
      regularProducts.map((p) =>
        typeof p.category === "string" ? p.category : (p.category as any)?.name || "General"
      )
    )
  )

  const categorizedMenu = categories
    .map((cat: string) => ({
      category: cat,
      items: regularProducts.filter((p) => {
        const c = typeof p.category === "string" ? p.category : (p.category as any)?.name || "General"
        return c === cat
      }),
      rank: getCategoryRank(cat),
    }))
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank
      return a.category.localeCompare(b.category, "es", { sensitivity: "base" })
    })
    .map(({ category, items }) => ({ category, items }))

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={onBack} className="gap-1.5 cursor-pointer">
          <ArrowLeft className="w-4 h-4" /> Volver a Gestión
        </Button>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => window.open("/carta", "_blank")}
            className="text-xs font-bold gap-1 text-[#874800] hover:text-[#6e3b00] dark:text-[#F39200] cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Abrir Vista Completa
          </Button>
          <Badge variant="primary" className="font-bold">
            Simulador de Carta
          </Badge>
        </div>
      </div>

      <div className="flex justify-center">
        <CartaSheet
          dailySpecials={dailySpecials}
          dailyMenuPrice={dailyMenuPrice}
          categorizedMenu={categorizedMenu}
          restaurantName="Restaurante Anticuchería Matías"
        />
      </div>
    </div>
  )
}
