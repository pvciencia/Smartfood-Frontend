import React from "react"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", type = "text", ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={`w-full px-4 py-2.5 bg-white dark:bg-[#1A1A1A] border border-[#E5DFD3] dark:border-[#2E2E2E] rounded-xl text-sm font-medium text-[#1A1A1A] dark:text-[#F8F5EE] placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-hidden focus:border-[#F39200] focus:ring-2 focus:ring-[#F39200]/25 transition-all ${className}`}
        {...props}
      />
    )
  },
)
Input.displayName = "Input"
