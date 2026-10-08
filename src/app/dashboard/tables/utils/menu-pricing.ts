export interface ProductInfo {
  id: number | string
  name: string
  price: number
  category?: string
  dishType?: "ENTRADA" | "FONDO"
  isDishCategory?: boolean
  isCombo?: boolean
  isDailyExtra?: boolean
  isDailySpecial?: boolean
}

export interface CalculatedOrderLine {
  id: string
  productId: number | string | null
  name: string
  price: number
  regularPrice: number
  qty: number
  notes?: string
  isMenuPair?: boolean
  isEntry?: boolean
  isFondo?: boolean
  isExtra?: boolean
  category?: string
  dishType?: "ENTRADA" | "FONDO"
  isDishCategory?: boolean
  isCombo?: boolean
  isDailyExtra?: boolean
  isDailySpecial?: boolean
  matchedQty: number
  unmatchedQty: number
  subtotal: number
}

export interface PricingResult {
  lines: CalculatedOrderLine[]
  totalMenus: number
  subtotalDraft: number
}

export const normalizeCatName = (name: string): string => {
  return (name || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
}

export const isEntradaCategory = (name: string): boolean => {
  const n = normalizeCatName(name)
  return n.includes("entrada")
}

export const isPlatoDelDiaCategory = (name: string, isDishCat = false): boolean => {
  if (isDishCat) return true
  const n = normalizeCatName(name)
  return (
    (n.includes("plato") && (n.includes("dia") || n.includes("fondo"))) ||
    n === "menu" ||
    n === "platos del dia" ||
    n === "plato del dia"
  )
}

/**
 * Calcula los precios de una ronda aplicando la regla 1 a 1 de Menú del Día:
 * 1 Entrada + 1 Plato del Día = dailyMenuPrice.
 * Los platos en modo Extra (isDailyExtra) NO entran en menú ni se emparejan con entradas.
 * Los sobrantes se cobran a su precio regular individual.
 */
export function calculateRoundPricing(
  draftLines: Array<{
    id?: string
    productId: number | string | null
    name: string
    price?: number
    regularPrice?: number
    qty: number
    notes?: string
    category?: string
    dishType?: "ENTRADA" | "FONDO"
    isDishCategory?: boolean
    isCombo?: boolean
    isDailyExtra?: boolean
    isDailySpecial?: boolean
  }>,
  catalogProducts: ProductInfo[] = [],
  dailyMenuPrice: number = 15.0
): PricingResult {
  // Enriquecer cada línea con la información de su categoría y precio regular del catálogo
  const enrichedLines = draftLines.map((line) => {
    const prod = catalogProducts.find(
      (p) => String(p.id) === String(line.productId)
    )

    const catName = line.category || prod?.category || ""
    const dishType = line.dishType || prod?.dishType
    const isDishCat = Boolean(line.isDishCategory ?? prod?.isDishCategory)
    const isCombo = Boolean(line.isCombo ?? prod?.isCombo)
    const isExtra = Boolean(line.isDailyExtra ?? prod?.isDailyExtra)
    const regularPrice =
      typeof line.regularPrice === "number"
        ? line.regularPrice
        : typeof prod?.price === "number"
        ? (isExtra ? 15.0 : prod.price)
        : typeof line.price === "number"
        ? line.price
        : isExtra
        ? 15.0
        : 0

    const isEntry = !isCombo && !isExtra && (dishType === "ENTRADA" || isEntradaCategory(catName))
    const isFondo =
      !isCombo &&
      !isExtra &&
      !isEntry &&
      (dishType === "FONDO" || isPlatoDelDiaCategory(catName, isDishCat))

    return {
      ...line,
      id: line.id || String(line.productId),
      regularPrice,
      isEntry,
      isFondo,
      isExtra,
    }
  })

  // Contar totales de Fondos y Entradas
  const totalFondos = enrichedLines
    .filter((l) => l.isFondo)
    .reduce((sum, l) => sum + l.qty, 0)

  const totalEntries = enrichedLines
    .filter((l) => l.isEntry)
    .reduce((sum, l) => sum + l.qty, 0)

  // Cantidad de menús completos formados
  const totalMenus = Math.min(totalFondos, totalEntries)

  let remainingFondoMenus = totalMenus
  let remainingEntryMenus = totalMenus

  let subtotalDraft = 0

  const calculatedLines: CalculatedOrderLine[] = enrichedLines.map((line) => {
    let matchedQty = 0
    let unmatchedQty = line.qty
    let subtotal = 0
    let unitPrice = line.regularPrice
    let isMenuPair = false

    if (line.isFondo && remainingFondoMenus > 0) {
      matchedQty = Math.min(line.qty, remainingFondoMenus)
      unmatchedQty = line.qty - matchedQty
      remainingFondoMenus -= matchedQty
      isMenuPair = matchedQty > 0

      // El plato del día emparejado cobra el precio del menú
      subtotal = matchedQty * dailyMenuPrice + unmatchedQty * line.regularPrice
      unitPrice = line.qty > 0 ? subtotal / line.qty : dailyMenuPrice
    } else if (line.isEntry && remainingEntryMenus > 0) {
      matchedQty = Math.min(line.qty, remainingEntryMenus)
      unmatchedQty = line.qty - matchedQty
      remainingEntryMenus -= matchedQty
      isMenuPair = matchedQty > 0

      // La entrada emparejada cobra S/ 0.00 (incluida en el menú)
      subtotal = matchedQty * 0.0 + unmatchedQty * line.regularPrice
      unitPrice = line.qty > 0 ? subtotal / line.qty : 0
    } else {
      // Ítems regulares o sobrantes sin pareja
      subtotal = line.qty * line.regularPrice
      unitPrice = line.regularPrice
    }

    subtotalDraft += subtotal

    return {
      id: line.id,
      productId: line.productId,
      name: line.name,
      price: unitPrice,
      regularPrice: line.regularPrice,
      qty: line.qty,
      notes: line.notes,
      isMenuPair,
      isEntry: line.isEntry,
      isFondo: line.isFondo,
      isExtra: line.isExtra,
      category: line.category,
      dishType: line.dishType,
      isDishCategory: line.isDishCategory,
      isCombo: line.isCombo,
      isDailyExtra: line.isDailyExtra,
      isDailySpecial: line.isDailySpecial,
      matchedQty,
      unmatchedQty,
      subtotal,
    }
  })

  return {
    lines: calculatedLines,
    totalMenus,
    subtotalDraft,
  }
}
