import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority"

import { cn } from "../../lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        // "Solid" (Source 1 design)
        default: "bg-blue-600 text-white hover:bg-blue-700",
        
        // "Outline" (Source 1 design)
        outline: "border border-gray-300 text-gray-700 bg-transparent hover:bg-gray-100",
        
        // "Ghost" (Source 1 design)
        ghost: "text-gray-600 hover:bg-gray-100",
        
        // Extra variants kept from Source 2 for compatibility
        destructive: "bg-red-600 text-white hover:bg-red-700",
        secondary: "bg-gray-100 text-gray-900 hover:bg-gray-200",
        link: "text-blue-600 underline-offset-4 hover:underline",
      },
      size: {
        // "md" (Source 1 design)
        default: "px-4 py-2 text-sm",
        
        // "sm" (Source 1 design)
        sm: "px-2 py-1 text-sm",
        
        // "lg" (Source 1 design)
        lg: "px-6 py-3",
        
        // Kept for utility
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }