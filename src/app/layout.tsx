import type { Metadata } from "next"
import { Toaster } from "sonner"
import "./globals.css"

export const metadata: Metadata = {
  title: "FoodCore - POS & Restobar Management",
  description: "Sistema de gestión de punto de venta y restobar FoodCore",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="antialiased bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
      >
        {children}
        <Toaster position="top-right" richColors />
        <div id="thermal-print-root" className="hidden print:block font-mono text-xs"></div>
      </body>
    </html>
  )
}
