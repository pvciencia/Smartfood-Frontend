import React from "react"
import { Metadata } from "next"
import { LoginForm } from "./components/LoginForm"
import { LoginHero } from "./components/LoginHero"

export const metadata: Metadata = {
  title: "Iniciar Sesión | SmartFood POS & Restaurant",
  description: "Accede al sistema de gestión gastronómica y punto de venta SmartFood.",
}

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-[#F8F5EE] dark:bg-[#141414] antialiased selection:bg-[#F39200]/30 selection:text-[#874800]">
      {/* Left Form Section */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-10 lg:p-16">
        <LoginForm />
      </div>

      {/* Right Visual Hero Section */}
      <LoginHero />
    </div>
  )
}
