import { Slottable, Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import type { ReactNode } from 'react'
import { cn } from '../../utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-emerald-400 text-slate-950 hover:bg-emerald-300',
        secondary: 'border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]',
        ghost: 'text-slate-400 hover:bg-white/[0.06] hover:text-white',
        danger: 'text-rose-300 hover:bg-rose-400/10',
      },
      size: {
        default: 'h-12 px-4 py-2 sm:h-10',
        sm: 'h-11 min-w-11 rounded-lg px-3 text-xs sm:h-8 sm:min-h-8 sm:min-w-0',
        icon: 'size-12 sm:size-9',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & { asChild?: boolean; icon?: ReactNode }

export function Button({ className, variant, size, asChild = false, icon, children, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, className }))
  if (asChild) {
    return (
      <Slot className={classes} {...props}>
        {icon}
        <Slottable>{children}</Slottable>
      </Slot>
    )
  }
  return (
    <button className={classes} {...props}>
      {icon}
      <span className={icon ? 'sr-only sm:not-sr-only' : undefined}>{children}</span>
    </button>
  )
}
