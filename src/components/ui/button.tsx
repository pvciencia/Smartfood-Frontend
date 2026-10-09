import React from "react"
import { Slot } from "@radix-ui/react-slot"

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "primary" | "brand" | "secondary" | "inverted" | "outline" | "ghost" | "danger" | "success"
  size?: "sm" | "md" | "lg" | "icon"
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = "",
      variant = "default",
      size = "md",
      asChild = false,
      children,
      disabled,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button"
    const baseStyles =
      "inline-flex items-center justify-center font-semibold rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer"

    const variants = {
      default:
        "bg-[#1A1A1A] text-white hover:bg-[#2E2E2E] dark:bg-[#F8F5EE] dark:text-[#1A1A1A] dark:hover:bg-zinc-200 shadow-xs",
      primary:
        "bg-[#874800] text-white hover:bg-[#703A00] dark:bg-[#F39200] dark:text-[#1A1A1A] dark:hover:bg-[#D97706] shadow-sm",
      brand:
        "bg-[#F39200] text-white hover:bg-[#D97706] shadow-sm",
      secondary:
        "bg-[#ECE8DE] text-[#1A1A1A] hover:bg-[#E2DDCF] dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700",
      inverted:
        "bg-[#1A1A1A] text-white hover:bg-[#2E2E2E] dark:bg-white dark:text-[#1A1A1A] dark:hover:bg-zinc-100 shadow-xs",
      outline:
        "border border-[#E5DFD3] bg-white hover:bg-[#F8F5EE] text-[#1A1A1A] dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-100",
      ghost:
        "hover:bg-[#ECE8DE] text-[#1A1A1A] dark:hover:bg-zinc-800 dark:text-zinc-300",
      danger:
        "bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-700 shadow-xs",
      success:
        "bg-[#059669] text-white hover:bg-[#047857] shadow-xs",
    }

    const sizes = {
      sm: "h-8 px-3 text-xs",
      md: "h-10 px-4 py-2 text-sm",
      lg: "h-11 px-5 text-base",
      icon: "h-9 w-9 p-0",
    }

    return (
      <Comp
        ref={ref}
        disabled={disabled}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {children}
      </Comp>
    )
  },
)

Button.displayName = "Button"
