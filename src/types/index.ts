export * from "./table"

export type Module = "mesas" | "carta" | "productos" | "caja" | "bodega"
export type DailyShift = "almuerzo" | "cena" | "ambos"

export interface Product {
  id: string | number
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
  hiddenInCarta?: boolean
  dateAvailable?: string
  availableDate?: string
  isSoldOut?: boolean
  isHidden?: boolean
  isCombo?: boolean
  items?: {
    id?: number
    productId: number
    productName?: string
    name?: string
    unitPrice?: number
    quantity: number
    subtotal?: number
  }[]
  regularPrice?: number
}

// Bodega types
export interface Insumo {
  id: string | number
  name: string
  unit: string
  categoryId?: number
  category: string
  stock: number
  minStock?: number
}

export interface PedidoLine {
  insumoId: string | number
  name: string
  unit: string
  qty: number
}

export interface Pedido {
  id: string | number
  lines: PedidoLine[]
  createdAt: Date
  status: "pendiente" | "enviado"
}
