import { cn } from '@/lib/utils'

interface BrandMarkProps {
  readonly size?: 'sm' | 'md'
  readonly className?: string
}

// Marca de Optinova: cuadro con borde punteado y lente interior
// (≈ `BrandMark` en `oftal_web/lib/shared/widgets/brand_mark.dart`).
// Usa solo tokens del tema (nada de colores hex sueltos) para soportar claro y oscuro.
export function BrandMark({ size = 'md', className }: BrandMarkProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-card',
        size === 'sm' ? 'size-7' : 'size-10',
        className,
      )}
    >
      <span
        className={cn(
          'rounded-full border-2 border-primary ring-3 ring-sidebar-accent',
          size === 'sm' ? 'size-2.5' : 'size-3',
        )}
      />
    </div>
  )
}
