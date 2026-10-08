import { redirect } from "next/navigation"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default function CartaPage() {
  const timestamp = Date.now()
  redirect(`${API_URL}/menu/public/pdf?t=${timestamp}`)
}

