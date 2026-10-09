"use client"

import React from "react"
import { Plus, AlertTriangle, CheckCircle2, FolderPlus } from "lucide-react"
import { Button } from "@/components/ui/button"

interface StoreHeaderProps {
  totalItems: number
  lowStockCount: number
  onOpenAddModal: () => void
  onOpenAddCategoryModal: () => void
}

export const StoreHeader: React.FC<StoreHeaderProps> = ({
  totalItems,
  lowStockCount,
  onOpenAddModal,
  onOpenAddCategoryModal,
}) => {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          Control de Inventario y Bodega
        </h1>
        <div className="flex items-center gap-3 text-xs text-zinc-500 mt-1">
          <span>{totalItems} insumos registrados</span>
          <span>•</span>
          {lowStockCount > 0 ? (
            <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold">
              <AlertTriangle className="w-3.5 h-3.5" />
              {lowStockCount} insumos con stock bajo (≤ 3)
            </span>
          ) : (
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> Stock en orden
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          onClick={onOpenAddCategoryModal}
          className="rounded-xl font-bold text-xs gap-2 border-zinc-200 dark:border-zinc-800"
        >
          <FolderPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Nueva Categoría</span>
        </Button>

        <Button
          onClick={onOpenAddModal}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs gap-2 shadow-md shadow-emerald-600/20"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Insumo</span>
        </Button>
      </div>
    </div>
  )
}
