import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  BellRing,
  ClipboardCheck,
  CookingPot,
  Hourglass,
  PartyPopper,
  XCircle,
} from 'lucide-react'
import { cn } from 'cn'
import type { PublicOrderStatus } from '@/types/api'

const steps = [
  {
    status: 'PENDING',
    short: 'Recebido',
    title: 'Pedido recebido',
    description: 'A equipa já recebeu o teu pedido.',
    icon: Hourglass,
  },
  {
    status: 'ACCEPTED',
    short: 'Aceite',
    title: 'Pedido aceite',
    description: 'O restaurante confirmou o teu pedido.',
    icon: ClipboardCheck,
  },
  {
    status: 'PREPARING',
    short: 'Preparo',
    title: 'Em preparo',
    description: 'Os teus pratos estão a ser preparados.',
    icon: CookingPot,
  },
  {
    status: 'READY',
    short: 'Pronto',
    title: 'Pronto / A caminho',
    description: 'O pedido está pronto e segue para a mesa.',
    icon: BellRing,
  },
  {
    status: 'DELIVERED',
    short: 'Entregue',
    title: 'Entregue',
    description: 'Bom apetite! O pedido chegou à mesa.',
    icon: PartyPopper,
  },
] as const

const statusIndex: Record<PublicOrderStatus, number> = {
  PENDING: 0,
  ACCEPTED: 1,
  PREPARING: 2,
  READY: 3,
  DELIVERED: 4,
  REJECTED: -1,
  CANCELLED: -1,
}

const timeFormatter = new Intl.DateTimeFormat('pt-AO', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Africa/Luanda',
})

function formatTime(value: string | null | undefined) {
  return value ? timeFormatter.format(new Date(value)) : null
}

export function OrderStatusProgress({
  status,
  createdAt,
  acceptedAt,
  preparingAt,
  readyAt,
  deliveredAt,
}: {
  status: PublicOrderStatus
  createdAt?: string | null
  acceptedAt?: string | null
  preparingAt?: string | null
  readyAt?: string | null
  deliveredAt?: string | null
}) {
  const reduceMotion = useReducedMotion()

  if (status === 'REJECTED' || status === 'CANCELLED') {
    return (
      <motion.section
        initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.25, ease: 'easeOut' }}
        className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4"
        aria-label="Pedido encerrado"
      >
        <motion.span
          initial={{ scale: reduceMotion ? 1 : 0.7 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-destructive/10 text-destructive"
        >
          <XCircle className="size-5" aria-hidden="true" />
        </motion.span>
        <div>
          <p className="font-semibold text-destructive">
            {status === 'CANCELLED'
              ? 'Pedido cancelado'
              : 'Pedido não aceite'}
          </p>
          <p className="text-sm text-muted-foreground">
            {status === 'CANCELLED'
              ? 'Este pedido foi cancelado e já não está activo.'
              : 'A equipa não conseguiu aceitar este pedido.'}
          </p>
        </div>
      </motion.section>
    )
  }

  const activeIndex = statusIndex[status]
  const progress = activeIndex / (steps.length - 1)
  const current = steps[activeIndex]
  const CurrentIcon = current.icon
  const stepTimes = [
    createdAt,
    acceptedAt,
    preparingAt,
    readyAt,
    deliveredAt,
  ]

  return (
    <section
      className="space-y-4 rounded-xl border bg-card p-4 shadow-sm"
      aria-label="Progresso do pedido"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Progresso
        </p>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
          {activeIndex + 1}/{steps.length}
        </span>
      </div>
      <motion.div
        layout
        className="relative h-1.5 overflow-hidden rounded-full bg-muted"
        aria-hidden="true"
      >
        <motion.div
          className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-primary"
          initial={false}
          animate={{ scaleX: progress }}
          transition={{
            duration: reduceMotion ? 0 : 0.5,
            ease: 'easeOut',
          }}
        />
      </motion.div>
      <motion.ol layout className="grid grid-cols-5 gap-1">
        {steps.map((step, index) => {
          const done = index <= activeIndex
          const isCurrent = index === activeIndex
          const Icon = step.icon
          const time = formatTime(stepTimes[index])
          return (
            <motion.li
              layout
              key={step.status}
              className="flex flex-col items-center gap-1 text-center"
            >
              <motion.span
                layout
                className={cn(
                  'relative grid size-8 place-items-center rounded-full border',
                  done
                    ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                    : 'border-border bg-background text-muted-foreground',
                )}
                animate={{ scale: isCurrent && !reduceMotion ? 1.08 : 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
              >
                {isCurrent && !reduceMotion && (
                  <motion.span
                    className="absolute inset-0 rounded-full border border-primary"
                    animate={{ scale: [1, 1.5], opacity: [0.45, 0] }}
                    transition={{
                      duration: 1.8,
                      repeat: Infinity,
                      ease: 'easeOut',
                    }}
                    aria-hidden="true"
                  />
                )}
                <Icon className="size-4" aria-hidden="true" />
              </motion.span>
              <span
                className={cn(
                  'text-[0.68rem] leading-tight sm:text-xs',
                  isCurrent
                    ? 'font-semibold text-foreground'
                    : done
                      ? 'text-foreground'
                      : 'text-muted-foreground',
                )}
              >
                {step.short}
              </span>
              {time && (
                <span className="text-[0.6rem] font-medium tabular-nums text-muted-foreground">
                  {time}
                </span>
              )}
            </motion.li>
          )
        })}
      </motion.ol>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={status}
          initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
          transition={{
            duration: reduceMotion ? 0 : 0.24,
            ease: 'easeOut',
          }}
          className="flex items-start gap-3 rounded-xl border border-primary/15 bg-primary/5 p-3"
        >
          <motion.span
            initial={{ scale: reduceMotion ? 1 : 0.7, rotate: -8 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
          >
            <CurrentIcon className="size-4" aria-hidden="true" />
          </motion.span>
          <div>
            <p className="font-medium">{current.title}</p>
            <p className="text-sm text-muted-foreground">
              {current.description}
            </p>
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  )
}
