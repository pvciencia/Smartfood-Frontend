import React from "react"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?:
    | "default"
    | "primary"
    | "brand"
    | "secondary"
    | "outline"
    | "success"
    | "warning"
    | "danger"
    | "indigo"
    | "purple"
    | "muted"
    | "neutral"
}

export const Badge: React.FC<BadgeProps> = ({
  className = "",
  variant = "default",
  children,
  ...props
}) => {
  const base =
    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all"

  const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default:
      "bg-[#1A1A1A] text-white border-[#1A1A1A] dark:bg-[#F8F5EE] dark:text-[#1A1A1A] dark:border-[#F8F5EE]",
    primary:
      "bg-[#F39200]/15 text-[#874800] border-[#F39200]/30 dark:bg-[#F39200]/20 dark:text-[#FDBA74] dark:border-[#F39200]/40",
    brand:
      "bg-[#F39200] text-white border-[#F39200]",
    secondary:
      "bg-[#059669]/15 text-[#065F46] border-[#059669]/30 dark:bg-[#059669]/20 dark:text-[#34D399] dark:border-[#059669]/40",
    outline:
      "bg-transparent text-[#1A1A1A] border-[#E5DFD3] dark:text-zinc-300 dark:border-zinc-800",
    success:
      "bg-[#059669]/15 text-[#065F46] border-[#059669]/30 dark:bg-[#059669]/20 dark:text-[#34D399] dark:border-[#059669]/40",
    warning:
      "bg-[#F39200]/15 text-[#874800] border-[#F39200]/30 dark:bg-[#F39200]/20 dark:text-[#FDBA74] dark:border-[#F39200]/40",
    danger:
      "bg-rose-500/15 text-rose-700 border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40",
    indigo:
      "bg-[#F39200]/15 text-[#874800] border-[#F39200]/30 dark:bg-[#F39200]/20 dark:text-[#FDBA74]",
    purple:
      "bg-[#F39200]/15 text-[#874800] border-[#F39200]/30 dark:bg-[#F39200]/20 dark:text-[#FDBA74]",
    muted:
      "bg-[#ECE8DE] text-zinc-700 border-[#E5DFD3] dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700",
    neutral:
      "bg-[#ECE8DE] text-[#1A1A1A] border-[#E5DFD3] dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
  }

  return (
    <div className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </div>
  )
}
