import type { Metadata } from "next"
import { Plus_Jakarta_Sans } from "next/font/google"
import { Toaster } from "sonner"
import "./globals.css"

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
})

export const metadata: Metadata = {
  title: "SmartFood - POS & Restobar Management",
  description: "Sistema de gestión de punto de venta y restobar SmartFood",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" suppressHydrationWarning className={plusJakartaSans.variable}>
      <body
        suppressHydrationWarning
        className={`${plusJakartaSans.className} antialiased bg-background text-foreground selection:bg-primary/20 selection:text-primary-dark`}
      >
        {children}
        <Toaster position="top-right" richColors />
        <div id="thermal-print-root" className="hidden print:block font-mono text-xs"></div>
      </body>
    </html>
  )
}
