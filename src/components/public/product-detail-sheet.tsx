import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Plus, X } from 'lucide-react'
import { MotionButton } from '@/components/ui/motion-button'
import type { PublicMenu } from '@/types/api'

type PublicMenuItem = PublicMenu['categories'][number]['items'][number]

export function ProductDetailSheet({
  item,
  money,
  disabled,
  onClose,
  onAdd,
}: {
  item: PublicMenuItem | null
  money: Intl.NumberFormat
  disabled: boolean
  onClose: () => void
  onAdd: () => void
}) {
  const reduceMotion = useReducedMotion()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!item) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const frame = requestAnimationFrame(() => closeRef.current?.focus())
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [item, onClose])

  const images = item
    ? [...item.images].sort(
        (a, b) =>
          Number(b.isPrimary) - Number(a.isPrimary) ||
          a.sortOrder - b.sortOrder,
      )
    : []

  return (
    <AnimatePresence>
      {item && (
        <>
          <motion.div
            key="product-detail-overlay"
            className="fixed inset-0 z-40 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            key="product-detail-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-detail-title"
            className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] max-w-3xl overflow-y-auto rounded-t-2xl border-t bg-background pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl"
            initial={{ y: reduceMotion ? 0 : '100%', opacity: reduceMotion ? 0 : 1 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: reduceMotion ? 0 : '100%', opacity: 0 }}
            transition={
              reduceMotion
                ? { duration: 0.15 }
                : { type: 'spring', stiffness: 340, damping: 34 }
            }
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b bg-background/95 p-4 backdrop-blur">
              <div>
                <h2 id="product-detail-title" className="text-xl font-semibold">
                  {item.name}
                </h2>
                <p className="font-semibold text-primary">
                  {money.format(item.priceCents / 100)}
                </p>
              </div>
              <MotionButton
                ref={closeRef}
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 shrink-0"
                whileTap={{ scale: 0.92 }}
                aria-label={`Fechar detalhes de ${item.name}`}
                onClick={onClose}
              >
                <X />
              </MotionButton>
            </div>
            {images.length > 0 && (
              <div className="flex snap-x overflow-x-auto">
                {images.map((image, index) => (
                  <img
                    key={`${image.url}-${index}`}
                    src={image.url}
                    alt={image.altText ?? item.name}
                    loading="lazy"
                    className="aspect-[4/3] w-full shrink-0 snap-center object-cover"
                  />
                ))}
              </div>
            )}
            <div className="space-y-4 p-4">
              {item.description ? (
                <p className="whitespace-pre-line text-sm text-muted-foreground">
                  {item.description}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Sem descrição adicional.
                </p>
              )}
              <MotionButton
                type="button"
                className="min-h-11 w-full"
                disabled={disabled}
                whileTap={{ scale: 0.95 }}
                onClick={onAdd}
              >
                <Plus className="size-4" />
                Adicionar à lista
              </MotionButton>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
