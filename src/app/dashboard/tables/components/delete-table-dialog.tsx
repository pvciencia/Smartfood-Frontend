"use client"

import React, { useState } from "react"
import { Trash2, X, AlertTriangle, ShieldAlert } from "lucide-react"
import { toast } from "sonner"
import { Floor, Table } from "@/types/table"
import { Button } from "@/components/ui/button"
import { CustomSelect } from "@/components/ui/custom-select"

interface DeleteTableDialogProps {
  isOpen: boolean
  floors: Floor[]
  tables: Table[]
  defaultFloorId?: number
  onClose: () => void
  onDeleteTable: (tableId: number) => Promise<void>
}

export const DeleteTableDialog: React.FC<DeleteTableDialogProps> = ({
  isOpen,
  floors,
  tables,
  defaultFloorId,
  onClose,
  onDeleteTable,
}) => {
  const [selectedFloorId, setSelectedFloorId] = useState<number>(
    defaultFloorId || floors[0]?.id || 0
  )
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  React.useEffect(() => {
    if (isOpen) {
      const initialId = defaultFloorId || floors[0]?.id || 0
      setSelectedFloorId(Number(initialId))
      setSelectedTableId(null)
    }
  }, [isOpen, defaultFloorId, floors])

  if (!isOpen) return null

  // Ensure matching works regardless of string vs number ID
  const floorTables = tables.filter((t) => {
    if (floors.length <= 1) return true
    return Number(t.floorId) === Number(selectedFloorId) || !t.floorId
  })
  const targetTable = tables.find((t) => Number(t.id) === Number(selectedTableId))
  const isTableActive =
    targetTable && (targetTable.status === "ocupada" || targetTable.status === "en_cocina")

  const handleDelete = async () => {
    if (!selectedTableId || !targetTable) {
      toast.error("Selecciona la mesa que deseas eliminar")
      return
    }

    if (isTableActive) {
      toast.error("No se puede eliminar una mesa que se encuentra en uso")
      return
    }

    setIsSubmitting(true)
    try {
      await onDeleteTable(selectedTableId)
      setSelectedTableId(null)
      onClose()
    } catch (err) {
      console.error(err)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-3xl max-w-md w-full space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base">
                Eliminar Mesa
              </h3>
              <p className="text-[11px] text-zinc-500">
                Selecciona una sola mesa para removerla del plano
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Controls */}
        <div className="space-y-4">
          {/* Step 1: Select Floor (Only if there are multiple floors) */}
          {floors.length > 1 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                1. Selecciona el Piso
              </label>
              <CustomSelect
                options={floors.map((f) => ({
                  value: f.id,
                  label: f.name,
                }))}
                value={selectedFloorId}
                onChange={(val) => {
                  setSelectedFloorId(Number(val))
                  setSelectedTableId(null)
                }}
                placeholder="Selecciona el piso..."
                variant="rose"
              />
            </div>
          )}

          {/* Step 2: Select Single Table */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
              {floors.length > 1 ? "2. Selecciona la Mesa a Eliminar" : "Selecciona la Mesa a Eliminar"}
            </label>
            <CustomSelect
              options={floorTables.map((t) => ({
                value: t.id,
                label: `Mesa ${t.label} (${t.status === "libre" ? "Disponible" : "Ocupada"})`,
              }))}
              value={selectedTableId ?? ""}
              onChange={(val) => setSelectedTableId(val ? Number(val) : null)}
              placeholder={`-- Seleccionar Mesa (${floorTables.length} disponibles) --`}
              variant="rose"
            />
          </div>

          {/* Dynamic Warning Card */}
          {targetTable && (
            <div
              className={`p-3.5 rounded-2xl border flex items-start gap-3 transition-all ${
                isTableActive
                  ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200"
                  : "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200"
              }`}
            >
              {isTableActive ? (
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="text-xs space-y-1">
                <p className="font-extrabold">
                  {isTableActive
                    ? `No se puede eliminar la Mesa ${targetTable.label}`
                    : `¿Confirmas eliminar la Mesa ${targetTable.label}?`}
                </p>
                <p className="opacity-90">
                  {isTableActive
                    ? "La mesa se encuentra ocupada o con una comanda activa. Debes cobrar o liberar la mesa antes de eliminarla."
                    : "Esta acción borrará la mesa de manera permanente del plano. No se podrá deshacer."}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex gap-2.5 justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <Button
            type="button"
            onClick={handleDelete}
            disabled={!selectedTableId || isTableActive || isSubmitting}
            className="px-5 py-2.5 text-xs font-extrabold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-md shadow-rose-600/30 transition-all cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? "Eliminando..." : "Eliminar Mesa"}
          </Button>
        </div>
      </div>
    </div>
  )
}
