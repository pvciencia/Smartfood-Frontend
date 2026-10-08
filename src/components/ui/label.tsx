import React from "react"

export interface LabelProps
  extends React.LabelHTMLAttributes<HTMLLabelElement> {}

export const Label: React.FC<LabelProps> = ({
  className = "",
  children,
  ...props
}) => (
  <label
    className={`block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1 ${className}`}
    {...props}
  >
    {children}
  </label>
)
