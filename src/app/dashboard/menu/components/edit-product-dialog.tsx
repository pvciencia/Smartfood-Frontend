"use client"

import React, { useState, useEffect, useMemo, useRef } from "react"
import { Product, DailyShift } from "@/types"
import { Dialog, DialogHeader } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { CustomSelect } from "@/components/ui/custom-select"
import {
  Boxes,
  Plus,
  Minus,
  Trash2,
  Search,
  Soup,
  Utensils,
  Sparkles,
  Sun,
  Moon,
  Tag,
  Package,
} from "lucide-react"

interface EditProductDialogProps {
  product: Product | null
  isOpen: boolean
  onClose: () => void
  onSave: (updated: Product) => void
}

interface EditableComboItem {
  productId: number
  name: string
  unitPrice: number
  quantity: number
}

export const EditProductDialog: React.FC<EditProductDialogProps> = ({
  product,
  isOpen,
  onClose,
  onSave,
}) => {
  const { categoryEntities, products } = useCatalog()

  const [name, setName] = useState("")
  const [price, setPrice] = useState("")
  const [selectedCategoryName, setSelectedCategoryName] = useState("")
  const [dishType, setDishType] = useState<"ENTRADA" | "FONDO">("FONDO")
  const [dailyShift, setDailyShift] = useState<DailyShift>("almuerzo")
  const [stock, setStock] = useState("0")

  // Combo Editing States
  const [comboItems, setComboItems] = useState<EditableComboItem[]>([])
  const [productSearch, setProductSearch] = useState("")
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const searchDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (product) {
      setName(product.name || "")
      setPrice(product.price !== undefined ? String(product.price) : "0.00")
      const catName =
        typeof product.category === "string"
          ? product.category
          : (product.category as any)?.name || ""
      setSelectedCategoryName(catName)
      setDishType(product.dishType === "ENTRADA" ? "ENTRADA" : "FONDO")
      const rawShift = product.dailyShift ? String(product.dailyShift).toLowerCase() : "almuerzo"
      if (rawShift === "cena" || rawShift === "dinner") setDailyShift("cena")
      else if (rawShift === "ambos" || rawShift === "both") setDailyShift("ambos")
      else setDailyShift("almuerzo")

      setStock(product.stock !== undefined ? String(product.stock) : "0")

      // Initialize combo items if it is a combo
      if (product.isCombo) {
        if (product.items && product.items.length > 0) {
          const mapped: EditableComboItem[] = product.items.map((i) => {
            const found = products.find((p) => String(p.id) === String(i.productId))
            return {
              productId: Number(i.productId),
              name: i.productName || i.name || found?.name || `Producto #${i.productId}`,
              unitPrice: Number(i.unitPrice ?? found?.price ?? 0),
              quantity: Number(i.quantity || 1),
            }
          })
          setComboItems(mapped)
        } else {
          setComboItems([])
        }
      }
    }
  }, [product, products])

  // Close search dropdown on click outside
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

  // Filter products for adding to combo
  const filteredProducts = useMemo(() => {
    const valid = products.filter((p) => {
      const id = typeof p.id === "number" ? p.id : parseInt(String(p.id), 10)
      return !isNaN(id) && !p.isCombo && !p.isHidden
    })
    if (!productSearch.trim()) return valid
    const query = productSearch.toLowerCase().trim()
    return valid.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        (p.category && p.category.toLowerCase().includes(query))
    )
  }, [products, productSearch])

  // Calculate regular sum of items
  const regularPrice = useMemo(() => {
    return comboItems.reduce((acc, curr) => acc + curr.unitPrice * curr.quantity, 0)
  }, [comboItems])

  const categoryOptions = useMemo(() => {
    return categoryEntities.map((c) => ({
      value: c.name,
      label: c.name,
    }))
  }, [categoryEntities])

  const currentCategoryEntity = categoryEntities.find(
    (c) => c.name.toLowerCase() === selectedCategoryName.toLowerCase()
  )
  const isDishCategory = Boolean(currentCategoryEntity?.isDishCategory || product?.isDailySpecial)

  const handleAddProductToCombo = (prod: Product) => {
    const prodId = typeof prod.id === "number" ? prod.id : parseInt(String(prod.id), 10)
    setComboItems((prev) => {
      const existing = prev.find((item) => item.productId === prodId)
      if (existing) {
        return prev.map((item) =>
          item.productId === prodId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [
        ...prev,
        {
          productId: prodId,
          name: prod.name,
          unitPrice: Number(prod.price) || 0,
          quantity: 1,
        },
      ]
    })
    setProductSearch("")
    setIsSearchOpen(false)
  }

  const handleUpdateQuantity = (productId: number, delta: number) => {
    setComboItems((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId) {
            const nextQty = item.quantity + delta
            return nextQty > 0 ? { ...item, quantity: nextQty } : null
          }
          return item
        })
        .filter(Boolean) as EditableComboItem[]
    )
  }

  const handleRemoveItem = (productId: number) => {
    setComboItems((prev) => prev.filter((item) => item.productId !== productId))
  }

  if (!product) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const numPrice = parseFloat(price)
    if (!name.trim() || isNaN(numPrice) || numPrice < 0) return

    if (product.isCombo && comboItems.length === 0) {
      return
    }

    const matchedCat = categoryEntities.find(
      (c) => c.name.toLowerCase() === selectedCategoryName.toLowerCase()
    )
    const categoryId = matchedCat ? matchedCat.id : product.categoryId

    const stockNum = stock !== "" ? parseInt(stock, 10) : product.stock

    onSave({
      ...product,
      name: name.trim(),
      price: numPrice,
      categoryId,
      category: selectedCategoryName || product.category,
      dishType: isDishCategory ? dishType : undefined,
      dailyShift: product.isDailySpecial ? dailyShift : product.dailyShift,
      stock: !isNaN(stockNum as number) ? stockNum : 0,
      items: product.isCombo
        ? comboItems.map((i) => ({
            productId: i.productId,
            productName: i.name,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            subtotal: i.unitPrice * i.quantity,
          }))
        : undefined,
      regularPrice: product.isCombo ? regularPrice : undefined,
    })
    onClose()
  }

  return (
    <Dialog isOpen={isOpen} onClose={onClose} className={product.isCombo ? "max-w-lg" : "max-w-md"}>
      <DialogHeader
        title={product.isCombo ? "Editar Combo" : product.isDailySpecial ? "Editar Plato del Menú" : "Editar Producto"}
        description="Modifica los datos del producto o plato y guarda los cambios."
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
        {/* If it's a Combo, show info badge */}
        {product.isCombo && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#874800]/15 border border-[#874800]/30 text-[#874800] dark:text-[#F39200] text-xs font-bold">
            <Boxes className="w-4 h-4 text-[#874800] dark:text-[#F39200]" />
            <span>Edición de Combo</span>
          </div>
        )}

        {/* Product Name */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Nombre del Producto
          </Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del producto"
            required
            autoFocus
            className="border-[#E5DFD3]"
          />
        </div>

        {/* Category Selector */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-zinc-400" />
            Categoría
          </Label>
          <CustomSelect
            options={categoryOptions}
            value={selectedCategoryName}
            onChange={(val) => setSelectedCategoryName(val)}
            placeholder="Selecciona una categoría..."
          />
        </div>

        {/* Product Price and Stock */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Precio (S/)
            </Label>
            <Input
              type="number"
              step="0.50"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              required
              className="border-[#E5DFD3]"
            />
          </div>

          {!product.isCombo && (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-zinc-400" />
                Stock
              </Label>
              <Input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="0"
                className="border-[#E5DFD3]"
              />
            </div>
          )}
        </div>

        {/* Dish Type Selection for Daily Special / Dish Categories */}
        {isDishCategory && !product.isCombo && (
          <div className="space-y-3 pt-2 border-t border-[#E5DFD3] dark:border-zinc-800">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Tipo de Plato
              </Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDishType("ENTRADA")}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    dishType === "ENTRADA"
                      ? "bg-[#F39200]/15 border-[#F39200] text-[#874800] dark:text-[#F39200] shadow-xs"
                      : "border-[#E5DFD3] dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-[#ECE8DE] dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <Soup className="w-4 h-4 text-[#F39200]" />
                  Entrada
                </button>
                <button
                  type="button"
                  onClick={() => setDishType("FONDO")}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    dishType === "FONDO"
                      ? "bg-[#059669]/15 border-[#059669] text-[#059669] dark:text-emerald-300 shadow-xs"
                      : "border-[#E5DFD3] dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-[#ECE8DE] dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <Utensils className="w-4 h-4 text-[#059669]" />
                  Plato de Fondo
                </button>
              </div>
            </div>

            {/* Daily Shift Selection if it's a daily special */}
            {product.isDailySpecial && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Turno del Plato del Día
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setDailyShift("almuerzo")}
                    className={`p-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      dailyShift === "almuerzo"
                        ? "bg-[#F39200]/15 border-[#F39200] text-[#874800] dark:text-[#F39200] shadow-xs"
                        : "border-[#E5DFD3] dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-[#ECE8DE] dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5 text-[#F39200]" />
                    Almuerzo
                  </button>
                  <button
                    type="button"
                    onClick={() => setDailyShift("cena")}
                    className={`p-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      dailyShift === "cena"
                        ? "bg-[#F39200]/15 border-[#F39200] text-[#874800] dark:text-[#F39200] shadow-xs"
                        : "border-[#E5DFD3] dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-[#ECE8DE] dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5 text-zinc-500" />
                    Cena
                  </button>
                  <button
                    type="button"
                    onClick={() => setDailyShift("ambos")}
                    className={`p-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      dailyShift === "ambos"
                        ? "bg-[#F39200]/15 border-[#F39200] text-[#874800] dark:text-[#F39200] shadow-xs"
                        : "border-[#E5DFD3] dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-[#ECE8DE] dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#F39200]" />
                    Ambos
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= CONTENIDO DEL COMBO (SI ES COMBO) ================= */}
        {product.isCombo && (
          <div className="space-y-3 pt-2 border-t border-[#E5DFD3] dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                <Boxes className="w-4 h-4 text-[#874800] dark:text-[#F39200]" />
                Contenido del Combo ({comboItems.length} producto{comboItems.length === 1 ? "" : "s"})
              </Label>
              <span className="text-[11px] font-bold text-zinc-500">
                Precio regular: <strong className="text-zinc-800 dark:text-zinc-200">S/ {regularPrice.toFixed(2)}</strong>
              </span>
            </div>

            {/* List of current items in combo */}
            {comboItems.length === 0 ? (
              <div className="p-4 text-center border-2 border-dashed border-[#E5DFD3] dark:border-zinc-800 rounded-2xl text-xs text-zinc-400">
                El combo debe tener al menos un producto. Agrega productos abajo.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {comboItems.map((item) => (
                  <div
                    key={item.productId}
                    className="p-2.5 rounded-xl border border-[#E5DFD3] dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/60 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-xs text-zinc-900 dark:text-zinc-100 block truncate">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        S/ {item.unitPrice.toFixed(2)} c/u • Subtotal: S/ {(item.unitPrice * item.quantity).toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(item.productId, -1)}
                        className="w-6 h-6 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center justify-center hover:bg-[#ECE8DE] cursor-pointer text-xs"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-black">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(item.productId, 1)}
                        className="w-6 h-6 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center justify-center hover:bg-[#ECE8DE] cursor-pointer text-xs"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.productId)}
                        className="p-1 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer ml-1"
                        title="Quitar del combo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Search and add product dropdown */}
            <div className="relative pt-1" ref={searchDropdownRef}>
              <Label className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
                Agregar otro producto al combo:
              </Label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <Input
                  value={productSearch}
                  onChange={(e) => {
                    setProductSearch(e.target.value)
                    setIsSearchOpen(true)
                  }}
                  onFocus={() => setIsSearchOpen(true)}
                  placeholder="Buscar producto para agregar..."
                  className="pl-8 text-xs h-8 bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border-[#E5DFD3]"
                />
              </div>

              {isSearchOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-2xl shadow-xl z-50 p-1 max-h-48 overflow-y-auto">
                  {filteredProducts.length === 0 ? (
                    <div className="p-3 text-center text-xs text-zinc-400">
                      No se encontraron productos.
                    </div>
                  ) : (
                    filteredProducts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleAddProductToCombo(p)}
                        className="w-full flex items-center justify-between p-2 text-xs rounded-xl hover:bg-[#F8F5EE] dark:hover:bg-zinc-800 text-left cursor-pointer transition-colors"
                      >
                        <span className="font-bold text-[#1A1A1A] dark:text-zinc-100 truncate pr-2">
                          {p.name}
                        </span>
                        <span className="font-black text-[#874800] dark:text-[#F39200] shrink-0">
                          S/ {(Number(p.price) || 0).toFixed(2)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E5DFD3] dark:border-zinc-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} className="cursor-pointer border-[#E5DFD3]">
            Cancelar
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={product.isCombo && comboItems.length === 0}
            className="bg-[#F39200] hover:bg-[#D97706] text-white font-bold cursor-pointer"
          >
            Guardar Cambios
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
