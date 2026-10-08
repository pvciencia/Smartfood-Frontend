import { z } from "zod"
import { lettersField, digitsField } from "../validation-rules"

export const assignWaiterSchema = z.object({
  waiterName: lettersField("Nombre del mozo", { min: 2, max: 40 }),
})

export type AssignWaiterFormValues = z.infer<typeof assignWaiterSchema>

export const createTableSchema = z.object({
  label: digitsField("Número de mesa", { min: 1, max: 4 }),
  floorId: z.number().min(1, "Debe seleccionar un piso válido"),
})

export type CreateTableFormValues = z.infer<typeof createTableSchema>

export const orderItemSchema = z.object({
  productId: z.string().nullable(),
  name: z.string().min(1, "El nombre del producto es obligatorio"),
  price: z.number().min(0, "El precio no puede ser negativo"),
  qty: z.number().int().min(1, "La cantidad mínima es 1"),
  notes: z.string().optional().default(""),
})

export type OrderItemFormValues = z.infer<typeof orderItemSchema>

export const paymentSchema = z.object({
  method: z.enum(["efectivo", "yape", "plin"]),
  received: z.number().optional(),
  reference: z.string().optional(),
})

export type PaymentFormValues = z.infer<typeof paymentSchema>
