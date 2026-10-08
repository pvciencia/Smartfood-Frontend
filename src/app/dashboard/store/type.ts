export interface SupplyCategory {
  id: number
  name: string
  _count?: { supplies: number }
}

export interface Supply {
  id: number | string
  name: string
  unit: string
  categoryId?: number
  category: string
  stock: number
  minStock?: number
}

export interface CreateSupplyCategoryPayload {
  name: string
}

export interface CreateSupplyPayload {
  name: string
  unit: string
  categoryId: number
  stock: number
  minStock?: number
}

export interface UpdateStockPayload {
  delta: number
}

export interface RestockSupplyPayload {
  amount: number
}
