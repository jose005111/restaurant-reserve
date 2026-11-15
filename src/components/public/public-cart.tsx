import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  ClipboardList,
  Minus,
  Plus,
  Send,
  Trash2,
  UtensilsCrossed,
  X,
  ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MotionButton } from '@/components/ui/motion-button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/components/forms/field'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet'
import { useCartStore, EMPTY_CART } from '@/stores/cart-store'
import { useSubmitPublicOrder } from '@/hooks/use-public-orders'
import { orderDetailsSchema } from '@/schemas/public-order'
import type { OrderDetailsValues } from '@/schemas/public-order'
import type { PublicMenu } from '@/types/api'

export function PublicCart({
  token,
  menu,
  onCreated,
}: {
  token: string
  menu: PublicMenu
  onCreated?: (code: string) => Promise<void> | void
}) {
  const cart = useCartStore((state) => state.carts[token] ?? EMPTY_CART)
  const count = cart.lines.reduce((sum, line) => sum + line.quantity, 0)
  const reduceMotion = useReducedMotion()
  return (
    <Sheet>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-2">
          {cart.lastOrderCode && (
            <a
              className="flex min-h-11 items-center gap-2 text-sm text-primary underline"
              href={`/orders/${encodeURIComponent(cart.lastOrderCode)}`}
            >
              <ExternalLink className="size-4" />
              Acompanhar último pedido
            </a>
          )}
          <SheetTrigger asChild>
            <MotionButton
              className="min-h-11 flex-1 shadow-lg"
              whileTap={{ scale: 0.98 }}
              aria-label={`Abrir lista, ${count} ${count === 1 ? 'produto' : 'produtos'}`}
            >
              <ClipboardList className="size-5" />
              Ver lista ({count})
            </MotionButton>
          </SheetTrigger>
        </div>
      </div>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto max-h-[90dvh] max-w-3xl overflow-y-auto rounded-t-xl"
      >
        <motion.div
          className="space-y-4"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.25, ease: 'easeOut' }}
        >
          <SheetHeader className="pr-14">
            <SheetTitle>A tua lista</SheetTitle>
            <SheetDescription>
              Confirma os pratos, as quantidades e os dados da mesa antes de
              enviar.
            </SheetDescription>
          </SheetHeader>
          <SheetClose asChild>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Fechar lista"
              className="absolute right-4 top-4"
            >
              <X />
            </Button>
          </SheetClose>
          <PublicCartForm token={token} menu={menu} onCreated={onCreated} />
        </motion.div>
      </SheetContent>
    </Sheet>
  )
}

export function PublicCartForm({
  token,
  menu,
  onCreated,
}: {
  token: string
  menu: PublicMenu
  onCreated?: (code: string) => Promise<void> | void
}) {
  const cart = useCartStore((state) => state.carts[token] ?? EMPTY_CART)
  const { setQuantity, setNote, remove, setDetails } = useCartStore()
  const submission = useSubmitPublicOrder(token)
  const reduceMotion = useReducedMotion()
  const locked = Boolean(cart.pending) || submission.isPending
  const products = new Map(
    menu.categories.flatMap((category) =>
      category.items.map((item) => [item.id, item] as const),
    ),
  )
  const unavailable = cart.lines.some((line) => !products.has(line.menuItemId))
  const total = cart.lines.reduce(
    (sum, line) =>
      sum + (products.get(line.menuItemId)?.priceCents ?? 0) * line.quantity,
    0,
  )
  const money = new Intl.NumberFormat('pt-AO', {
    style: 'currency',
    currency: menu.restaurant.currency,
  })
  const validTable =
    menu.linkType === 'TABLE'
      ? Boolean(menu.table)
      : menu.tables.some((table) => table.id === cart.tableId)
  const form = useForm<OrderDetailsValues>({
    resolver: zodResolver(orderDetailsSchema),
    defaultValues: {
      guestsCount: cart.guestsCount,
      customerNote: cart.customerNote,
    },
  })
  return (
    <form
      className="space-y-5 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const send = async () => {
          const result = await submission.submit(menu)
          if (result) {
            try {
              if (onCreated) await onCreated(result.publicCode)
              else
                window.location.assign(
                  `/orders/${encodeURIComponent(result.publicCode)}`,
                )
            } catch {
              toast.error(
                'Pedido enviado. Usa a ligação «Acompanhar último pedido» para continuar.',
              )
            }
          }
        }
        if (cart.pending) {
          void send()
          return
        }
        void form.handleSubmit(async (values) => {
          setDetails(token, values)
          await send()
        })(event)
      }}
    >
      {cart.pending && (
        <div
          role="alert"
          className="space-y-2 rounded-lg border bg-muted p-3 text-sm"
        >
          <p>
            Existe uma submissão por confirmar. Repete o envio do mesmo pedido;
            não será criado um duplicado.
          </p>
          <p>
            Os dados estão bloqueados até a resposta do servidor. Se o QR code
            deixou de funcionar, confirma com a equipa antes de criar outro
            pedido.
          </p>
        </div>
      )}
      {cart.lines.length === 0 && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="py-6 text-center text-muted-foreground"
        >
          A tua lista está vazia. Adiciona pratos do menu.
        </motion.p>
      )}
      <motion.ul layout className="space-y-4">
        <AnimatePresence initial={false} mode="popLayout">
          {cart.lines.map((line) => {
            const item = products.get(line.menuItemId)
            const image = item
              ? [...item.images].sort(
                  (a, b) =>
                    Number(b.isPrimary) - Number(a.isPrimary) ||
                    a.sortOrder - b.sortOrder,
                )[0]
              : undefined
            return (
              <motion.li
                key={line.menuItemId}
                layout
                initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{
                  opacity: 0,
                  x: reduceMotion ? 0 : 24,
                  transition: { duration: reduceMotion ? 0 : 0.18 },
                }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 34 }
                }
                className="space-y-3 rounded-xl border bg-card p-3 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {image ? (
                      <img
                        src={image.url}
                        alt={image.altText ?? item?.name ?? line.name}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-muted-foreground">
                        <UtensilsCrossed className="size-6" aria-hidden="true" />
                      </div>
                    )}
                    <span className="absolute right-1.5 bottom-1.5 grid min-w-6 place-items-center rounded-full bg-primary px-1.5 py-0.5 text-[0.65rem] font-semibold text-primary-foreground shadow-sm">
                      {line.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{item?.name ?? line.name}</h3>
                    <p className="text-sm font-medium text-primary">
                      {item
                        ? money.format((item.priceCents * line.quantity) / 100)
                        : 'Produto indisponível — remove-o para continuar'}
                    </p>
                  </div>
                  <MotionButton
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0"
                    aria-label={`Remover ${line.name}`}
                    disabled={locked}
                    whileTap={locked ? undefined : { scale: 0.92 }}
                    onClick={() => remove(token, line.menuItemId)}
                  >
                    <Trash2 className="size-4" />
                  </MotionButton>
                </div>
                <div className="flex items-center gap-2">
                  <MotionButton
                    type="button"
                    variant="outline"
                    className="size-11"
                    aria-label={`Diminuir quantidade de ${line.name}`}
                    disabled={locked || line.quantity <= 1}
                    whileTap={
                      locked || line.quantity <= 1
                        ? undefined
                        : { scale: 0.95 }
                    }
                    onClick={() =>
                      setQuantity(token, line.menuItemId, line.quantity - 1)
                    }
                  >
                    <Minus />
                  </MotionButton>
                  <label
                    className="sr-only"
                    htmlFor={`quantity-${line.menuItemId}`}
                  >
                    Quantidade de {line.name}
                  </label>
                  <Input
                    id={`quantity-${line.menuItemId}`}
                    type="number"
                    min={1}
                    max={99}
                    className="h-11 w-20 text-center"
                    value={line.quantity}
                    disabled={locked}
                    onChange={(event) =>
                      setQuantity(
                        token,
                        line.menuItemId,
                        Number(event.target.value),
                      )
                    }
                  />
                  <MotionButton
                    type="button"
                    variant="outline"
                    className="size-11"
                    aria-label={`Aumentar quantidade de ${line.name}`}
                    disabled={locked || line.quantity >= 99}
                    whileTap={
                      locked || line.quantity >= 99
                        ? undefined
                        : { scale: 0.95 }
                    }
                    onClick={() =>
                      setQuantity(token, line.menuItemId, line.quantity + 1)
                    }
                  >
                    <Plus />
                  </MotionButton>
                </div>
                <Field
                  label={`Nota para ${line.name}`}
                  htmlFor={`note-${line.menuItemId}`}
                  hint="Opcional. Máximo de 255 caracteres."
                >
                  <Textarea
                    id={`note-${line.menuItemId}`}
                    maxLength={255}
                    disabled={locked}
                    value={line.note}
                    onChange={(event) =>
                      setNote(token, line.menuItemId, event.target.value)
                    }
                  />
                </Field>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </motion.ul>
      {menu.linkType === 'TABLE' ? (
        <p className="rounded-lg bg-muted p-3 text-sm">
          Mesa: {menu.table?.label ?? 'Mesa não identificada'}
        </p>
      ) : (
        <Field
          label="Mesa do pedido"
          htmlFor="order-table"
          hint="Obrigatório escolher uma mesa activa."
        >
          <select
            id="order-table"
            className="h-11 w-full rounded-md border bg-background px-3"
            value={cart.tableId}
            disabled={locked}
            onChange={(event) =>
              setDetails(token, { tableId: event.target.value })
            }
          >
            <option value="">Selecciona uma mesa</option>
            {menu.tables.map((table) => (
              <option key={table.id} value={table.id}>
                {table.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field
        label="Número de pessoas"
        htmlFor="order-guests"
        error={form.formState.errors.guestsCount?.message}
      >
        <Input
          id="order-guests"
          type="number"
          min={1}
          max={50}
          disabled={locked}
          {...form.register('guestsCount', {
            valueAsNumber: true,
            onChange: (event) =>
              setDetails(token, {
                guestsCount: Number(event.target.value) || 1,
              }),
          })}
        />
      </Field>
      <Field
        label="Nota geral do pedido"
        htmlFor="order-note"
        hint="Opcional. Máximo de 500 caracteres."
        error={form.formState.errors.customerNote?.message}
      >
        <Textarea
          id="order-note"
          maxLength={500}
          disabled={locked}
          {...form.register('customerNote', {
            onChange: (event) =>
              setDetails(token, { customerNote: event.target.value }),
          })}
        />
      </Field>
      <div className="space-y-2 rounded-lg bg-muted p-4">
        <p className="flex justify-between gap-3 font-semibold">
          <span>Total estimado</span>
          <span>{money.format(total / 100)}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          O servidor confirma os preços e a disponibilidade ao receber o pedido.
          O total final aparece no acompanhamento.
        </p>
      </div>
      {!cart.pending && !validTable && (
        <p role="alert" className="text-sm text-destructive">
          Escolhe uma mesa disponível antes de enviar.
        </p>
      )}
      {!cart.pending && total > 2147483647 && (
        <p role="alert" className="text-sm text-destructive">
          O total excede o limite do pedido. Reduz as quantidades.
        </p>
      )}
      {!cart.pending && unavailable && (
        <p role="alert" className="text-sm text-destructive">
          Há produtos indisponíveis na lista.
        </p>
      )}
      <MotionButton
        type="submit"
        className="min-h-11 w-full"
        disabled={
          submission.isPending ||
          (!cart.pending &&
            (cart.lines.length === 0 ||
              !validTable ||
              unavailable ||
              total > 2147483647))
        }
        whileTap={submission.isPending ? undefined : { scale: 0.98 }}
      >
        <Send className="size-4" />
        {submission.isPending
          ? 'A enviar...'
          : cart.pending
            ? 'Tentar enviar o mesmo pedido'
            : 'Confirmar e enviar pedido'}
      </MotionButton>
      {cart.lastOrderCode && (
        <a
          href={`/orders/${encodeURIComponent(cart.lastOrderCode)}`}
          className="block py-2 text-center text-primary underline"
        >
          Acompanhar último pedido
        </a>
      )}
    </form>
  )
}
