"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  LayoutGrid,
  QrCode,
  Package,
  Banknote,
  Store,
  Users,
  Menu as MenuIcon,
  X,
  LogOut,
  Loader2,
  UtensilsCrossed,
  ChevronDown,
  ShoppingCart,
  Boxes,
} from "lucide-react"
import { useAuth } from "@/app/auth/useAuth"

interface NavSubItem {
  label: string
  href: string
  icon?: any
}

interface NavItem {
  label: string
  href: string
  icon: any
  adminOnly?: boolean
  subItems?: NavSubItem[]
}

const navItems: NavItem[] = [
  { label: "Mesas", href: "/dashboard/tables", icon: LayoutGrid },
  { label: "Carta", href: "/dashboard/menu", icon: QrCode },
  { label: "Productos", href: "/dashboard/products", icon: Package },
  { label: "Caja", href: "/dashboard/box", icon: Banknote },
  { label: "Usuarios", href: "/dashboard/users", icon: Users, adminOnly: true },
]

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({
    "/dashboard/store": true,
  })

  const toggleSubmenu = (href: string) => {
    setOpenSubmenus((prev) => ({
      ...prev,
      [href]: !prev[href],
    }))
  }

  const { isAuthenticated, accessToken, hasHydrated, logout, user, refreshSession } = useAuth()

  useEffect(() => {
    if (hasHydrated && (!isAuthenticated || !accessToken)) {
      router.replace("/auth/login")
    }
  }, [hasHydrated, isAuthenticated, accessToken, router])

  // Proactive background session refresh (every 10 minutes & on window focus)
  useEffect(() => {
    if (!isAuthenticated) return

    const interval = setInterval(() => {
      refreshSession()
    }, 10 * 60 * 1000)

    const handleFocus = () => {
      refreshSession()
    }

    window.addEventListener("focus", handleFocus)
    return () => {
      clearInterval(interval)
      window.removeEventListener("focus", handleFocus)
    }
  }, [isAuthenticated, refreshSession])

  if (!hasHydrated || !isAuthenticated || !accessToken) {
    return (
      <div className="min-h-screen w-full bg-zinc-950 flex flex-col items-center justify-center gap-4 text-purple-400">
        <Loader2 className="w-10 h-10 animate-spin" />
        <span className="text-sm font-medium text-zinc-400">Verificando sesión...</span>
      </div>
    )
  }

  // Find active item for header title
  const currentNav = navItems.find((item) => pathname.startsWith(item.href))
  const pageTitle = currentNav ? currentNav.label : "Dashboard"

  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email
    : ""

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 font-sans antialiased text-zinc-900 dark:text-zinc-100">
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Fixed Permanent Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-60 bg-[#160B29] text-white flex flex-col justify-between p-4 border-r border-purple-950/40 shadow-2xl transition-transform duration-300 ease-in-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between px-2 pt-2 pb-1 border-b border-purple-900/30">
            <Link href="/dashboard/tables" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-black text-base shadow-lg shadow-purple-600/40 group-hover:scale-105 transition-transform">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-black text-base tracking-tight text-white leading-tight">
                  FoodCore
                </h2>
                <p className="text-[10px] text-purple-300/60 font-bold uppercase tracking-wider">
                  POS & Gestión
                </p>
              </div>
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 text-purple-300 hover:text-white rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items (Icon + Label horizontal structure) */}
          <nav className="space-y-1.5 px-1">
            {navItems
              .filter((item) => !item.adminOnly || user?.role === "ADMIN")
              .map((item) => {
                const Icon = item.icon
                const isActive = pathname.startsWith(item.href)
                const hasSubItems = item.subItems && item.subItems.length > 0
                const isSubmenuOpen = openSubmenus[item.href] ?? isActive

                if (hasSubItems) {
                  return (
                    <div key={item.href} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => toggleSubmenu(item.href)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-extrabold transition-all duration-200 group cursor-pointer ${
                          isActive
                            ? "bg-purple-900/60 text-white"
                            : "text-purple-300/70 hover:text-white hover:bg-purple-900/40"
                        }`}
                      >
                        <div className="flex items-center gap-3.5 truncate">
                          <Icon
                            className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                              isActive ? "text-purple-400" : "text-purple-400/80 group-hover:text-purple-200"
                            }`}
                          />
                          <span className="truncate tracking-wide">{item.label}</span>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-purple-400/80 transition-transform duration-200 ${
                            isSubmenuOpen ? "rotate-180 text-white" : ""
                          }`}
                        />
                      </button>

                      {/* Sub-items accordion */}
                      {isSubmenuOpen && (
                        <div className="pl-6 pr-1 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                          {item.subItems?.map((sub) => {
                            const SubIcon = sub.icon
                            const isSubActive = pathname === sub.href

                            return (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                onClick={() => setMobileOpen(false)}
                                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                                  isSubActive
                                    ? "bg-purple-600 text-white shadow-sm shadow-purple-600/30"
                                    : "text-purple-300/60 hover:text-white hover:bg-purple-900/30"
                                }`}
                              >
                                {SubIcon && (
                                  <SubIcon className={`w-3.5 h-3.5 ${isSubActive ? "text-white" : "text-purple-400/70"}`} />
                                )}
                                <span className="truncate">{sub.label}</span>
                              </Link>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl text-xs font-extrabold transition-all duration-200 group ${
                      isActive
                        ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                        : "text-purple-300/70 hover:text-white hover:bg-purple-900/40"
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                        isActive ? "text-white" : "text-purple-400/80 group-hover:text-purple-200"
                      }`}
                    />
                    <span className="truncate tracking-wide">{item.label}</span>
                  </Link>
                )
              })}
          </nav>
        </div>

        {/* Bottom Section: User & Logout */}
        <div className="pt-4 border-t border-purple-900/30 px-1 space-y-3">
          {user && (
            <div className="px-3 py-2 rounded-2xl bg-purple-950/40 border border-purple-900/40 flex items-center justify-between">
              <div className="truncate">
                <p className="text-xs font-extrabold text-white truncate">{displayName}</p>
                <p className="text-[10px] text-purple-300/60 font-bold uppercase">{user.role}</p>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            </div>
          )}

          <button
            onClick={() => {
              logout()
              router.replace("/auth/login")
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-purple-300/70 hover:text-rose-400 hover:bg-rose-950/30 border border-purple-900/20 hover:border-rose-900/40 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area (Offsetted by Sidebar Width lg:pl-60) */}
      <div className="lg:pl-60 flex flex-col min-h-screen">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 lg:hidden"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 text-xs text-zinc-500 font-medium">
            {user && (
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                {displayName}
              </span>
            )}
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="hidden sm:inline">Sistema Activo</span>
          </div>
        </header>

        {/* Page Content Fragment Area */}
        <main className="flex-1">{children}</main>
      </div>
    </div>
  )
}
