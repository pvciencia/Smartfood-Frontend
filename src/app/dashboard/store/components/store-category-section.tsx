"use client"

import React from "react"
import { Insumo } from "@/types"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { StoreItemRow } from "./store-item-row"

interface StoreCategorySectionProps {
  category: string
  supplies: Insumo[]
  onUpdateStock: (id: string | number, delta: number) => void
  onRestock: (id: string | number, amount: number) => void
  onDelete: (id: string | number) => void
}

const CATEGORY_BADGE_VARIANTS: Record<
  string,
  "default" | "secondary" | "warning" | "indigo" | "purple"
> = {
  Abarrotes: "warning",
  Bebidas: "indigo",
  Snacks: "purple",
}

export const StoreCategorySection: React.FC<StoreCategorySectionProps> = ({
  category,
  supplies,
  onUpdateStock,
  onRestock,
  onDelete,
}) => {
  if (supplies.length === 0) return null

  const variant = CATEGORY_BADGE_VARIANTS[category] || "secondary"

  return (
    <Card className="p-0 overflow-hidden space-y-0">
      <CardHeader className="p-4 bg-zinc-50/50 dark:bg-zinc-800/30 border-b border-zinc-200 dark:border-zinc-800 flex flex-row items-center justify-between mb-0">
        <div className="flex items-center gap-2">
          <Badge variant={variant} className="font-bold text-xs uppercase">
            {category}
          </Badge>
          <CardTitle className="text-sm text-zinc-600 dark:text-zinc-400">
            ({supplies.length} productos)
          </CardTitle>
        </div>
      </CardHeader>

      <CardContent className="p-0 divide-y divide-zinc-100 dark:divide-zinc-800">
        {supplies.map((supply) => (
          <StoreItemRow
            key={supply.id}
            supply={supply}
            onUpdateStock={onUpdateStock}
            onRestock={onRestock}
            onDelete={onDelete}
          />
        ))}
      </CardContent>
    </Card>
  )
}
