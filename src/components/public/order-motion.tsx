import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import {
  Ban,
  BellRing,
  Check,
  CircleX,
  ClipboardCheck,
  CookingPot,
  Hourglass,
  PartyPopper,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { MotionButton } from '@/components/ui/motion-button'
import type { PublicOrderStatus } from '@/types/api'

const waitingMessages: Record<
  PublicOrderStatus,
  { title: string; description: string; icon: LucideIcon }
> = {
  PENDING: {
    title: 'Pedido recebido',
    description: 'A equipa está a confirmar o teu pedido.',
    icon: Hourglass,
  },
  ACCEPTED: {
    title: 'Pedido aceite',
    description: 'A cozinha vai começar a preparar tudo.',
    icon: ClipboardCheck,
  },
  PREPARING: {
    title: 'Em preparo',
    description: 'Já estamos a preparar os teus pratos com cuidado.',
    icon: CookingPot,
  },
  READY: {
    title: 'Pronto / A caminho',
    description: 'O teu pedido está pronto e segue para a mesa.',
    icon: BellRing,
  },
  DELIVERED: {
    title: 'Entregue',
    description: 'Bom apetite! O teu pedido chegou à mesa.',
    icon: PartyPopper,
  },
  REJECTED: {
    title: 'Pedido rejeitado',
    description: 'Fala com a equipa para mais informações.',
    icon: Ban,
  },
  CANCELLED: {
    title: 'Pedido cancelado',
    description: 'Este pedido já não está activo.',
    icon: CircleX,
  },
}

const clockFormatter = new Intl.DateTimeFormat('pt-AO', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Africa/Luanda',
})

function formatCountdown(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function formatClock(value: string) {
  return clockFormatter.format(new Date(value))
}

export function OrderWaitingAnimation({
  status,
  createdAt,
  acceptedAt,
  readyAt,
  estimatedPrepMinutes,
}: {
  status: PublicOrderStatus
  createdAt: string
  acceptedAt: string | null
  readyAt: string | null
  estimatedPrepMinutes: number | null
}) {
  const scope = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const [now, setNow] = useState(() => Date.now())
  const timerActive =
    status === 'PENDING' || status === 'ACCEPTED' || status === 'PREPARING'
  const Icon = waitingMessages[status].icon

  useEffect(() => {
    if (!timerActive) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [timerActive])

  const createdAtMs = new Date(createdAt).getTime()
  const startedAtMs = new Date(acceptedAt ?? createdAt).getTime()
  const estimateMs =
    estimatedPrepMinutes !== null ? estimatedPrepMinutes * 60_000 : null
  const targetAtMs = estimateMs !== null ? startedAtMs + estimateMs : null
  const elapsedMs = Math.max(0, now - createdAtMs)
  const remainingMs =
    targetAtMs !== null ? Math.max(0, targetAtMs - now) : null
  const progress =
    targetAtMs !== null && targetAtMs > startedAtMs
      ? Math.min(1, Math.max(0, (now - startedAtMs) / (targetAtMs - startedAtMs)))
      : null

  const timerValue =
    status === 'READY'
      ? readyAt
        ? formatClock(readyAt)
        : '—'
      : formatCountdown(remainingMs ?? elapsedMs)
  const timerLabel =
    status === 'READY'
      ? 'Pronto às'
      : status === 'ACCEPTED' || status === 'PREPARING'
        ? remainingMs !== null
          ? remainingMs > 0
            ? 'Pronto em'
            : 'A finalizar'
          : 'Tempo de espera'
        : 'À espera há'

  useGSAP(
    () => {
      const media = gsap.matchMedia(scope)
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const timeline = gsap.timeline({
          repeat: -1,
          defaults: { ease: 'sine.inOut' },
        })
        if (status === 'PREPARING') {
          timeline.to('[data-steam]', {
            y: -10,
            opacity: 0.2,
            scaleY: 1.4,
            duration: 1.2,
            stagger: { each: 0.18, from: 'center' },
            yoyo: true,
            repeat: 1,
          })
        }
        timeline.to(
          '[data-wait-icon]',
          { scale: 1.05, rotation: 2.5, duration: 1.4, yoyo: true, repeat: 1 },
          0,
        )
        gsap.to('[data-pulse-ring]', {
          scale: 1.25,
          opacity: 0,
          duration: 2.1,
          ease: 'power1.out',
          stagger: 0.55,
          repeat: -1,
        })
        gsap.to('[data-wait-dot]', {
          opacity: 1,
          scale: 1.35,
          duration: 0.4,
          stagger: { each: 0.15, repeat: -1, yoyo: true },
          ease: 'sine.inOut',
        })
        return () => {
          timeline.kill()
        }
      })
      return () => media.revert()
    },
    { scope, dependencies: [status] },
  )

  return (
    <div
      ref={scope}
      className="relative overflow-hidden rounded-2xl border bg-gradient-to-b from-primary/5 via-background to-muted/40 p-5 text-center shadow-sm"
    >
      <div
        className="pointer-events-none absolute inset-x-10 top-0 h-20 rounded-full bg-primary/10 blur-2xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto mb-4 grid size-24 place-items-center">
        <span
          data-pulse-ring
          className="absolute inset-0 rounded-full border-2 border-primary/25"
        />
        <span
          data-pulse-ring
          className="absolute inset-4 rounded-full border border-primary/20"
        />
        {status === 'PREPARING' && (
          <>
            <span
              data-steam
              className="absolute left-[43%] top-1 h-3 w-1 rounded-full bg-primary/35"
            />
            <span
              data-steam
              className="absolute left-1/2 top-0 h-4 w-1 rounded-full bg-primary/35"
            />
            <span
              data-steam
              className="absolute left-[55%] top-1 h-3 w-1 rounded-full bg-primary/35"
            />
          </>
        )}
        <span
          data-wait-icon
          className="relative grid size-14 place-items-center rounded-full bg-primary/10 text-primary shadow-sm ring-1 ring-primary/10"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={status}
              className="absolute inset-0 grid place-items-center"
              initial={{
                opacity: 0,
                scale: reduceMotion ? 1 : 0.6,
                rotate: reduceMotion ? 0 : -12,
              }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{
                opacity: 0,
                scale: reduceMotion ? 1 : 0.6,
                rotate: reduceMotion ? 0 : 12,
              }}
              transition={{
                duration: reduceMotion ? 0 : 0.22,
                ease: 'easeOut',
              }}
            >
              <Icon className="size-7" aria-hidden="true" />
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={status}
          initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduceMotion ? 0 : -6 }}
          transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
        >
          <p className="font-semibold">{waitingMessages[status].title}</p>
          <p className="text-sm text-muted-foreground">
            {waitingMessages[status].description}
          </p>
        </motion.div>
      </AnimatePresence>
      <div
        role="timer"
        aria-label={`${timerLabel} ${timerValue}`}
        className="relative mx-auto mt-4 inline-flex min-w-36 flex-col items-center rounded-2xl border border-primary/15 bg-background/80 px-5 py-2.5 shadow-sm backdrop-blur"
      >
        <span className="text-2xl font-bold tabular-nums tracking-tight text-primary">
          {timerValue}
        </span>
        <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground">
          {timerLabel}
        </span>
      </div>
      {(status === 'ACCEPTED' || status === 'PREPARING') &&
        progress !== null &&
        remainingMs !== null &&
        remainingMs > 0 && (
        <div
          className="mx-auto mt-3 h-1.5 w-40 overflow-hidden rounded-full bg-primary/15"
          aria-hidden="true"
        >
          <motion.div
            className="h-full origin-left rounded-full bg-primary"
            initial={false}
            animate={{ scaleX: progress }}
            transition={{
              duration: reduceMotion ? 0 : 0.5,
              ease: 'easeOut',
            }}
          />
        </div>
      )}
      {status !== 'READY' && (
        <div className="mt-4 flex justify-center gap-1.5" aria-hidden="true">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              data-wait-dot
              className="size-1.5 rounded-full bg-primary/40"
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function OrderCelebration({
  type,
  orderNumber,
  tableLabel,
  onDone,
}: {
  type: 'confirmed' | 'delivered'
  orderNumber: number
  tableLabel: string
  onDone: () => void
}) {
  const scope = useRef<HTMLDivElement>(null)
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    const timer = window.setTimeout(() => doneRef.current(), 6000)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') doneRef.current()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useGSAP(
    () => {
      const media = gsap.matchMedia(scope)
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
        timeline
          .from('[data-celebration-backdrop]', {
            opacity: 0,
            duration: 0.25,
          })
          .from(
            '[data-celebration-card]',
            {
              y: 40,
              scale: 0.94,
              opacity: 0,
              duration: 0.45,
              ease: 'back.out(1.6)',
            },
            0.05,
          )
          .from(
            '[data-celebration-ring]',
            {
              scale: 0.4,
              opacity: 0,
              duration: 0.6,
              ease: 'elastic.out(1, 0.5)',
            },
            0.15,
          )
          .from(
            '[data-celebration-check]',
            {
              scale: 0.2,
              opacity: 0,
              rotation: -30,
              duration: 0.7,
              ease: 'elastic.out(1, 0.45)',
            },
            0.22,
          )
          .from(
            '[data-celebration-line]',
            { y: 16, opacity: 0, duration: 0.4, stagger: 0.08 },
            0.4,
          )
          .from(
            '[data-celebration-action]',
            { y: 10, opacity: 0, duration: 0.3 },
            0.62,
          )
        return () => {
          timeline.kill()
        }
      })
      return () => media.revert()
    },
    { scope },
  )

  return (
    <div
      ref={scope}
      className="fixed inset-0 z-50 grid place-items-center p-4"
    >
      <div
        data-celebration-backdrop
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onDone}
        aria-hidden="true"
      />
      <div
        data-celebration-card
        role="dialog"
        aria-modal="true"
        aria-labelledby="celebration-title"
        aria-describedby="celebration-description"
        className="relative w-full max-w-sm space-y-5 rounded-2xl border bg-card p-6 text-center shadow-2xl"
      >
        <div className="relative mx-auto grid size-20 place-items-center">
          <span
            data-celebration-ring
            className="absolute inset-0 rounded-full bg-primary/15"
          />
          <span
            data-celebration-check
            className="relative grid size-14 place-items-center rounded-full bg-primary text-primary-foreground"
          >
            <Check className="size-8" aria-hidden="true" />
          </span>
        </div>
        <div data-celebration-line className="space-y-1">
          <h2 id="celebration-title" className="text-xl font-semibold">
            {type === 'delivered' ? 'Pedido entregue!' : 'Pedido confirmado!'}
          </h2>
          <p
            id="celebration-description"
            className="text-sm text-muted-foreground"
          >
            {type === 'delivered'
              ? 'Bom apetite! O teu pedido chegou à mesa.'
              : 'Recebemos o teu pedido. A equipa já foi notificada.'}
          </p>
        </div>
        <div
          data-celebration-line
          className="rounded-lg bg-muted p-3 text-sm"
        >
          <p className="font-medium">Pedido n.º {orderNumber}</p>
          <p className="text-muted-foreground">{tableLabel}</p>
        </div>
        <div data-celebration-action>
          <MotionButton
            type="button"
            className="min-h-11 w-full"
            autoFocus
            whileTap={{ scale: 0.97 }}
            onClick={onDone}
          >
            Continuar
          </MotionButton>
        </div>
      </div>
    </div>
  )
}
