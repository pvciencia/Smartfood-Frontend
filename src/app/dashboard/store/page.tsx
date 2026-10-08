"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function StoreIndexPage() {
  const router = useRouter()

  useEffect(() => {
    router.replace("/dashboard/store/pos")
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center text-zinc-400 text-xs font-semibold">
      Redirigiendo al Punto de Venta de Bodega...
    </div>
  )
}
