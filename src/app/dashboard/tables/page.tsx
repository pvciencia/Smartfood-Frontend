"use client"

import React, { useEffect, useState } from "react"
import { Layers, Plus, X } from "lucide-react"
import { toast } from "sonner"
import { useTables } from "./useTables"
import { TableGrid } from "./components/table-grid"
import { DeleteTableDialog } from "./components/delete-table-dialog"
import { useAuth } from "@/app/auth/useAuth"
import { CustomSelect } from "@/components/ui/custom-select"

export default function TablesPage() {
  const { token } = useAuth()
  const {
    floors,
    tables,
    orders,
    selectedFloorId,
    setSelectedFloorId,
    addTable,
    deleteTable,
    addFloor,
    fetchData,
    addFloorAsync,
    addTableAsync,
    deleteTableAsync,
  } = useTables()

  useEffect(() => {
    if (token) {
      fetchData(token)
    }
  }, [token, fetchData])

  // Modal States
  const [isAddFloorOpen, setIsAddFloorOpen] = useState(false)
  const [newFloorName, setNewFloorName] = useState("")

  const [isAddTableOpen, setIsAddTableOpen] = useState(false)
  const [newTableLabel, setNewTableLabel] = useState("")
  const [targetFloorId, setTargetFloorId] = useState<number>(selectedFloorId)

  const [isDeleteTableOpen, setIsDeleteTableOpen] = useState(false)

  // Handle Floor Creation
  const handleCreateNewFloor = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFloorName.trim()) {
      toast.error("Ingresa un nombre para el nuevo piso")
      return
    }

    if (token) {
      const ok = await addFloorAsync(token, newFloorName.trim())
      if (ok) {
        toast.success(`Piso "${newFloorName.trim()}" creado exitosamente`)
        setNewFloorName("")
        setIsAddFloorOpen(false)
        return
      }
    }

    addFloor(newFloorName.trim())
    toast.success(`Piso "${newFloorName.trim()}" creado localmente`)
    setNewFloorName("")
    setIsAddFloorOpen(false)
  }

  // Handle Table Creation
  const handleCreateNewTable = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTableLabel.trim()) {
      toast.error("Ingresa el número o etiqueta de la mesa")
      return
    }
    const floorToUse = targetFloorId || selectedFloorId

    if (token && floorToUse) {
      const ok = await addTableAsync(token, newTableLabel.trim(), floorToUse)
      if (ok) {
        const floorObj = floors.find((f) => f.id === floorToUse)
        toast.success(`Mesa "${newTableLabel.trim()}" agregada en ${floorObj?.name || "el piso seleccionado"}`)
        setNewTableLabel("")
        setIsAddTableOpen(false)
        return
      }
    }

    addTable(newTableLabel.trim(), floorToUse)
    const floorObj = floors.find((f) => f.id === floorToUse)
    toast.success(`Mesa "${newTableLabel.trim()}" agregada localmente`)
    setNewTableLabel("")
    setIsAddTableOpen(false)
  }

  // Handle Table Deletion
  const handleDeleteTable = async (tableId: number) => {
    const tableObj = tables.find((t) => t.id === tableId)

    if (token) {
      const res = await deleteTableAsync(token, tableId)
      if (res.success) {
        toast.success(`Mesa "${tableObj?.label || tableId}" eliminada del sistema`)
        return
      } else {
        toast.error(res.error || "No se pudo eliminar la mesa")
        throw new Error(res.error)
      }
    }

    deleteTable(tableId)
    toast.success(`Mesa "${tableObj?.label || tableId}" eliminada localmente`)
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-100">
            Mesas del Salón
          </h1>
          <p className="hidden sm:block text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">
            Organiza tus mesas y gestiona las comandas del servicio en tiempo real.
          </p>
        </div>
      </div>

      {/* Table Grid Component */}
      <TableGrid
        floors={floors}
        tables={tables}
        orders={orders}
        selectedFloorId={selectedFloorId}
        onSelectFloor={setSelectedFloorId}
        onAddTableClick={() => {
          setTargetFloorId(selectedFloorId)
          setIsAddTableOpen(true)
        }}
        onAddFloorClick={() => setIsAddFloorOpen(true)}
        onDeleteTableClick={() => setIsDeleteTableOpen(true)}
      />

      {/* Modal: Delete Table */}
      <DeleteTableDialog
        isOpen={isDeleteTableOpen}
        floors={floors}
        tables={tables}
        defaultFloorId={selectedFloorId}
        onClose={() => setIsDeleteTableOpen(false)}
        onDeleteTable={handleDeleteTable}
      />

      {/* Modal: Crear Nuevo Piso */}
      {isAddFloorOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateNewFloor}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-3xl max-w-md w-full space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base">
                  Crear Nuevo Piso / Nivel
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddFloorOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                Nombre del Piso o Categoría
              </label>
              <input
                type="text"
                placeholder="Ej. Piso 2, Terraza, VIP..."
                value={newFloorName}
                onChange={(e) => setNewFloorName(e.target.value)}
                className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-purple-600 dark:focus:border-purple-500"
                autoFocus
              />
            </div>

            <div className="flex gap-2.5 justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsAddFloorOpen(false)}
                className="px-4 py-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white rounded-xl shadow-md shadow-purple-600/30 transition-all cursor-pointer"
              >
                Crear Piso
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Crear Nueva Mesa */}
      {isAddTableOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateNewTable}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-3xl max-w-md w-full space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/80 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                  <Plus className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-zinc-900 dark:text-zinc-100 text-base">
                  Agregar Nueva Mesa
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddTableOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Número / Identificador de Mesa
                </label>
                <input
                  type="text"
                  placeholder="Ej. Mesa 9, M-12, Barra 1..."
                  value={newTableLabel}
                  onChange={(e) => setNewTableLabel(e.target.value)}
                  className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-purple-600 dark:focus:border-purple-500"
                  autoFocus
                />
              </div>

              {floors.length > 1 && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Piso / Ubicación
                  </label>
                  <CustomSelect
                    options={floors.map((f) => ({
                      value: f.id,
                      label: f.name,
                    }))}
                    value={targetFloorId}
                    onChange={(val) => setTargetFloorId(Number(val))}
                    placeholder="Selecciona el piso..."
                    variant="purple"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-2.5 justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsAddTableOpen(false)}
                className="px-4 py-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white rounded-xl shadow-md shadow-purple-600/30 transition-all cursor-pointer"
              >
                Crear Mesa
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
