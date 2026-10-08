import {
  TableStatus,
  Floor,
  Table,
  OrderLine,
  Round as OrderRound,
  TableOrder,
  TableHistoryItem,
  PaymentDetailItem,
} from "@/types/table"

export type { TableStatus, Floor, Table, OrderLine, OrderRound, TableOrder, TableHistoryItem, PaymentDetailItem }

export interface CreateFloorPayload {
  name: string
}

export interface CreateTablePayload {
  label: string
  floorId: number
}

export interface CreateRoundPayload {
  lines: {
    productId: number
    productName: string
    quantity: number
    price: number
    notes?: string
  }[]
}

export interface CloseTablePayload {
  method?: string
  reference?: string
  securityCode?: string
  operationDate?: string
  amount?: number
  receivedAmount?: number
  changeAmount?: number
  payments?: PaymentDetailItem[]
  lines?: {
    productId?: number
    productName: string
    unitPrice: number
    quantity: number
    notes?: string
  }[]
}
