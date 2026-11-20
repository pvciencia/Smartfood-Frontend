"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, Layers, Search, Filter, Trash2, Unlink, AlertTriangle, X, Check } from "lucide-react"
import { Table, Floor, TableOrder, TableStatus } from "@/types/table"
import { TableCard } from "./table-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/app/auth/useAuth"
import { useTables } from "../useTables"
import { toast } from "sonner"

interface TableGridProps {
  floors: Floor[]
  tables: Table[]
  orders: Record<number, TableOrder>
  selectedFloorId: number
  onSelectFloor: (floorId: number) => void
  onAddTableClick: () => void
  onAddFloorClick: () => void
  onDeleteTableClick: () => void
}

export const TableGrid: React.FC<TableGridProps> = ({
  floors,
  tables,
  orders,
  selectedFloorId,
  onSelectFloor,
  onAddTableClick,
  onAddFloorClick,
  onDeleteTableClick,
}) => {
  const router = useRouter()
  const { token, user } = useAuth()
  const {
    combineTablesAsync,
    uncombineTableAsync,
    openTableAsync,
    openTable,
  } = useTables()

  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "disponible" | "ocupada">("all")

  // Drag & Drop State
  const [draggedTable, setDraggedTable] = useState<Table | null>(null)
  const [dragOverTableId, setDragOverTableId] = useState<number | null>(null)

  // Modals state
  const [combineConfirmModal, setCombineConfirmModal] = useState<{
    source: Table
    target: Table
  } | null>(null)
  const [uncombineConfirmModal, setUncombineConfirmModal] = useState<Table | null>(null)
  const [historyTableModal, setHistoryTableModal] = useState<Table | null>(null)
  const [isProcessing, setIsProcessing] = useState<boolean>(false)

  const filteredTables = tables.filter((t) => {
    const matchesFloor =
      floors.length <= 1 || !selectedFloorId
        ? true
        : Number(t.floorId) === Number(selectedFloorId)

    const matchesSearch =
      t.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.waiter && t.waiter.toLowerCase().includes(searchQuery.toLowerCase()))

    const normStatus = (t.status || "").toString().toLowerCase().trim()
    const tableOrder = orders[t.id]
    const hasActiveOrder =
      !!t.activeOrder ||
      (tableOrder &&
        ((tableOrder.rounds && tableOrder.rounds.length > 0) ||
          (tableOrder.draftLines && tableOrder.draftLines.length > 0)))

    const isOcupada =
      normStatus === "ocupada" ||
      normStatus === "en_cocina" ||
      normStatus === "occupied" ||
      normStatus === "kitchen" ||
      hasActiveOrder

    const isLibre = !isOcupada

    let matchesStatus = true
    if (statusFilter === "disponible") {
      matchesStatus = isLibre
    } else if (statusFilter === "ocupada") {
      matchesStatus = isOcupada
    }

    // Hide child joined tables (tables joined into a parent table) unless user is actively searching
    const isChildTable = !!t.parentTableId && !searchQuery.trim()

    return matchesFloor && matchesSearch && matchesStatus && !isChildTable
  })

  // Drag & Drop Handlers
  const handleDragStart = (e: React.DragEvent, table: Table) => {
    setDraggedTable(table)
    e.dataTransfer.setData("text/plain", String(table.id))
  }

  const handleDragOver = (e: React.DragEvent, table: Table) => {
    e.preventDefault()
    if (draggedTable && draggedTable.id !== table.id) {
      setDragOverTableId(table.id)
    }
  }

  const handleDragLeave = (e: React.DragEvent, table: Table) => {
    if (dragOverTableId === table.id) {
      setDragOverTableId(null)
    }
  }

  const handleDrop = (e: React.DragEvent, targetTable: Table) => {
    e.preventDefault()
    setDragOverTableId(null)
    if (!draggedTable) return

    if (draggedTable.id === targetTable.id) return

    // Open confirmation dialog for table combining
    setCombineConfirmModal({
      source: draggedTable,
      target: targetTable,
    })
  }

  // Execute Table Combination
  const confirmCombine = async () => {
    if (!combineConfirmModal || !token) return
    const { source, target } = combineConfirmModal
    setIsProcessing(true)

    try {
      const ok = await combineTablesAsync(token, target.id, source.id)
      if (ok) {
        toast.success(`✨ Mesa ${source.label} combinada exitosamente con Mesa ${target.label}`)
      } else {
        toast.error("No se pudo combinar las mesas")
      }
    } catch (err) {
      toast.error("Error al procesar la combinación de mesas")
    } finally {
      setIsProcessing(false)
      setCombineConfirmModal(null)
      setDraggedTable(null)
    }
  }

  // Execute Table Uncombining
  const confirmUncombine = async () => {
    if (!uncombineConfirmModal || !token) return
    const target = uncombineConfirmModal
    setIsProcessing(true)

    try {
      const ok = await uncombineTableAsync(token, target.id)
      if (ok) {
        toast.success(`Mesa ${target.label} desagrupada exitosamente`)
      } else {
        toast.error("No se pudo desagrupar la mesa")
      }
    } catch (err) {
      toast.error("Error al desagrupar la mesa")
    } finally {
      setIsProcessing(false)
      setUncombineConfirmModal(null)
    }
  }

  const visibleTablesForCounts = tables.filter((t) => {
    const matchesFloor =
      floors.length <= 1 || !selectedFloorId
        ? true
        : Number(t.floorId) === Number(selectedFloorId)
    const isChildTable = !!t.parentTableId && !searchQuery.trim()
    return matchesFloor && !isChildTable
  })

  const occupiedCount = visibleTablesForCounts.filter((t) => {
    const normStatus = (t.status || "").toString().toLowerCase().trim()
    const tableOrder = orders[t.id]
    return (
      normStatus === "ocupada" ||
      normStatus === "en_cocina" ||
      normStatus === "occupied" ||
      normStatus === "kitchen" ||
      !!t.activeOrder ||
      (tableOrder &&
        ((tableOrder.rounds && tableOrder.rounds.length > 0) ||
          (tableOrder.draftLines && tableOrder.draftLines.length > 0)))
    )
  }).length

  const freeCount = Math.max(0, visibleTablesForCounts.length - occupiedCount)

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Floor Tabs (Only visible on Desktop when multiple floors exist) */}
      {floors.length > 1 && (
        <div className="hidden lg:flex items-center gap-2 overflow-x-auto max-w-full bg-[#ECE8DE] dark:bg-zinc-800/60 p-1.5 rounded-2xl">
          {floors.map((floor) => {
            const tableCount = tables.filter((t) => Number(t.floorId) === Number(floor.id)).length
            const isSelected = selectedFloorId === floor.id

            return (
              <button
                key={floor.id}
                onClick={() => onSelectFloor(floor.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${isSelected
                    ? "bg-white dark:bg-zinc-900 text-[#1A1A1A] dark:text-[#F8F5EE] shadow-sm"
                    : "text-zinc-600 hover:text-[#1A1A1A] dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
              >
                <Layers className={`w-4 h-4 ${isSelected ? "text-[#F39200]" : "text-zinc-400"}`} />
                <span>{floor.name}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black ${isSelected
                      ? "bg-[#F39200]/15 text-[#874800] dark:text-[#FDBA74]"
                      : "bg-[#E5DFD3] dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300"
                    }`}
                >
                  {tableCount} {tableCount === 1 ? "mesa" : "mesas"}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* Main Toolbar: Full-width search bar & clean action buttons */}
      <div className="flex items-center gap-2 w-full">
        {/* Search Bar */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input
            type="text"
            placeholder="Buscar mesa o garzón..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-2.5 rounded-xl text-xs w-full bg-white dark:bg-zinc-900 border-[#E5DFD3] dark:border-zinc-800"
          />
        </div>

        {/* Delete Table Button */}
        {tables.length > 0 && (
          <button
            type="button"
            onClick={onDeleteTableClick}
            className="p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer shrink-0 active:scale-95 shadow-xs"
            title="Eliminar una mesa registrada"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        {/* Add Table Button */}
        <button
          type="button"
          onClick={onAddTableClick}
          className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#F39200] hover:bg-[#D97706] text-white font-extrabold text-xs shadow-md shadow-[#F39200]/25 transition-all cursor-pointer shrink-0 active:scale-95"
          title="Agregar nueva mesa"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Nueva Mesa</span>
        </button>
      </div>

      {/* Filter Status Pills */}
      <div className="flex items-center justify-between gap-4 overflow-x-auto pb-1 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-zinc-500 flex items-center gap-1 font-semibold mr-1 text-xs shrink-0">
            <Filter className="w-3.5 h-3.5" /> Estado:
          </span>
          {(
            [
              { key: "all", label: "Todas", count: visibleTablesForCounts.length },
              { key: "disponible", label: "Disponibles", count: freeCount },
              { key: "ocupada", label: "Ocupadas", count: occupiedCount },
            ] as const
          ).map((item) => {
            const isSelected = statusFilter === item.key
            return (
              <button
                key={item.key}
                onClick={() => setStatusFilter(item.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${isSelected
                    ? "bg-[#1A1A1A] text-white dark:bg-[#F8F5EE] dark:text-[#1A1A1A] shadow-xs"
                    : "bg-[#ECE8DE] text-zinc-700 hover:bg-[#E5DFD3] dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700 border border-transparent"
                  }`}
              >
                {item.label} <span className="opacity-70 text-[10px]">({item.count})</span>
              </button>
            )
          })}
        </div>

        <div className="hidden md:flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400 font-medium shrink-0 bg-[#F39200]/10 px-3 py-1 rounded-xl border border-[#F39200]/25">
          <Layers className="w-3.5 h-3.5 text-[#F39200]" />
          <span>Arrastra una mesa sobre otra para combinarlas</span>
        </div>
      </div>

      {/* Grid of Tables or Empty Floors State */}
      {floors.length === 0 ? (
        <div className="text-center py-16 px-4 bg-white dark:bg-zinc-900 border border-dashed border-[#E5DFD3] dark:border-zinc-800 rounded-3xl space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-[#F39200]/15 border border-[#F39200]/30 text-[#874800] dark:text-[#FDBA74] flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base">
              No hay pisos registrados
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Comienza registrando tu primer piso o nivel (ej. "Piso 1" o "Terraza") para organizar tus mesas.
            </p>
          </div>
          <Button
            onClick={onAddFloorClick}
            className="bg-[#F39200] hover:bg-[#D97706] text-white font-extrabold text-xs rounded-xl px-5 py-2.5 shadow-md shadow-[#F39200]/25 cursor-pointer"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Crear Primer Piso
          </Button>
        </div>
      ) : filteredTables.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredTables.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              order={orders[table.id]}
              onHistoryClick={(t) => setHistoryTableModal(t)}
              onUncombineClick={(t) => setUncombineConfirmModal(t)}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              isDragOver={dragOverTableId === table.id}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white dark:bg-zinc-900 border border-dashed border-[#E5DFD3] dark:border-zinc-800 rounded-2xl">
          <p className="text-zinc-500 dark:text-zinc-400 text-sm font-medium">
            No se encontraron mesas coincidentes en este piso.
          </p>
        </div>
      )}

      {/* Confirmation Modal for Table Combination */}
      {combineConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1A1A1A] border border-[#E5DFD3] dark:border-[#262626] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F39200]/15 text-[#874800] dark:text-[#FDBA74] flex items-center justify-center shrink-0">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-zinc-900 dark:text-zinc-100">
                  ¿Combinar Mesa {combineConfirmModal.source.label} con Mesa {combineConfirmModal.target.label}?
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Las mesas compartirán la misma cuenta de consumo y sus ventas se conservarán en el historial de ambas.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                disabled={isProcessing}
                onClick={() => setCombineConfirmModal(null)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                disabled={isProcessing}
                onClick={confirmCombine}
                className="bg-[#F39200] hover:bg-[#D97706] text-white font-extrabold text-xs rounded-xl shadow-md shadow-[#F39200]/25 gap-2"
              >
                <Check className="w-4 h-4" />
                <span>Confirmar Combinación</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Uncombining Table */}
      {uncombineConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Unlink className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-zinc-900 dark:text-zinc-100">
                  ¿Desagrupar Mesa {uncombineConfirmModal.label}?
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  La mesa volverá a ser independiente. Todas las ventas pasadas agrupadas seguirán estando visibles en su historial.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                disabled={isProcessing}
                onClick={() => setUncombineConfirmModal(null)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                disabled={isProcessing}
                onClick={confirmUncombine}
                className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-amber-600/20 gap-2"
              >
                <Unlink className="w-4 h-4" />
                <span>Desagrupar Mesa</span>
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
