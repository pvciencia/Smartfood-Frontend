import React from "react"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?:
    | "default"
    | "secondary"
    | "outline"
    | "success"
    | "warning"
    | "danger"
    | "indigo"
    | "purple"
    | "muted"
}

export const Badge: React.FC<BadgeProps> = ({
  className = "",
  variant = "default",
  children,
  ...props
}) => {
  const base =
    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all"

  const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default:
      "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100",
    secondary:
      "bg-zinc-100 text-zinc-800 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700",
    outline:
      "bg-transparent text-zinc-700 border-zinc-200 dark:text-zinc-300 dark:border-zinc-800",
    success:
      "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400",
    warning:
      "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400",
    danger:
      "bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400",
    indigo:
      "bg-indigo-500/10 text-indigo-600 border-indigo-500/20 dark:text-indigo-400",
    purple:
      "bg-purple-500/10 text-purple-600 border-purple-500/20 dark:text-purple-400",
    muted:
      "bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700",
  }

  return (
    <div className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </div>
  )
}
