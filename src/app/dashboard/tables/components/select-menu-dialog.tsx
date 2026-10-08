"use client"

import React, { useState, useEffect } from "react"
import {
  UtensilsCrossed,
  Check,
  Plus,
  Minus,
  Sun,
  Moon,
  AlertCircle,
  FileText,
  Sparkles,
} from "lucide-react"
import { Product } from "@/types/table"
import { Dialog, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface SelectMenuDialogProps {
  isOpen: boolean
  onClose: () => void
  menuPrice: number
  products: Product[]
  onAddMenu: (payload: {
    entry: Product
    fondo: Product
    qty: number
    notes?: string
    price: number
  }) => void
}

export const SelectMenuDialog: React.FC<SelectMenuDialogProps> = ({
  isOpen,
  onClose,
  menuPrice,
  products,
  onAddMenu,
}) => {
  const [selectedEntry, setSelectedEntry] = useState<Product | null>(null)
  const [selectedFondo, setSelectedFondo] = useState<Product | null>(null)
  const [qty, setQty] = useState<number>(1)
  const [notes, setNotes] = useState<string>("")
  const [showNotes, setShowNotes] = useState<boolean>(false)

  // Calculate Peru Time (UTC-5 / America/Lima)
  const getPeruHour = () => {
    try {
      const peruDateStr = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Lima",
        hour: "numeric",
        hour12: false,
      }).format(new Date())
      return parseInt(peruDateStr, 10)
    } catch {
      return (new Date().getUTCHours() - 5 + 24) % 24
    }
  }

  const peruHour = getPeruHour()
  const isLunchTime = peruHour < 17 // 00:00 - 16:59 -> Almuerzo, >= 17:00 -> Cena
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

  // Filter available daily specials for current shift (must have star isDailySpecial === true)
  const dailySpecials = products.filter((p) => {
    if (!p.isDailySpecial) return false
    const s = (p.dailyShift || "ambos").toLowerCase()
    const isAlmuerzo = s === "almuerzo" || s === "lunch"
    const isCena = s === "cena" || s === "dinner"
    const isAmbos = s === "ambos" || s === "both" || (!isAlmuerzo && !isCena)

    if (isLunchTime) {
      return isAlmuerzo || isAmbos
    } else {
      return isCena || isAmbos
    }
  })

  const availableEntries = dailySpecials.filter((p) => {
    const catName = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    return isEntradaCategory(catName) || p.dishType === "ENTRADA"
  })

  const availableFondos = dailySpecials.filter((p) => {
    const catName = typeof p.category === "string" ? p.category : (p.category as any)?.name || ""
    return isPlatoDelDiaCategory(catName) || p.dishType === "FONDO" || (!p.dishType && p.isDailySpecial)
  })

  useEffect(() => {
    if (isOpen) {
      setSelectedEntry(null)
      setSelectedFondo(null)
      setQty(1)
      setNotes("")
      setShowNotes(false)
    }
  }, [isOpen])

  const handleConfirm = () => {
    if (!selectedEntry || !selectedFondo) return

    onAddMenu({
      entry: selectedEntry,
      fondo: selectedFondo,
      qty,
      notes: notes.trim() || undefined,
      price: menuPrice,
    })

    onClose()
  }

  const totalCalculated = menuPrice * qty
  const isComplete = !!selectedEntry && !!selectedFondo

  return (
    <Dialog isOpen={isOpen} onClose={onClose} className="max-w-2xl">
      <DialogHeader
        title="Armar Menú del Día"
        description="Selecciona una Entrada y un Plato del Día para completar el Menú"
        onClose={onClose}
      />

      <div className="p-5 sm:p-6 space-y-6 max-h-[80vh] overflow-y-auto">
        {/* Header Shift & Price Badge */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-purple-50 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-900/60 rounded-2xl">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-purple-600 text-white rounded-xl shadow-xs">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm text-purple-950 dark:text-purple-100">
                  Menú Completo
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-white dark:bg-zinc-900 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                  {isLunchTime ? (
                    <>
                      <Sun className="w-3 h-3 text-amber-500" />
                      Almuerzo
                    </>
                  ) : (
                    <>
                      <Moon className="w-3 h-3 text-indigo-400" />
                      Cena
                    </>
                  )}
                </span>
              </div>
              <p className="text-xs text-purple-700/80 dark:text-purple-300 font-medium">
                1 Entrada + 1 Plato de Fondo incluidos
              </p>
            </div>
          </div>

          <div className="text-right sm:text-right w-full sm:w-auto border-t sm:border-t-0 pt-2 sm:pt-0 border-purple-200/60">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400 block">
              Precio Unitario
            </span>
            <span className="text-xl font-black text-purple-700 dark:text-purple-300">
              S/ {menuPrice.toFixed(2)}
            </span>
          </div>
        </div>

        {/* STEP 1: Elegir Entrada */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-amber-500 text-white font-black text-xs flex items-center justify-center shadow-xs">
                1
              </span>
              <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                Elegir Entrada
              </h3>
            </div>
            {selectedEntry && (
              <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-xl border border-emerald-200 dark:border-emerald-900">
                <Check className="w-3.5 h-3.5" />
                {selectedEntry.name}
              </span>
            )}
          </div>

          {availableEntries.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {availableEntries.map((entry) => {
                const isSelected = selectedEntry?.id === entry.id
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedEntry(entry)}
                    className={`p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      isSelected
                        ? "border-amber-500 bg-amber-500/10 text-zinc-900 dark:text-zinc-100 ring-2 ring-amber-500/30 shadow-xs"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-amber-300 hover:bg-amber-50/30 text-zinc-700 dark:text-zinc-300"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                          isSelected
                            ? "bg-amber-500 border-amber-500 text-white shadow-2xs"
                            : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span className="font-bold text-xs">{entry.name}</span>
                    </div>
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 rounded-md">
                      Entrada
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-dashed border-amber-200 dark:border-amber-900/60 flex items-center gap-3 text-amber-800 dark:text-amber-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>No hay Entradas registradas para el turno de hoy ({isLunchTime ? "Almuerzo" : "Cena"}).</span>
            </div>
          )}
        </div>

        {/* STEP 2: Elegir Plato de Fondo */}
        <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-purple-600 text-white font-black text-xs flex items-center justify-center shadow-xs">
                2
              </span>
              <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                Elegir Plato de Fondo
              </h3>
            </div>
            {selectedFondo && (
              <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-xl border border-emerald-200 dark:border-emerald-900">
                <Check className="w-3.5 h-3.5" />
                {selectedFondo.name}
              </span>
            )}
          </div>

          {availableFondos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {availableFondos.map((fondo) => {
                const isSelected = selectedFondo?.id === fondo.id
                return (
                  <button
                    key={fondo.id}
                    type="button"
                    onClick={() => setSelectedFondo(fondo)}
                    className={`p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      isSelected
                        ? "border-purple-600 bg-purple-600/10 text-zinc-900 dark:text-zinc-100 ring-2 ring-purple-600/30 shadow-xs"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-purple-300 hover:bg-purple-50/30 text-zinc-700 dark:text-zinc-300"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                          isSelected
                            ? "bg-purple-600 border-purple-600 text-white shadow-2xs"
                            : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span className="font-bold text-xs">{fondo.name}</span>
                    </div>
                    <span className="text-[10px] font-bold text-purple-700 dark:text-purple-400 bg-purple-100 dark:bg-purple-950/80 px-2 py-0.5 rounded-md">
                      Fondo
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/20 border border-dashed border-purple-200 dark:border-purple-900/60 flex items-center gap-3 text-purple-800 dark:text-purple-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>No hay Platos de Fondo registrados para el turno de hoy ({isLunchTime ? "Almuerzo" : "Cena"}).</span>
            </div>
          )}
        </div>

        {/* Quantity and Optional Notes */}
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-zinc-700 dark:text-zinc-300">
              Cantidad de Menús
            </span>

            <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="w-8 h-8 rounded-xl bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 flex items-center justify-center font-black shadow-2xs hover:bg-zinc-50 cursor-pointer disabled:opacity-50"
                disabled={qty <= 1}
              >
                <Minus className="w-4 h-4" />
              </button>

              <span className="w-8 text-center text-sm font-black text-zinc-900 dark:text-zinc-100">
                {qty}
              </span>

              <button
                type="button"
                onClick={() => setQty(qty + 1)}
                className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black shadow-2xs hover:bg-purple-700 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Optional Note toggle */}
          <div>
            {!showNotes ? (
              <button
                type="button"
                onClick={() => setShowNotes(true)}
                className="text-xs text-purple-600 dark:text-purple-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                + Agregar nota o especificación para la cocina
              </button>
            ) : (
              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-bold text-zinc-500">
                  Nota para cocina (Opcional):
                </label>
                <Input
                  type="text"
                  placeholder="Ej: Entrada sin ensalada, fondo bien cocido..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="bg-white dark:bg-zinc-900 text-xs rounded-xl"
                  autoFocus
                />
              </div>
            )}
          </div>
        </div>

        {/* Summary Card */}
        <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 space-y-2 text-xs">
          <div className="flex items-center justify-between font-extrabold text-zinc-900 dark:text-zinc-100">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-600" />
              Resumen del Menú a Registrar:
            </span>
            <span className="text-purple-700 dark:text-purple-400 font-black text-sm">
              {qty}x Menú = S/ {totalCalculated.toFixed(2)}
            </span>
          </div>

          <div className="space-y-1 pl-5 text-zinc-600 dark:text-zinc-400 font-medium">
            <p className="flex items-center gap-1.5">
              <span className="text-amber-600 font-bold">• Entrada:</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {selectedEntry?.name || "Sin seleccionar"}
              </span>
            </p>
            <p className="flex items-center gap-1.5">
              <span className="text-purple-600 font-bold">• Plato de Fondo:</span>
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {selectedFondo?.name || "Sin seleccionar"}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Dialog Footer Actions */}
      <div className="px-6 py-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-800/30">
        <Button variant="outline" onClick={onClose} className="rounded-xl cursor-pointer">
          Cancelar
        </Button>

        <Button
          onClick={handleConfirm}
          disabled={!isComplete}
          className="bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl px-6 gap-2 shadow-md disabled:opacity-50 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          Agregar Menú — S/ {totalCalculated.toFixed(2)}
        </Button>
      </div>
    </Dialog>
  )
}
