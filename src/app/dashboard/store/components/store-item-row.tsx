"use client"

import React, { useState } from "react"
import { Minus, Plus, Trash2, X } from "lucide-react"
import { Insumo } from "@/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface StoreItemRowProps {
  supply: Insumo
  onUpdateStock: (id: string | number, delta: number) => void
  onRestock: (id: string | number, amount: number) => void
  onDelete: (id: string | number) => void
}

export const StoreItemRow: React.FC<StoreItemRowProps> = ({
  supply,
  onUpdateStock,
  onRestock,
  onDelete,
}) => {
  const [isRestocking, setIsRestocking] = useState(false)
  const [restockAmount, setRestockAmount] = useState("")

  const stock = supply.stock ?? 0
  const isLow = stock <= 3

  const handleApplyRestock = () => {
    const amt = parseFloat(restockAmount)
    if (!isNaN(amt) && amt > 0) {
      onRestock(supply.id, amt)
    }
    setIsRestocking(false)
    setRestockAmount("")
  }

  return (
    <div className="p-3.5 flex flex-col gap-2 hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors">
      <div className="flex items-center justify-between gap-3">
        {/* Name and Unit */}
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 truncate">
            {supply.name}
          </span>
          <Badge variant="muted" className="text-[10px] py-0 font-bold shrink-0">
            {supply.unit}
          </Badge>
          {isLow && (
            <Badge variant="danger" className="text-[10px] py-0 shrink-0">
              Stock Bajo
            </Badge>
          )}
        </div>

        {/* Stock controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl border border-zinc-200 dark:border-zinc-700">
            <button
              type="button"
              disabled={stock === 0}
              onClick={() => onUpdateStock(supply.id, -1)}
              className="w-7 h-7 rounded-lg bg-white dark:bg-zinc-900 flex items-center justify-center font-bold text-zinc-700 dark:text-zinc-300 disabled:opacity-40 hover:bg-zinc-200 transition-all shadow-2xs"
            >
              <Minus className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={() => setIsRestocking(true)}
              title="Haz clic para reabastecer cantidad exacta"
              className={`min-w-12 px-2 h-7 rounded-lg flex items-center justify-center font-bold text-xs transition-colors ${
                isLow
                  ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                  : "text-zinc-900 dark:text-zinc-100"
              }`}
            >
              {stock}
            </button>

            <button
              type="button"
              onClick={() => onUpdateStock(supply.id, 1)}
              className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold hover:bg-emerald-700 transition-all shadow-2xs"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-zinc-400 hover:text-rose-600"
            onClick={() => onDelete(supply.id)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Quick Restock Drawer */}
      {isRestocking && (
        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 mt-1 animate-in fade-in slide-in-from-top-1 duration-150">
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
            + Reabastecer cantidad:
          </span>
          <Input
            type="number"
            min="0"
            step="any"
            autoFocus
            value={restockAmount}
            onChange={(e) => setRestockAmount(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleApplyRestock()
              if (e.key === "Escape") setIsRestocking(false)
            }}
            placeholder="0"
            className="h-8 text-xs py-1 flex-1 bg-white dark:bg-zinc-900 font-bold"
          />
          <span className="text-xs text-zinc-500 font-medium">{supply.unit}</span>
          <Button
            size="sm"
            onClick={handleApplyRestock}
            className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
          >
            Confirmar
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-zinc-500"
            onClick={() => setIsRestocking(false)}
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}
