"use client"

import React, { useState, useEffect, useMemo, useRef } from "react"
import {
  Boxes,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  Search,
  RefreshCw,
  Tag,
  Layers,
} from "lucide-react"
import { toast } from "sonner"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { useAuth } from "@/app/auth/useAuth"
import { getNextComboNameApi } from "@/app/dashboard/products/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface SelectedComboItem {
  productId: number
  name: string
  unitPrice: number
  quantity: number
}

interface ComboFormProps {
  onSuccess?: () => void
  onCancel?: () => void
  isModal?: boolean
  showHeader?: boolean
}

export const ComboForm: React.FC<ComboFormProps> = ({
  onSuccess,
  onCancel,
  isModal = false,
  showHeader = true,
}) => {
  const { token } = useAuth()
  const { products, createComboAsync } = useCatalog()

  // Form states
  const [comboName, setComboName] = useState("")
  const [items, setItems] = useState<SelectedComboItem[]>([])
  const [comboPrice, setComboPrice] = useState<string>("")
  const [isPriceManuallyEdited, setIsPriceManuallyEdited] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoadingNextName, setIsLoadingNextName] = useState(false)

  // Product search dropdown state
  const [productSearch, setProductSearch] = useState("")
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const searchDropdownRef = useRef<HTMLDivElement>(null)

  // Fetch next combo name from backend
  const fetchNextName = async () => {
    if (!token) return
    setIsLoadingNextName(true)
    try {
      const res = await getNextComboNameApi(token)
      if (res && res.name) {
        setComboName(res.name)
      }
    } catch (err) {
      console.warn("No se pudo obtener el nombre por defecto del combo:", err)
      if (!comboName) {
        setComboName("Combo")
      }
    } finally {
      setIsLoadingNextName(false)
    }
  }

  useEffect(() => {
    fetchNextName()
  }, [token])

  // Close product search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchDropdownRef.current &&
        !searchDropdownRef.current.contains(e.target as Node)
      ) {
        setIsSearchOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Filter products for dropdown
  const filteredProducts = useMemo(() => {
    // Only products with a valid numeric ID
    const validProducts = products.filter((p) => {
      const id = typeof p.id === "number" ? p.id : parseInt(String(p.id), 10)
      return !isNaN(id) && !p.isHidden
    })

    if (!productSearch.trim()) return validProducts

    const query = productSearch.toLowerCase().trim()
    return validProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        (p.category && p.category.toLowerCase().includes(query))
    )
  }, [products, productSearch])

  // Calculate regular total price
  const regularTotal = useMemo(() => {
    return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  }, [items])

  // Update combo price if not manually edited by user
  useEffect(() => {
    if (!isPriceManuallyEdited) {
      if (items.length > 0) {
        setComboPrice(regularTotal.toFixed(2))
      } else {
        setComboPrice("")
      }
    }
  }, [regularTotal, isPriceManuallyEdited, items.length])

  // Savings calculation
  const numericComboPrice = parseFloat(comboPrice) || 0
  const savings = regularTotal > 0 && numericComboPrice < regularTotal
    ? regularTotal - numericComboPrice
    : 0
  const discountPercent = regularTotal > 0 && savings > 0
    ? Math.round((savings / regularTotal) * 100)
    : 0

  // Item management
  const handleAddProduct = (product: any) => {
    const numId = typeof product.id === "number" ? product.id : parseInt(String(product.id), 10)
    if (isNaN(numId)) return

    const priceNum = typeof product.price === "number" ? product.price : parseFloat(String(product.price)) || 0

    setItems((prev) => {
      const existing = prev.find((item) => item.productId === numId)
      if (existing) {
        return prev.map((item) =>
          item.productId === numId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [
        ...prev,
        {
          productId: numId,
          name: product.name,
          unitPrice: priceNum,
          quantity: 1,
        },
      ]
    })

    setProductSearch("")
    setIsSearchOpen(false)
  }

  const handleUpdateQuantity = (productId: number, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId) {
            const nextQty = item.quantity + delta
            return nextQty > 0 ? { ...item, quantity: nextQty } : null
          }
          return item
        })
        .filter(Boolean) as SelectedComboItem[]
    )
  }

  const handleSetExactQuantity = (productId: number, qty: number) => {
    if (isNaN(qty) || qty < 1) qty = 1
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity: qty } : item
      )
    )
  }

  const handleRemoveItem = (productId: number) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId))
  }

  const handleResetPriceToRegular = () => {
    setIsPriceManuallyEdited(false)
    setComboPrice(regularTotal.toFixed(2))
    toast.info("Precio del combo sincronizado con el precio regular")
  }

  // Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!comboName.trim()) {
      toast.error("Ingresa el nombre del combo.")
      return
    }

    if (items.length === 0) {
      toast.error("Agrega al menos un producto al combo.")
      return
    }

    const priceNum = parseFloat(comboPrice)
    if (isNaN(priceNum) || priceNum < 0) {
      toast.error("Ingresa un precio válido para el combo (mayor o igual a 0).")
      return
    }

    if (!token) {
      toast.error("No tienes una sesión activa.")
      return
    }

    setIsSubmitting(true)
    try {
      const payload = {
        name: comboName.trim(),
        price: priceNum,
        items: items.map((it) => ({
          productId: it.productId,
          quantity: it.quantity,
        })),
      }

      await createComboAsync(token, payload)
      toast.success(`¡Combo "${comboName.trim()}" registrado con éxito!`)

      // Reset form
      setItems([])
      setComboPrice("")
      setIsPriceManuallyEdited(false)
      fetchNextName()
      onSuccess?.()
    } catch (err: any) {
      toast.error(err.message || "Error al registrar el combo.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const containerClasses = isModal
    ? "p-6 space-y-5"
    : "bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl p-6 space-y-5 shadow-xs"

  return (
    <div className={containerClasses}>
      {/* Header */}
      {showHeader && (
        <div className="border-b border-[#E5DFD3] dark:border-zinc-800 pb-3 flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="text-base font-extrabold text-[#1A1A1A] dark:text-zinc-100 flex items-center gap-2">
              <Boxes className="w-5 h-5 text-[#874800] dark:text-[#F39200]" />
              Registrar Combo
            </h2>
            <p className="text-xs text-zinc-500 font-medium">
              Agrupa varios productos en un paquete con precio promocional
            </p>
          </div>
          <button
            type="button"
            onClick={fetchNextName}
            disabled={isLoadingNextName}
            title="Obtener siguiente nombre sugerido"
            className="p-1.5 rounded-xl border border-[#E5DFD3] dark:border-zinc-700 text-zinc-500 hover:text-[#874800] dark:hover:text-[#F39200] hover:bg-[#ECE8DE] dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingNextName ? "animate-spin text-[#874800]" : ""}`} />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Combo Name */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Nombre del Combo
            </Label>
            {isLoadingNextName && (
              <span className="text-[10px] text-[#874800] dark:text-[#F39200] font-medium animate-pulse">
                Consultando nombre...
              </span>
            )}
          </div>
          <Input
            type="text"
            placeholder="Ej. Combo Familiar 1"
            value={comboName}
            onChange={(e) => setComboName(e.target.value)}
            className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 rounded-xl border-[#E5DFD3]"
          />
        </div>

        {/* Product Selector / Search */}
        <div className="space-y-1.5" ref={searchDropdownRef}>
          <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
            Agregar Productos al Combo
          </Label>
          <div className="relative">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                placeholder="Buscar plato o bebida..."
                value={productSearch}
                onFocus={() => setIsSearchOpen(true)}
                onChange={(e) => {
                  setProductSearch(e.target.value)
                  setIsSearchOpen(true)
                }}
                className="pl-9 bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 rounded-xl border-[#E5DFD3]"
              />
            </div>

            {/* Dropdown list of available products */}
            {isSearchOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-2xl shadow-xl max-h-52 overflow-y-auto p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-100 scrollbar-thin">
                {filteredProducts.length === 0 ? (
                  <div className="px-3 py-3 text-center text-xs text-zinc-400 font-medium">
                    No se encontraron productos
                  </div>
                ) : (
                  filteredProducts.map((p) => {
                    const isAlreadyAdded = items.some((i) => i.productId === Number(p.id))
                    return (
                      <button
                        key={String(p.id)}
                        type="button"
                        onClick={() => handleAddProduct(p)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer text-left ${
                          isAlreadyAdded
                            ? "bg-[#F39200]/15 dark:bg-[#F39200]/25 text-[#874800] dark:text-[#F39200]"
                            : "text-zinc-700 dark:text-zinc-300 hover:bg-[#ECE8DE] dark:hover:bg-zinc-800/80"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-bold truncate">{p.name}</p>
                          <p className="text-[10px] text-zinc-400 truncate">{p.category}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-bold text-[#1A1A1A] dark:text-zinc-100">
                            S/ {(typeof p.price === "number" ? p.price : parseFloat(p.price) || 0).toFixed(2)}
                          </span>
                          <span className="p-1 rounded-lg bg-[#ECE8DE] dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300">
                            <Plus className="w-3 h-3" />
                          </span>
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Selected Items List */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#874800] dark:text-[#F39200]" />
              Contenido del Combo ({items.length})
            </Label>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setItems([])}
                className="text-[11px] text-red-500 hover:text-red-600 font-semibold cursor-pointer"
              >
                Limpiar lista
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="border border-dashed border-[#E5DFD3] dark:border-zinc-800 rounded-2xl p-4 text-center bg-zinc-50/50 dark:bg-zinc-800/20">
              <p className="text-xs text-zinc-400 font-medium">
                Usa el buscador arriba para añadir platos y bebidas al combo
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
              {items.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#E5DFD3] dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#1A1A1A] dark:text-zinc-200 truncate">
                      {item.name}
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      S/ {item.unitPrice.toFixed(2)} c/u &bull; Subtotal: S/ {(item.unitPrice * item.quantity).toFixed(2)}
                    </p>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdateQuantity(item.productId, -1)}
                      className="w-6 h-6 rounded-lg border border-[#E5DFD3] dark:border-zinc-700 bg-white dark:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-[#ECE8DE] dark:hover:bg-zinc-700 transition cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) =>
                        handleSetExactQuantity(item.productId, parseInt(e.target.value, 10))
                      }
                      className="w-8 text-center font-bold text-xs bg-transparent border-0 focus:outline-none text-zinc-900 dark:text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdateQuantity(item.productId, 1)}
                      className="w-6 h-6 rounded-lg border border-[#E5DFD3] dark:border-zinc-700 bg-white dark:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-[#ECE8DE] dark:hover:bg-zinc-700 transition cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Delete Item Button */}
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.productId)}
                    className="p-1 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer shrink-0"
                    title="Quitar del combo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pricing Summary & Combo Price */}
        <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-[#E5DFD3] dark:border-zinc-800 space-y-3">
          {/* Regular Sum Display */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 font-medium flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              Suma precio regular:
            </span>
            <span className="font-extrabold text-[#1A1A1A] dark:text-zinc-200">
              S/ {regularTotal.toFixed(2)}
            </span>
          </div>

          {/* Combo Price Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Precio del Combo (S/)
              </Label>
              {isPriceManuallyEdited && (
                <button
                  type="button"
                  onClick={handleResetPriceToRegular}
                  className="text-[10px] text-[#874800] dark:text-[#F39200] font-bold hover:underline cursor-pointer"
                >
                  Usar precio regular
                </button>
              )}
            </div>
            <Input
              type="number"
              step="0.50"
              min="0"
              placeholder="0.00"
              value={comboPrice}
              onChange={(e) => {
                setComboPrice(e.target.value)
                setIsPriceManuallyEdited(true)
              }}
              className="bg-white dark:bg-zinc-900 text-xs py-2.5 rounded-xl font-bold text-zinc-900 dark:text-zinc-100 border-[#E5DFD3]"
            />
          </div>

          {/* Savings Badge */}
          {savings > 0 && (
            <div className="flex items-center justify-between p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs animate-in fade-in duration-150">
              <span className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400" />
                Ahorro del cliente:
              </span>
              <span className="font-black">
                S/ {savings.toFixed(2)} ({discountPercent}% dcto)
              </span>
            </div>
          )}
        </div>

        {/* Submit & Cancel Buttons */}
        <div className="flex items-center gap-2 pt-2">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1 py-3 text-xs font-bold rounded-xl cursor-pointer"
            >
              Cancelar
            </Button>
          )}
          <Button
            type="submit"
            disabled={isSubmitting || items.length === 0}
            className={`${
              onCancel ? "flex-1" : "w-full"
            } bg-[#874800] hover:bg-[#6e3b00] text-white font-extrabold text-xs py-3 rounded-xl gap-2 shadow-md shadow-[#874800]/20 cursor-pointer disabled:opacity-50`}
          >
            <Boxes className="w-4 h-4" />
            <span>{isSubmitting ? "Guardando Combo..." : "Registrar Combo"}</span>
          </Button>
        </div>
      </form>
    </div>
  )
}
