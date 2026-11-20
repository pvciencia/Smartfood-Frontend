"use client"

import React, { useState, useEffect } from "react"
import {
  X,
  User,
  CreditCard,
  Phone,
  Mail,
  Search,
  CheckCircle2,
  Users,
  AlertCircle,
  Building2,
  Sparkles,
  ArrowRight,
  Receipt,
  FileText,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { searchCustomersApi } from "@/app/dashboard/customers/api"
import { useAuth } from "@/app/auth/useAuth"
import { Customer, ReceiptType } from "@/types/table"
import { toast } from "sonner"

interface CustomerAssignDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (data: {
    dni: string
    name: string
    phone?: string
    email?: string
    receiptType: ReceiptType
  }) => void
  tableLabel: string
  initialData?: {
    dni?: string
    name?: string
    phone?: string
    email?: string
    receiptType?: ReceiptType
  }
  isEditMode?: boolean
  title?: string
  confirmButtonText?: string
}

export const CustomerAssignDialog: React.FC<CustomerAssignDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  tableLabel,
  initialData,
  isEditMode = false,
  title,
  confirmButtonText,
}) => {
  const { token } = useAuth()
  const [receiptType, setReceiptType] = useState<ReceiptType>("BOLETA")
  const [docType, setDocType] = useState<"DNI" | "RUC">("DNI")
  const [dni, setDni] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")

  const [suggestions, setSuggestions] = useState<Customer[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [searchTimeout, setSearchTimeout] = useState<any>(null)

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        const d = initialData.dni || ""
        const rType = initialData.receiptType || (d.length === 11 ? "FACTURA" : "BOLETA")
        setReceiptType(rType)
        setDocType(rType === "FACTURA" ? "RUC" : "DNI")
        setDni(d)
        setName(initialData.name || "")
        setPhone(initialData.phone || "")
        setEmail(initialData.email || "")
      } else {
        setReceiptType("BOLETA")
        setDocType("DNI")
        setDni("")
        setName("")
        setPhone("")
        setEmail("")
      }
      setSuggestions([])
      setShowSuggestions(false)
    }
  }, [isOpen, initialData])

  const handleSelectReceiptType = (type: ReceiptType) => {
    setReceiptType(type)
    if (type === "FACTURA") {
      setDocType("RUC")
      if (dni.length === 8) setDni("")
    } else if (type === "BOLETA") {
      setDocType("DNI")
      if (dni.length === 11) setDni("")
    } else {
      setDocType("DNI")
    }
  }

  // Live search for existing customers by DNI or Name
  const handleDniChange = (val: string) => {
    const clean = val.replace(/\D/g, "")
    const maxLen = docType === "RUC" ? 11 : 8
    const truncated = clean.slice(0, maxLen)
    setDni(truncated)

    if (token && truncated.length >= 2) {
      if (searchTimeout) clearTimeout(searchTimeout)
      const timeout = setTimeout(async () => {
        setIsSearching(true)
        const results = await searchCustomersApi(token, truncated)
        setSuggestions(results)
        setShowSuggestions(results.length > 0)
        setIsSearching(false)
      }, 250)
      setSearchTimeout(timeout)
    } else {
      setSuggestions([])
      setShowSuggestions(false)
    }
  }

  const handleSelectCustomer = (c: Customer) => {
    setDni(c.dni)
    const isRuc = c.dni.length === 11
    setDocType(isRuc ? "RUC" : "DNI")
    setReceiptType(isRuc ? "FACTURA" : "BOLETA")
    setName(c.name)
    setPhone(c.phone || "")
    setEmail(c.email || "")
    setShowSuggestions(false)
    toast.success(`Cliente seleccionado: ${c.name}`)
  }

  const handleQuickGeneric = () => {
    setReceiptType("NOTA")
    setDocType("DNI")
    setDni("00000000")
    setName("PÚBLICO GENERAL")
    setPhone("")
    setEmail("")
    setShowSuggestions(false)
    toast.info("Asignado: PÚBLICO GENERAL (Nota de Venta)")
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const cleanDni = dni.trim()
    const cleanName = name.trim()

    // Validations according to receipt type
    if (receiptType === "BOLETA") {
      if (!cleanDni) {
        toast.error("Ingresa el DNI del cliente (8 dígitos)")
        return
      }
      if (cleanDni !== "00000000" && cleanDni.length !== 8) {
        toast.error("El DNI debe tener exactamente 8 dígitos numéricos")
        return
      }
      if (!cleanName) {
        toast.error("Ingresa el Nombre del cliente para la Boleta")
        return
      }
    } else if (receiptType === "FACTURA") {
      if (!cleanDni || cleanDni.length !== 11) {
        toast.error("El RUC debe tener exactamente 11 dígitos numéricos")
        return
      }
      if (!cleanName) {
        toast.error("Ingresa la Razón Social de la empresa para la Factura")
        return
      }
    } else {
      // NOTA DE VENTA
      if (!cleanName && !cleanDni) {
        onConfirm({
          dni: "00000000",
          name: "PÚBLICO GENERAL",
          phone: undefined,
          email: undefined,
          receiptType: "NOTA",
        })
        onClose()
        return
      }
    }

    onConfirm({
      dni: cleanDni || "00000000",
      name: cleanName || "PÚBLICO GENERAL",
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      receiptType,
    })
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative overflow-hidden">
        {/* Top Accent Header */}
        <div className="flex items-start justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300 mb-1.5">
              <Sparkles className="w-3 h-3 text-[#F39200]" />
              Identificación y Comprobante de Pago
            </div>
            <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
              {title || (isEditMode ? "Modificar Comprobante" : "Datos para Cobro")} · {tableLabel}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5 font-medium">
              Selecciona el comprobante a emitir y registra al cliente para el cobro.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Selector de Tipo de Comprobante */}
        <div className="mt-4">
          <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block mb-2">
            Tipo de Comprobante a Emitir:
          </label>
          <div className="grid grid-cols-3 gap-2">
            {/* Boleta */}
            <button
              type="button"
              onClick={() => handleSelectReceiptType("BOLETA")}
              className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                receiptType === "BOLETA"
                  ? "border-[#F39200] bg-[#F39200]/10 text-zinc-900 dark:text-zinc-100 shadow-sm"
                  : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <div className="flex items-center justify-between">
                <FileText className={`w-4 h-4 ${receiptType === "BOLETA" ? "text-[#F39200]" : "text-zinc-400"}`} />
                {receiptType === "BOLETA" && <CheckCircle2 className="w-3.5 h-3.5 text-[#F39200]" />}
              </div>
              <div className="mt-2">
                <span className="text-xs font-black block">Boleta</span>
                <span className="text-[10px] text-zinc-500 block leading-tight">DNI (8 dígitos)</span>
              </div>
            </button>

            {/* Factura */}
            <button
              type="button"
              onClick={() => handleSelectReceiptType("FACTURA")}
              className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                receiptType === "FACTURA"
                  ? "border-[#F39200] bg-[#F39200]/10 text-zinc-900 dark:text-zinc-100 shadow-sm"
                  : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <div className="flex items-center justify-between">
                <Building2 className={`w-4 h-4 ${receiptType === "FACTURA" ? "text-[#F39200]" : "text-zinc-400"}`} />
                {receiptType === "FACTURA" && <CheckCircle2 className="w-3.5 h-3.5 text-[#F39200]" />}
              </div>
              <div className="mt-2">
                <span className="text-xs font-black block">Factura</span>
                <span className="text-[10px] text-zinc-500 block leading-tight">RUC (Empresa)</span>
              </div>
            </button>

            {/* Nota de Venta */}
            <button
              type="button"
              onClick={() => handleSelectReceiptType("NOTA")}
              className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                receiptType === "NOTA"
                  ? "border-[#F39200] bg-[#F39200]/10 text-zinc-900 dark:text-zinc-100 shadow-sm"
                  : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <div className="flex items-center justify-between">
                <Receipt className={`w-4 h-4 ${receiptType === "NOTA" ? "text-[#F39200]" : "text-zinc-400"}`} />
                {receiptType === "NOTA" && <CheckCircle2 className="w-3.5 h-3.5 text-[#F39200]" />}
              </div>
              <div className="mt-2">
                <span className="text-xs font-black block">Nota de Venta</span>
                <span className="text-[10px] text-zinc-500 block leading-tight">Ticket interno</span>
              </div>
            </button>
          </div>
        </div>

        {/* Quick Action Button for Público General in Nota de Venta */}
        {receiptType === "NOTA" && (
          <div className="mt-3 p-2.5 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/60 rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-zinc-500" />
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                ¿Comprobante sin datos específicos?
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleQuickGeneric}
              className="text-xs font-bold rounded-xl h-7 px-3 border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200/50 cursor-pointer"
            >
              Usar Público General
            </Button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {/* Document Number (DNI / RUC) with Autocomplete */}
          <div className="relative">
            <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between mb-1.5">
              <span>{receiptType === "FACTURA" ? "RUC (11 dígitos):" : "DNI (8 dígitos):"}</span>
              <span className="text-[10px] text-zinc-400 font-normal">
                {dni.length}/{docType === "RUC" ? 11 : 8} dígitos
              </span>
            </label>
            <div className="relative">
              <CreditCard className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <Input
                type="text"
                inputMode="numeric"
                value={dni}
                onChange={(e) => handleDniChange(e.target.value)}
                placeholder={receiptType === "FACTURA" ? "20123456789" : "72345678"}
                className="pl-10 pr-10 rounded-2xl text-sm font-mono font-bold bg-[#FAF8F3] dark:bg-zinc-800/60 border-[#E5DFD3] dark:border-zinc-700"
                autoFocus
              />
              {isSearching && (
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-[#F39200] border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>

            {/* Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-xl z-20 overflow-hidden divide-y divide-zinc-100 dark:divide-zinc-700/50 max-h-48 overflow-y-auto">
                <div className="p-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400 bg-zinc-50 dark:bg-zinc-900/50">
                  Clientes encontrados en el sistema:
                </div>
                {suggestions.map((c) => (
                  <button
                    key={c.id || c.dni}
                    type="button"
                    onClick={() => handleSelectCustomer(c)}
                    className="w-full p-2.5 text-left hover:bg-amber-50/70 dark:hover:bg-amber-950/40 flex items-center justify-between text-xs transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="font-bold text-zinc-900 dark:text-zinc-100">{c.name}</p>
                      <p className="text-[11px] text-zinc-500 font-mono">
                        {c.dni.length === 11 ? "RUC: " : "DNI: "}
                        {c.dni}
                        {c.phone ? ` · Tel: ${c.phone}` : ""}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-[#F39200]">Seleccionar</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Customer Name / Company Name */}
          <div>
            <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block mb-1.5">
              {receiptType === "FACTURA" ? "Razón Social de la Empresa:" : "Nombres y Apellidos del Cliente:"}
            </label>
            <div className="relative">
              {receiptType === "FACTURA" ? (
                <Building2 className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              ) : (
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              )}
              <Input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={receiptType === "FACTURA" ? "INVERSIONES GASTRONÓMICAS S.A.C." : "Juan Carlos Pérez"}
                className="pl-10 rounded-2xl text-sm font-semibold bg-[#FAF8F3] dark:bg-zinc-800/60 border-[#E5DFD3] dark:border-zinc-700"
              />
            </div>
          </div>

          {/* Optional Phone & Email in a 2-col row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 block mb-1">
                Teléfono (Opcional):
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <Input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="987654321"
                  className="pl-9 rounded-2xl text-xs bg-[#FAF8F3] dark:bg-zinc-800/60 border-[#E5DFD3] dark:border-zinc-700"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 block mb-1">
                Correo Electrónico (Opcional):
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="cliente@ejemplo.com"
                  className="pl-9 rounded-2xl text-xs bg-[#FAF8F3] dark:bg-zinc-800/60 border-[#E5DFD3] dark:border-zinc-700"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-2xl text-xs font-bold border-zinc-300 dark:border-zinc-700"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-[#F39200] hover:bg-[#D97706] text-white font-extrabold text-xs rounded-2xl shadow-md shadow-[#F39200]/25 gap-2 px-5 py-2.5 cursor-pointer"
            >
              <span>{confirmButtonText || (isEditMode ? "Guardar Comprobante" : "Continuar al Pago")}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
