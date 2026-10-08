import React from "react"
import { X } from "lucide-react"

export interface DialogProps {
  isOpen: boolean
  onClose: () => void
  children: React.ReactNode
  className?: string
}

export const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  children,
  className = "",
}) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div
        className={`bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl relative ${className}`}
      >
        {children}
      </div>
    </div>
  )
}

export const DialogHeader: React.FC<{
  title: string
  description?: string
  onClose?: () => void
}> = ({ title, description, onClose }) => (
  <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-800/30 rounded-t-2xl">
    <div>
      <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
        {title}
      </h2>
      {description && <p className="text-xs text-zinc-500 mt-0.5">{description}</p>}
    </div>
    {onClose && (
      <button
        onClick={onClose}
        className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
      >
        <X className="w-5 h-5" />
      </button>
    )}
  </div>
)
