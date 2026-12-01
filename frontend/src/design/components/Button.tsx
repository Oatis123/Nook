import { type ButtonHTMLAttributes, forwardRef } from 'react'
import { clsx } from 'clsx'

type Variant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

// Touch targets stay 44px below md; desktop matches v3 TE keycaps (36px md, 30px sm).
const sizeClasses: Record<Size, string> = {
  sm: 'min-h-11 px-3 text-xs md:min-h-0 md:h-[30px] md:px-[11px]',
  md: 'min-h-11 px-4 text-[13.5px] md:min-h-0 md:h-9 md:px-[15px]',
}

// `.ui-button` + data-variant/data-size drive the TE keycap surface and 3px skirt in skins/oatis.css.
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', className, ...props }, ref) => (
    <button
      ref={ref}
      data-variant={variant}
      data-size={size}
      className={clsx(
        'ui-button inline-flex items-center justify-center',
        'disabled:opacity-50 disabled:pointer-events-none',
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  ),
)
Button.displayName = 'Button'
