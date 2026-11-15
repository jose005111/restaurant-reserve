import { useEffect, useRef, useState } from "react";
import { Clock, RefreshCw, XCircle } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { OrderCelebration, OrderWaitingAnimation } from "./order-motion";
import { OrderStatusProgress } from "./order-status-progress";
import { OrderTimeline } from "./order-timeline";
import {
  useCancelPublicOrder,
  usePublicOrder,
  isFinalOrderStatus,
} from "@/hooks/use-public-orders";
import { getApiErrorMessage } from "@/lib/api";
import { useCartStore } from "@/stores/cart-store";
import type { PublicOrderStatus } from "@/types/api";
const statusLabels: Record<PublicOrderStatus, string> = {
  PENDING: "Pendente",
  ACCEPTED: "Aceite",
  PREPARING: "Em preparação",
  READY: "Pronto",
  DELIVERED: "Entregue",
  REJECTED: "Rejeitado",
  CANCELLED: "Cancelado",
};
function wasCelebrated(key: string) {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
function markCelebrated(key: string) {
  try {
    sessionStorage.setItem(key, "1");
  } catch {
    return;
  }
}
export function PublicOrderPage({ publicCode }: { publicCode: string }) {
  const query = usePublicOrder(publicCode);
  const preparingAt = query.data?.preparingAt ?? null;
  const cancel = useCancelPublicOrder(publicCode);
  const token = useCartStore(
    (state) =>
      Object.entries(state.carts).find(
        ([, cart]) => cart.lastOrderCode === publicCode,
      )?.[0],
  );
  const reduceMotion = useReducedMotion();
  const [celebration, setCelebration] = useState<
    "confirmed" | "delivered" | null
  >(null);
  const celebrated = useRef({ confirmed: false, delivered: false });
  useEffect(() => {
    const current = query.data;
    if (!current) return;
    const age = Date.now() - new Date(current.createdAt).getTime();
    const type =
      current.status === "DELIVERED"
        ? "delivered"
        : current.status === "PENDING" && age >= 0 && age < 60_000
          ? "confirmed"
          : null;
    if (!type || celebrated.current[type]) return;
    const key = `restaurant-reserve.celebration.${type}.${publicCode}`;
    if (wasCelebrated(key)) return;
    const timer = window.setTimeout(() => {
      celebrated.current[type] = true;
      setCelebration(type);
      markCelebrated(key);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [publicCode, query.data]);
  if (query.isPending)
    return (
      <main
        className="mx-auto min-h-dvh max-w-2xl space-y-4 p-4"
        role="status"
        aria-label="A carregar pedido"
      >
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </main>
    );
  if (!query.data)
    return (
      <main
        className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 p-6"
        role="alert"
      >
        <h1 className="text-xl font-semibold">
          Não foi possível consultar o pedido
        </h1>
        <p>
          {getApiErrorMessage(
            query.error,
            "Verifica o endereço e tenta novamente.",
          )}
        </p>
        <Button onClick={() => void query.refetch()}>
          <RefreshCw className="size-4" />
          Tentar novamente
        </Button>
      </main>
    );
  const order = query.data;
  const money = new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: order.currency,
  });
  return (
    <main className="mx-auto min-h-dvh max-w-2xl space-y-6 p-4 pb-10 sm:p-6">
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">{order.restaurantName}</p>
        <h1 className="text-2xl font-semibold">Pedido n.º {order.number}</h1>
        <p className="text-sm text-muted-foreground">
          {order.tableLabel} · {order.guestsCount}{" "}
          {order.guestsCount === 1 ? "pessoa" : "pessoas"} ·{" "}
          {order.orderDate.split("-").reverse().join("/")}
        </p>
      </header>
      <section className="space-y-3 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-1.5 font-semibold"
          >
            Estado:{" "}
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={order.status}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduceMotion ? 0 : -4 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.2,
                  ease: "easeOut",
                }}
                className="inline-block"
              >
                <Badge>{statusLabels[order.status]}</Badge>
              </motion.span>
            </AnimatePresence>
          </p>
          <Button
            variant="outline"
            className="min-h-11"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw className="size-4" />
            Actualizar estado
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {isFinalOrderStatus(order.status)
            ? "Este pedido foi concluído."
            : query.isLive
              ? "Actualizações em tempo real."
              : "A ligar ao tempo real; actualização automática a cada 15 segundos."}
        </p>
        {order.estimatedPrepMinutes !== null &&
          !isFinalOrderStatus(order.status) && (
            <p className="flex items-center gap-2 text-sm">
              <Clock className="size-4" />
              Preparação estimada: {order.estimatedPrepMinutes} minutos
            </p>
          )}
        {order.rejectionReason && (
          <p role="alert" className="text-sm text-destructive">
            Motivo: {order.rejectionReason}
          </p>
        )}
        {query.isError && (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível actualizar. Os dados apresentados são da última
            consulta.
          </p>
        )}
      </section>
      <OrderStatusProgress
        status={order.status}
        createdAt={order.createdAt}
        acceptedAt={order.acceptedAt}
        preparingAt={preparingAt}
        readyAt={order.readyAt}
        deliveredAt={order.deliveredAt}
      />
      {!isFinalOrderStatus(order.status) && (
        <OrderWaitingAnimation
          status={order.status}
          createdAt={order.createdAt}
          acceptedAt={order.acceptedAt}
          readyAt={order.readyAt}
          estimatedPrepMinutes={order.estimatedPrepMinutes}
        />
      )}
      <section className="space-y-3" aria-label="Produtos do pedido">
        <h2 className="text-lg font-semibold">O teu pedido</h2>
        <motion.ul layout className="divide-y rounded-lg border">
          {order.items.map((item, index) => (
            <motion.li
              key={index}
              layout
              initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.22,
                delay: reduceMotion ? 0 : Math.min(index * 0.04, 0.2),
                ease: "easeOut",
              }}
              className="space-y-1 p-4"
            >
              <div className="flex justify-between gap-3">
                <h3 className="font-medium">
                  {item.quantity} × {item.nameSnapshot}
                </h3>
                <p className="whitespace-nowrap font-medium">
                  {money.format(item.lineTotalCents / 100)}
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                Preço unitário: {money.format(item.unitPriceCents / 100)}
              </p>
              {item.note && (
                <p className="whitespace-pre-line text-sm">Nota: {item.note}</p>
              )}
            </motion.li>
          ))}
        </motion.ul>
        {order.customerNote && (
          <div className="rounded-lg bg-muted p-3 text-sm">
            <p className="font-medium">Nota geral</p>
            <p className="whitespace-pre-line">{order.customerNote}</p>
          </div>
        )}
        <p className="flex justify-between gap-3 rounded-lg bg-muted p-4 text-lg font-semibold">
          <span>Total confirmado</span>
          <span>{money.format(order.totalCents / 100)}</span>
        </p>
      </section>
      <OrderTimeline
        createdAt={order.createdAt}
        acceptedAt={order.acceptedAt}
        preparingAt={preparingAt}
        readyAt={order.readyAt}
        deliveredAt={order.deliveredAt}
        cancelledAt={order.cancelledAt}
      />
      {order.status === "PENDING" && (
        <ConfirmDialog
          destructive
          title="Cancelar este pedido?"
          description="O pedido será cancelado. Esta acção só é possível enquanto estiver pendente."
          confirmLabel="Sim, cancelar pedido"
          trigger={
            <Button
              variant="destructive"
              className="min-h-11 w-full"
              disabled={cancel.isPending}
            >
              <XCircle className="size-4" />
              Cancelar pedido
            </Button>
          }
          onConfirm={async () => {
            await cancel.mutateAsync();
          }}
        />
      )}
      {token && (
        <a
          className="block min-h-11 py-3 text-center text-primary underline"
          href={`/m/${encodeURIComponent(token)}`}
        >
          Voltar ao menu
        </a>
      )}
      {celebration && (
        <OrderCelebration
          type={celebration}
          orderNumber={order.number}
          tableLabel={order.tableLabel}
          onDone={() => setCelebration(null)}
        />
      )}
    </main>
  );
}
