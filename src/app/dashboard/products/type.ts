export type DailyShift = "almuerzo" | "cena" | "ambos"

export interface ProductCategory {
  id: number
  name: string
  isDishCategory?: boolean
  isBodega?: boolean
  _count?: { products: number }
}

export interface ComboItemProduct {
  id?: number
  productId: number
  productName?: string
  name?: string
  unitPrice?: number
  quantity: number
  subtotal?: number
}

export interface Product {
  id: number | string
  name: string
  price: number
  categoryId?: number
  category: string
  isDailySpecial?: boolean
  isDailyExtra?: boolean
  dailyShift?: DailyShift
  dishType?: "ENTRADA" | "FONDO"
  isDishCategory?: boolean
  isBodega?: boolean
  stock?: number
  isSoldOut?: boolean
  isHidden?: boolean
  hiddenInCarta?: boolean
  isCombo?: boolean
  items?: ComboItemProduct[]
  regularPrice?: number
}

export interface CreateProductCategoryPayload {
  name: string
  isDishCategory?: boolean
  isBodega?: boolean
}

export interface CreateProductPayload {
  name: string
  price: number
  categoryId: number
  isDailySpecial?: boolean
  dailyShift?: string
  dishType?: "ENTRADA" | "FONDO"
  stock?: number
}

export interface ComboItemPayload {
  productId: number
  quantity: number
}

export interface UpdateProductPayload {
  name?: string
  price?: number
  categoryId?: number
  isDailySpecial?: boolean
  dailyShift?: string
  dishType?: "ENTRADA" | "FONDO"
  stock?: number
  isCombo?: boolean
  items?: ComboItemPayload[]
}

export interface CreateComboPayload {
  name: string
  price: number
  categoryId?: number
  items: ComboItemPayload[]
}

export interface NextComboNameResponse {
  name: string
}

