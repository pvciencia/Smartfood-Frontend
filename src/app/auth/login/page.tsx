import React from "react"
import { Metadata } from "next"
import { LoginForm } from "./components/LoginForm"
import { LoginHero } from "./components/LoginHero"

export const metadata: Metadata = {
  title: "Iniciar Sesión | FoodCore POS & Restaurant",
  description: "Accede al sistema de gestión gastronómica y punto de venta FoodCore.",
}

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-zinc-50 dark:bg-zinc-950 antialiased selection:bg-purple-500 selection:text-white">
      {/* Left Form Section */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-10 lg:p-16">
        <LoginForm />
      </div>

      {/* Right Visual Hero Section */}
      <LoginHero />
    </div>
  )
}
