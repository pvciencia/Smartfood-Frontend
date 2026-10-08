"use client"

import React, { useState, useRef, useEffect } from "react"
import { ChevronDown, Check, Search } from "lucide-react"

export interface SelectOption {
  value: string | number
  label: string
}

interface CustomSelectProps {
  options: SelectOption[]
  value: string | number
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  variant?: "purple" | "rose" | "emerald" | "indigo"
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = "Seleccionar...",
  className = "",
  disabled = false,
  variant = "purple",
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState("")
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const selectedOption = options.find((opt) => String(opt.value) === String(value))

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Auto focus search input when opening if many options
  useEffect(() => {
    if (isOpen && options.length >= 6) {
      setTimeout(() => searchInputRef.current?.focus(), 50)
    }
    if (!isOpen) {
      setSearch("")
    }
  }, [isOpen, options.length])

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase().trim())
  )

  const variantStyles = {
    purple: {
      openTrigger: "border-purple-500 ring-2 ring-purple-500/20 bg-white dark:bg-zinc-900",
      openChevron: "rotate-180 text-purple-600 dark:text-purple-400",
      selectedItem: "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300",
      checkIcon: "text-purple-600 dark:text-purple-400",
    },
    rose: {
      openTrigger: "border-rose-500 ring-2 ring-rose-500/20 bg-white dark:bg-zinc-900",
      openChevron: "rotate-180 text-rose-600 dark:text-rose-400",
      selectedItem: "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300",
      checkIcon: "text-rose-600 dark:text-rose-400",
    },
    emerald: {
      openTrigger: "border-emerald-500 ring-2 ring-emerald-500/20 bg-white dark:bg-zinc-900",
      openChevron: "rotate-180 text-emerald-600 dark:text-emerald-400",
      selectedItem: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300",
      checkIcon: "text-emerald-600 dark:text-emerald-400",
    },
    indigo: {
      openTrigger: "border-indigo-500 ring-2 ring-indigo-500/20 bg-white dark:bg-zinc-900",
      openChevron: "rotate-180 text-indigo-600 dark:text-indigo-400",
      selectedItem: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300",
      checkIcon: "text-indigo-600 dark:text-indigo-400",
    },
  }

  const currentStyles = variantStyles[variant] || variantStyles.purple

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
          isOpen
            ? currentStyles.openTrigger
            : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 hover:border-zinc-300 dark:hover:border-zinc-700"
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <span className="truncate text-zinc-900 dark:text-zinc-100 font-bold">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
            isOpen ? currentStyles.openChevron : ""
          }`}
        />
      </button>

      {/* Dropdown Options List */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-100">
          {/* Search input for large lists */}
          {options.length >= 6 && (
            <div className="p-1 pb-1.5 border-b border-zinc-100 dark:border-zinc-800">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar opción..."
                  className="w-full pl-8 pr-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-800/80 rounded-lg text-xs font-medium text-zinc-900 dark:text-zinc-100 border-none outline-none placeholder:text-zinc-400"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto space-y-1 scrollbar-thin">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-xs text-zinc-400">
                No se encontraron opciones
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value)
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => {
                      onChange(String(opt.value))
                      setIsOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-left ${
                      isSelected
                        ? currentStyles.selectedItem
                        : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
                    }`}
                  >
                    <span className="truncate pr-2">{opt.label}</span>
                    {isSelected && (
                      <Check className={`w-4 h-4 shrink-0 ${currentStyles.checkIcon}`} />
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
