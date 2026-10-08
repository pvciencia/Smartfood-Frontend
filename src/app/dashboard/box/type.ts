export interface BoxSummary {
  totalRevenue: number
  cashTotal: number
  yapeTotal: number
  plinTotal: number
  digitalTotal: number
  averagePerTable: number
  totalClosedOrders: number
}

export interface BoxComandaLine {
  id: string
  productId: number
  name: string
  price: number
  qty: number
  subtotal: number
  notes?: string
}

export interface BoxPaymentDetail {
  id?: number
  method: string
  reference?: string
  securityCode?: string
  operationDate?: string
  amount: number
  receivedAmount?: number
  changeAmount?: number
  cashierName?: string
  paidAt?: string
}

export interface BoxClosedComanda {
  id: string
  tableId: number
  tableLabel: string
  floorName: string
  waiter: string
  waiterId?: number
  cashierName?: string
  isGrouped?: boolean
  total: number
  closedAt: string
  payment?: {
    method: string
    reference?: string
    securityCode?: string
    operationDate?: string
    amount: number
    receivedAmount?: number
    changeAmount?: number
    paidAt?: string
  }
  payments?: BoxPaymentDetail[]
  lines: BoxComandaLine[]
}
