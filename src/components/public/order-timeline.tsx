import { motion, useReducedMotion } from 'motion/react'
import {
  BellRing,
  ClipboardCheck,
  ClipboardList,
  CookingPot,
  PartyPopper,
  XCircle,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const dateTimeFormatter = new Intl.DateTimeFormat('pt-AO', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Africa/Luanda',
})

type TimelineEntry = {
  key: string
  label: string
  date: string | null
  icon: LucideIcon
}

export function OrderTimeline({
  createdAt,
  acceptedAt,
  preparingAt,
  readyAt,
  deliveredAt,
  cancelledAt,
}: {
  createdAt: string
  acceptedAt: string | null
  preparingAt: string | null
  readyAt: string | null
  deliveredAt: string | null
  cancelledAt: string | null
}) {
  const reduceMotion = useReducedMotion()
  const entries: TimelineEntry[] = [
    {
      key: 'created',
      label: 'Pedido recebido',
      date: createdAt,
      icon: ClipboardList,
    },
    {
      key: 'accepted',
      label: 'Pedido aceite',
      date: acceptedAt,
      icon: ClipboardCheck,
    },
    {
      key: 'preparing',
      label: 'Em preparo',
      date: preparingAt,
      icon: CookingPot,
    },
    {
      key: 'ready',
      label: 'Pedido pronto',
      date: readyAt,
      icon: BellRing,
    },
    {
      key: 'delivered',
      label: 'Pedido entregue',
      date: deliveredAt,
      icon: PartyPopper,
    },
    {
      key: 'cancelled',
      label: 'Pedido cancelado',
      date: cancelledAt,
      icon: XCircle,
    },
  ].filter((entry) => Boolean(entry.date))

  if (entries.length === 0) return null

  return (
    <section
      className="space-y-4 rounded-xl border bg-card p-4 shadow-sm"
      aria-label="Histórico do pedido"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Histórico
        </h2>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {entries.length} {entries.length === 1 ? 'evento' : 'eventos'}
        </span>
      </div>
      <ol className="relative space-y-4">
        <motion.span
          className="absolute top-2 bottom-2 left-4 w-px origin-top bg-border"
          initial={{ scaleY: reduceMotion ? 1 : 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.7, ease: 'easeOut' }}
          aria-hidden="true"
        />
        {entries.map((entry, index) => {
          const Icon = entry.icon
          return (
            <motion.li
              key={entry.key}
              initial={{ opacity: 0, x: reduceMotion ? 0 : -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.28,
                delay: reduceMotion ? 0 : 0.08 + index * 0.07,
                ease: 'easeOut',
              }}
              className="relative flex items-center gap-3"
            >
              <motion.span
                initial={{ scale: reduceMotion ? 1 : 0.6 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full border bg-background text-primary shadow-sm"
              >
                <Icon className="size-4" aria-hidden="true" />
              </motion.span>
              <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                <p className="truncate font-medium">{entry.label}</p>
                <time
                  dateTime={entry.date!}
                  className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground"
                >
                  {dateTimeFormatter.format(new Date(entry.date!))}
                </time>
              </div>
            </motion.li>
          )
        })}
      </ol>
    </section>
  )
}
