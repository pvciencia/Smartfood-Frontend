"use client"

import React from "react"
import { Search } from "lucide-react"
import { PaymentMethod } from "@/types"
import { Input } from "@/components/ui/input"

export type BoxFilter = "todos" | PaymentMethod

interface BoxFiltersProps {
  filter: BoxFilter
  onFilterChange: (filter: BoxFilter) => void
  search: string
  onSearchChange: (search: string) => void
}

const FILTER_OPTIONS: { id: BoxFilter; label: string }[] = [
  { id: "todos", label: "Todos los Métodos" },
  { id: "efectivo", label: "Efectivo" },
  { id: "yape", label: "Yape" },
  { id: "plin", label: "Plin" },
]

export const BoxFilters: React.FC<BoxFiltersProps> = ({
  filter,
  onFilterChange,
  search,
  onSearchChange,
}) => {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      {/* Method Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
        {FILTER_OPTIONS.map((f) => {
          const isActive = filter === f.id
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onFilterChange(f.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                isActive
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
                  : "bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-100 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400"
              }`}
            >
              {f.label}
            </button>
          )
        })}
      </div>

      {/* Search Input */}
      <div className="relative w-full sm:w-72">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <Input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por mesa, mozo..."
          className="pl-9 text-xs py-2 h-10"
        />
      </div>
    </div>
  )
}
