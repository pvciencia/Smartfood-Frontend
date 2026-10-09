"use client"

import React from "react"
import {
  UtensilsCrossed,
  ChefHat,
  Sparkles,
  Zap,
  ShieldCheck,
  TrendingUp,
  Store,
  Pizza,
  Coffee,
  Receipt,
} from "lucide-react"

export function LoginHero() {
  return (
    <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#121212] via-[#1A1A1A] to-[#261D12] p-12 text-[#F8F5EE] shadow-2xl">
      {/* Background Decorative Pattern & Gradients */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Soft Radial Ambient Lights */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#F39200]/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-32 -right-16 w-[30rem] h-[30rem] bg-[#059669]/15 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(243,146,0,0.08)_0%,transparent_70%)]" />

        {/* Dynamic Curved Wave (Matching reference structure) */}
        <svg
          className="absolute bottom-0 right-0 w-full h-2/3 text-[#F39200]/10 opacity-60"
          viewBox="0 0 1440 600"
          fill="currentColor"
          preserveAspectRatio="none"
        >
          <path d="M0,288L48,272C96,256,192,224,288,218.7C384,213,480,235,576,261.3C672,288,768,320,864,309.3C960,299,1056,245,1152,224C1248,203,1344,213,1392,218.7L1440,224L1440,600L1392,600C1344,600,1248,600,1152,600C1056,600,960,600,864,600C768,600,672,600,576,600C480,600,384,600,288,600C192,600,96,600,48,600L0,600Z" />
        </svg>

        {/* Food Icon Grid / Watermark Tiles */}
        <div className="absolute inset-0 grid grid-cols-6 gap-8 opacity-[0.05] rotate-[-12deg] scale-125 select-none">
          {Array.from({ length: 48 }).map((_, i) => {
            const icons = [
              UtensilsCrossed,
              ChefHat,
              Pizza,
              Coffee,
              Receipt,
              Store,
            ]
            const IconComponent = icons[i % icons.length]
            return (
              <div key={i} className="flex items-center justify-center p-4">
                <IconComponent className="w-10 h-10 text-white" />
              </div>
            )
          })}
        </div>
      </div>

      {/* Top Header / Brand Title */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#874800] to-[#F39200] text-white flex items-center justify-center font-black text-lg shadow-lg shadow-[#F39200]/30 border border-[#F39200]/40">
          SF
        </div>
        <div>
          <span className="text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-amber-100 to-[#F39200]">
            SmartFood
          </span>
          <span className="block text-[11px] uppercase tracking-widest text-amber-200/70 font-semibold">
            POS & Resto Suite
          </span>
        </div>
      </div>

      {/* Center Content / Hero Message */}
      <div className="relative z-10 max-w-lg space-y-6 my-auto py-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F39200]/15 border border-[#F39200]/30 backdrop-blur-md text-amber-200 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-[#F39200] animate-spin" style={{ animationDuration: '6s' }} />
          <span>Sistema de Gestión Gastronómica Inteligente</span>
        </div>

        <h1 className="text-4xl xl:text-5xl font-black tracking-tight text-white leading-[1.15]">
          Todo el control de tu restaurante en{" "}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-300 via-orange-300 to-[#F39200]">
            un solo lugar
          </span>
        </h1>

        <p className="text-sm xl:text-base text-zinc-300 leading-relaxed font-normal">
          Administra comandas, gestión de cajas, inventario de bodega e impresión térmica en tiempo real con la máxima rapidez y confiabilidad.
        </p>

        {/* Feature Badges Grid */}
        <div className="grid grid-cols-3 gap-3 pt-4">
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md flex flex-col gap-1.5 hover:bg-white/10 transition-colors">
            <Zap className="w-5 h-5 text-[#F39200]" />
            <span className="text-xs font-bold text-white">Comandas ágiles</span>
            <span className="text-[10px] text-zinc-400">Atención sin demoras</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md flex flex-col gap-1.5 hover:bg-white/10 transition-colors">
            <TrendingUp className="w-5 h-5 text-amber-400" />
            <span className="text-xs font-bold text-white">Caja en tiempo real</span>
            <span className="text-[10px] text-zinc-400">Reportes de ventas</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md flex flex-col gap-1.5 hover:bg-white/10 transition-colors">
            <ShieldCheck className="w-5 h-5 text-[#059669]" />
            <span className="text-xs font-bold text-white">100% Seguro</span>
            <span className="text-[10px] text-zinc-400">Acceso protegido</span>
          </div>
        </div>
      </div>

      {/* Bottom Footer / Status Indicator */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#059669] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#059669]"></span>
          </span>
          <span className="font-semibold text-[#F8F5EE]">Servicios v2.4 Activos</span>
        </div>
        <span>© {new Date().getFullYear()} SmartFood Inc.</span>
      </div>
    </div>
  )
}
