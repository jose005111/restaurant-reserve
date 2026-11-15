import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  ArrowRight,
  BellRing,
  Check,
  CheckCheck,
  ChevronDown,
  CircleX,
  ClipboardList,
  Clock3,
  CookingPot,
  RefreshCw,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useAcceptOrder,
  useChangeOrderStatus,
  useRejectOrder,
  useStaffOrders,
} from "@/hooks/use-staff-orders";
import { useAuthStore } from "@/stores/auth-store";
import { UserRole } from "@/types/api";
import type { StaffOrder, StaffOrderQuery } from "@/types/api";

export const Route = createFileRoute("/app/orders")({
  beforeLoad: () => {
    const role = useAuthStore.getState().user?.role;
    if (role !== UserRole.ADMIN && role !== UserRole.COUNTER)
      throw redirect({ to: "/app" });
  },
  component: OrdersPage,
});

const labels: Record<StaffOrder["status"], string> = {
  PENDING: "Pendente",
  ACCEPTED: "Aceite",
  PREPARING: "Em preparação",
  READY: "Pronto",
  DELIVERED: "Entregue",
  REJECTED: "Rejeitado",
  CANCELLED: "Cancelado",
};

const statusIcons: Record<StaffOrder["status"], typeof Clock3> = {
  PENDING: Clock3,
  ACCEPTED: Check,
  PREPARING: CookingPot,
  READY: BellRing,
  DELIVERED: CheckCheck,
  REJECTED: CircleX,
  CANCELLED: X,
};

const statusStyles: Record<StaffOrder["status"], string> = {
  PENDING: "border-aviso/20 bg-aviso-suave text-aviso-texto",
  ACCEPTED: "border-info/20 bg-info-suave text-info-texto",
  PREPARING: "border-aviso/20 bg-aviso-suave text-aviso-texto",
  READY: "border-sucesso/20 bg-sucesso-suave text-sucesso-texto",
  DELIVERED: "border-border bg-muted text-muted-foreground",
  REJECTED: "border-perigo/20 bg-perigo-suave text-perigo-texto",
  CANCELLED: "border-border bg-muted text-muted-foreground",
};

const dateTime = new Intl.DateTimeFormat("pt-AO", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const money = new Intl.NumberFormat("pt-AO", {
  style: "currency",
  currency: "AOA",
});

const formatMoney = (cents: number) => money.format(cents / 100);

const acceptSchema = z.object({
  estimatedPrepMinutes: z.coerce.number<number>().int().min(1).max(240),
  note: z.string().max(500),
});
const rejectSchema = z.object({
  reason: z.string().trim().min(1, "Indica o motivo").max(255),
});
type AcceptForm = z.infer<typeof acceptSchema>;
type RejectForm = z.infer<typeof rejectSchema>;

function OrdersPage() {
  const [query, setQuery] = useState<StaffOrderQuery>({ page: 1, limit: 20 });
  const { data, isLoading, isError, refetch, isFetching, isLive } =
    useStaffOrders(query);
  const hasFilters = Boolean(query.status || query.date || query.tableId);
  const setFilter = (change: Partial<StaffOrderQuery>) =>
    setQuery((previous) => ({ ...previous, ...change, page: 1 }));
  const clearFilters = () => setQuery({ page: 1, limit: 20 });
  const tables = Array.from(
    new Map(
      data?.items.map((order) => [order.tableId, order.tableLabel]) ?? [],
    ).entries(),
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Operação
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Pedidos
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Acompanha a fila do balcão, actualiza estados e mantém a equipa
            alinhada em tempo real.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={isLive ? "default" : "secondary"}
            className="h-7 gap-1.5 px-2.5"
            aria-live="polite"
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                isLive ? "animate-pulse bg-primary-foreground" : "bg-current",
              )}
            />
            {isLive ? "Em direto" : "Sincronização 15s"}
          </Badge>
          <Button
            variant="outline"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
            Actualizar
          </Button>
        </div>
      </section>

      <section
        aria-label="Filtros de pedidos"
        className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="order-status">Estado</Label>
            <select
              id="order-status"
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              value={query.status ?? ""}
              onChange={(event) =>
                setFilter({
                  status: (event.target.value ||
                    undefined) as StaffOrderQuery["status"],
                })
              }
            >
              <option value="">Todos os estados</option>
              {Object.entries(labels).map(([status, label]) => (
                <option key={status} value={status}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="order-date">Data</Label>
            <Input
              id="order-date"
              type="date"
              className="h-10"
              value={query.date ?? ""}
              onChange={(event) =>
                setFilter({ date: event.target.value || undefined })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="order-table">Mesa</Label>
            <select
              id="order-table"
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              value={query.tableId ?? ""}
              onChange={(event) =>
                setFilter({ tableId: event.target.value || undefined })
              }
            >
              <option value="">Todas as mesas</option>
              {query.tableId &&
                !tables.some(([id]) => id === query.tableId) && (
                  <option value={query.tableId}>Mesa seleccionada</option>
                )}
              {tables.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-10"
            disabled={!hasFilters}
            onClick={clearFilters}
          >
            <X className="size-4" />
            Limpar filtros
          </Button>
        </div>
      </section>

      {isLoading ? (
        <OrderListSkeleton />
      ) : isError ? (
        <section
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6"
        >
          <p className="font-medium">Não foi possível carregar os pedidos.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Verifica a ligação e tenta novamente.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => void refetch()}
          >
            Tentar novamente
          </Button>
        </section>
      ) : data?.items.length ? (
        <section
          aria-label="Lista de pedidos"
          className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-base font-bold">Fila de pedidos</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.items.length} nesta página · {data.meta.total} no total
              </p>
            </div>
            <Badge variant="outline">
              {query.status ? labels[query.status] : "Todos os estados"}
            </Badge>
          </div>

          <div className="hidden grid-cols-[minmax(170px,1.1fr)_130px_minmax(180px,1.5fr)_110px_minmax(250px,auto)] gap-4 border-b border-border bg-muted/40 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground xl:grid">
            <span>Pedido</span>
            <span>Estado</span>
            <span>Resumo</span>
            <span>Total</span>
            <span className="text-right">Acções</span>
          </div>

          <ul className="divide-y divide-border/70">
            <AnimatePresence initial={false}>
              {data.items.map((order, index) => (
                <OrderRow key={order.id} order={order} index={index} />
              ))}
            </AnimatePresence>
          </ul>
        </section>
      ) : (
        <section className="rounded-2xl border border-border bg-card p-10 text-center shadow-sm">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ClipboardList className="size-5" />
          </span>
          <h2 className="mt-4 text-base font-semibold">
            Nenhum pedido encontrado
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {hasFilters
              ? "Ajusta os filtros ou limpa a pesquisa para ver a fila completa."
              : "Os novos pedidos aparecem aqui automaticamente."}
          </p>
          {hasFilters ? (
            <Button variant="outline" className="mt-4" onClick={clearFilters}>
              Limpar filtros
            </Button>
          ) : null}
        </section>
      )}

      {data && data.meta.totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button
            variant="outline"
            disabled={query.page === 1}
            onClick={() =>
              setQuery((value) => ({ ...value, page: (value.page ?? 1) - 1 }))
            }
          >
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {data.meta.page} de {data.meta.totalPages}
          </span>
          <Button
            variant="outline"
            disabled={query.page === data.meta.totalPages}
            onClick={() =>
              setQuery((value) => ({ ...value, page: (value.page ?? 1) + 1 }))
            }
          >
            Seguinte
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function OrderListSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
      role="status"
      aria-label="A carregar pedidos"
    >
      <div className="border-b border-border px-5 py-4">
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        <div className="mt-2 h-3 w-48 animate-pulse rounded bg-muted" />
      </div>
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 border-b border-border/70 px-5 py-5 last:border-0"
        >
          <div className="size-10 animate-pulse rounded-xl bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-40 animate-pulse rounded bg-muted" />
            <div className="h-3 w-56 animate-pulse rounded bg-muted" />
          </div>
          <div className="h-7 w-24 animate-pulse rounded-full bg-muted" />
        </div>
      ))}
    </div>
  );
}

function OrderRow({ order, index }: { order: StaffOrder; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const [action, setAction] = useState<"accept" | "reject" | null>(null);
  const reduceMotion = useReducedMotion();
  const accept = useAcceptOrder();
  const reject = useRejectOrder();
  const change = useChangeOrderStatus();
  const acceptForm = useForm<AcceptForm>({
    resolver: zodResolver(acceptSchema),
    defaultValues: { estimatedPrepMinutes: 30, note: "" },
  });
  const rejectForm = useForm<RejectForm>({
    resolver: zodResolver(rejectSchema),
    defaultValues: { reason: "" },
  });
  const StatusIcon = statusIcons[order.status];
  const next =
    order.status === "ACCEPTED"
      ? "PREPARING"
      : order.status === "PREPARING"
        ? "READY"
        : order.status === "READY"
          ? "DELIVERED"
          : null;
  const nextLabel =
    next === "PREPARING"
      ? "Iniciar preparação"
      : next === "READY"
        ? "Marcar pronto"
        : "Marcar entregue";
  const busy = accept.isPending || reject.isPending || change.isPending;
  const itemsSummary = order.items
    .slice(0, 3)
    .map((item) => `${item.quantity}× ${item.nameSnapshot}`)
    .join(" · ");
  const extraItems = order.items.length - 3;
  const openAction = (nextAction: "accept" | "reject") => {
    setAction((current) => (current === nextAction ? null : nextAction));
    setExpanded(true);
  };

  return (
    <motion.li
      layout
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { duration: 0.28, delay: Math.min(index * 0.035, 0.18) }
      }
      className="group relative"
    >
      <div className="grid gap-4 px-4 py-4 transition-colors hover:bg-muted/25 sm:px-5 xl:grid-cols-[minmax(170px,1.1fr)_130px_minmax(180px,1.5fr)_110px_minmax(250px,auto)] xl:items-center">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
            {String(order.number).padStart(3, "0")}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold">
                {order.tableLabel}
              </p>
              <span className="xl:hidden">
                <StatusBadge status={order.status} icon={StatusIcon} />
              </span>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span>{dateTime.format(new Date(order.createdAt))}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Users className="size-3" />
                {order.guestsCount}
              </span>
            </p>
          </div>
        </div>

        <div className="hidden xl:block">
          <StatusBadge status={order.status} icon={StatusIcon} />
          <p className="mt-1.5 text-xs text-muted-foreground">
            {order.estimatedPrepMinutes
              ? `Previsão ${order.estimatedPrepMinutes} min`
              : "Sem previsão"}
          </p>
        </div>

        <div className="min-w-0">
          <p className="line-clamp-2 text-sm">{itemsSummary}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {order.items.length}{" "}
            {order.items.length === 1 ? "artigo" : "artigos"}
            {extraItems > 0 ? ` · +${extraItems}` : ""}
            {order.customerNote ? " · nota do cliente" : ""}
          </p>
        </div>

        <p className="text-sm font-semibold">
          <span className="mr-2 text-xs font-normal text-muted-foreground xl:hidden">
            Total
          </span>
          {formatMoney(order.totalCents)}
        </p>

        <div className="flex flex-wrap items-center gap-2 xl:justify-end">
          {order.status === "PENDING" ? (
            <>
              <Button
                size="sm"
                disabled={busy}
                aria-label={`Aceitar pedido ${order.number}`}
                onClick={() => openAction("accept")}
              >
                <Check className="size-4" />
                Aceitar
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={busy}
                aria-label={`Rejeitar pedido ${order.number}`}
                onClick={() => openAction("reject")}
              >
                <CircleX className="size-4" />
                Rejeitar
              </Button>
            </>
          ) : null}
          {next ? (
            <Button
              size="sm"
              disabled={busy}
              aria-label={`${nextLabel}: pedido ${order.number}`}
              onClick={() =>
                change.mutate({ id: order.id, input: { status: next } })
              }
            >
              <ArrowRight className="size-4" />
              {nextLabel}
            </Button>
          ) : null}
          {(order.status === "ACCEPTED" || order.status === "PREPARING") && (
            <ConfirmDialog
              trigger={
                <Button size="sm" variant="outline" disabled={busy}>
                  Cancelar
                </Button>
              }
              title="Cancelar pedido"
              description="Esta acção cancela o pedido e informa o cliente no acompanhamento."
              confirmLabel="Cancelar pedido"
              destructive
              onConfirm={async () => {
                await change.mutateAsync({
                  id: order.id,
                  input: { status: "CANCELLED" },
                });
              }}
            />
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={
              expanded
                ? `Ocultar detalhes do pedido ${order.number}`
                : `Ver detalhes do pedido ${order.number}`
            }
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                expanded && "rotate-180",
              )}
            />
          </Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            key="details"
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduceMotion ? { height: 0, opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.24, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border bg-muted/25 px-4 py-5 sm:px-5">
              <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Itens do pedido
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {order.items.map((item, itemIndex) => (
                      <li
                        key={`${item.nameSnapshot}-${itemIndex}`}
                        className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium">
                            <span className="mr-1.5 text-primary">
                              {item.quantity}×
                            </span>
                            {item.nameSnapshot}
                          </p>
                          {item.note ? (
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {item.note}
                            </p>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-sm font-medium">
                          {formatMoney(item.lineTotalCents)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Detalhes
                    </h3>
                    <dl className="mt-3 space-y-2 text-sm">
                      <DetailRow
                        label="Criado"
                        value={dateTime.format(new Date(order.createdAt))}
                      />
                      <DetailRow
                        label="Aceite"
                        value={
                          order.acceptedAt
                            ? dateTime.format(new Date(order.acceptedAt))
                            : "—"
                        }
                      />
                      <DetailRow
                        label="Preparo"
                        value={
                          order.preparingAt
                            ? dateTime.format(new Date(order.preparingAt))
                            : "—"
                        }
                      />
                      <DetailRow
                        label="Pronto"
                        value={
                          order.readyAt
                            ? dateTime.format(new Date(order.readyAt))
                            : "—"
                        }
                      />
                    </dl>
                  </div>
                  {order.customerNote ? (
                    <Note label="Nota do cliente" value={order.customerNote} />
                  ) : null}
                  {order.staffNote ? (
                    <Note label="Nota interna" value={order.staffNote} />
                  ) : null}
                  {order.rejectionReason ? (
                    <Note
                      label="Motivo da rejeição"
                      value={order.rejectionReason}
                    />
                  ) : null}
                </div>
              </div>

              {action === "accept" ? (
                <form
                  className="mt-5 grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[160px_1fr_auto] sm:items-end"
                  onSubmit={acceptForm.handleSubmit(async (values) => {
                    try {
                      await accept.mutateAsync({
                        id: order.id,
                        input: {
                          estimatedPrepMinutes: values.estimatedPrepMinutes,
                          note: values.note || undefined,
                        },
                      });
                      setAction(null);
                    } catch {
                      /* A mutação apresenta o erro da API. */
                    }
                  })}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor={`minutes-${order.id}`}>
                      Tempo estimado (min)
                    </Label>
                    <Input
                      id={`minutes-${order.id}`}
                      type="number"
                      min="1"
                      max="240"
                      {...acceptForm.register("estimatedPrepMinutes")}
                    />
                    {acceptForm.formState.errors.estimatedPrepMinutes ? (
                      <p role="alert" className="text-xs text-destructive">
                        Indica 1 a 240 minutos.
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`note-${order.id}`}>
                      Nota interna (opcional)
                    </Label>
                    <Textarea
                      id={`note-${order.id}`}
                      rows={1}
                      {...acceptForm.register("note")}
                    />
                  </div>
                  <Button type="submit" disabled={busy}>
                    Confirmar aceitação
                  </Button>
                </form>
              ) : null}

              {action === "reject" ? (
                <form
                  className="mt-5 grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[1fr_auto] sm:items-end"
                  onSubmit={rejectForm.handleSubmit(async (values) => {
                    try {
                      await reject.mutateAsync({
                        id: order.id,
                        input: values,
                      });
                      setAction(null);
                    } catch {
                      /* A mutação apresenta o erro da API. */
                    }
                  })}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor={`reason-${order.id}`}>
                      Motivo da rejeição
                    </Label>
                    <Textarea
                      id={`reason-${order.id}`}
                      rows={2}
                      {...rejectForm.register("reason")}
                    />
                    {rejectForm.formState.errors.reason ? (
                      <p role="alert" className="text-xs text-destructive">
                        {rejectForm.formState.errors.reason.message}
                      </p>
                    ) : null}
                  </div>
                  <Button type="submit" variant="destructive" disabled={busy}>
                    Confirmar rejeição
                  </Button>
                </form>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.li>
  );
}

function StatusBadge({
  status,
  icon: Icon,
}: {
  status: StaffOrder["status"];
  icon: typeof Clock3;
}) {
  return (
    <Badge className={cn("h-6 gap-1 px-2", statusStyles[status])}>
      <Icon className="size-3" aria-hidden="true" />
      {labels[status]}
    </Badge>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function Note({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 rounded-xl border border-border bg-card px-3 py-2 text-sm">
        {value}
      </p>
    </div>
  );
}
