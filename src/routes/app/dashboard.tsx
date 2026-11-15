import { useMemo, useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import {
  ArrowRight,
  Banknote,
  BellRing,
  Check,
  CheckCheck,
  ChevronRight,
  CircleX,
  ClipboardList,
  Clock3,
  CookingPot,
  ReceiptText,
  RefreshCw,
  Timer,
  X,
} from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useOperationsDashboard } from "@/hooks/use-reports";
import { getApiErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { UserRole } from "@/types/api";
import type {
  OperationsDashboard,
  OperationsDashboardOrder,
  ReportQuery,
} from "@/types/api";

export const Route = createFileRoute("/app/dashboard")({
  beforeLoad: () => {
    const role = useAuthStore.getState().user?.role;
    if (role !== UserRole.ADMIN && role !== UserRole.COUNTER) {
      throw redirect({ to: "/app" });
    }
  },
  component: OperationsDashboardPage,
});

const statusLabels: Record<OperationsDashboardOrder["status"], string> = {
  PENDING: "Pendente",
  ACCEPTED: "Aceite",
  PREPARING: "Em preparação",
  READY: "Pronto",
  DELIVERED: "Entregue",
  REJECTED: "Rejeitado",
  CANCELLED: "Cancelado",
};

const statusIcons: Record<
  OperationsDashboardOrder["status"],
  typeof Clock3
> = {
  PENDING: Clock3,
  ACCEPTED: Check,
  PREPARING: CookingPot,
  READY: BellRing,
  DELIVERED: CheckCheck,
  REJECTED: CircleX,
  CANCELLED: X,
};

const statusStyles: Record<OperationsDashboardOrder["status"], string> = {
  PENDING: "border-aviso/20 bg-aviso-suave text-aviso-texto",
  ACCEPTED: "border-info/20 bg-info-suave text-info-texto",
  PREPARING: "border-aviso/20 bg-aviso-suave text-aviso-texto",
  READY: "border-sucesso/20 bg-sucesso-suave text-sucesso-texto",
  DELIVERED: "border-border bg-muted text-muted-foreground",
  REJECTED: "border-perigo/20 bg-perigo-suave text-perigo-texto",
  CANCELLED: "border-border bg-muted text-muted-foreground",
};

const flowStatuses = [
  "PENDING",
  "ACCEPTED",
  "PREPARING",
  "READY",
  "DELIVERED",
] as const;

const rangeOptions = [
  { label: "Hoje", days: 1 },
  { label: "7 dias", days: 7 },
  { label: "30 dias", days: 30 },
] as const;

type RangeDays = (typeof rangeOptions)[number]["days"];

function todayInLuanda(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Luanda",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function queryForDays(days: RangeDays): ReportQuery {
  const to = todayInLuanda();
  const from = new Date(
    Date.parse(`${to}T00:00:00Z`) - (days - 1) * 86_400_000,
  )
    .toISOString()
    .slice(0, 10);
  return { from, to };
}

function formatDuration(minutes: number | null): string {
  if (minutes === null) return "—";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining ? `${hours}h ${remaining}min` : `${hours}h`;
}

function formatDay(date: string): string {
  return format(new Date(`${date}T12:00:00`), "dd MMM", { locale: pt });
}

function formatRecentTime(value: string | Date): string {
  return format(new Date(value), "dd/MM · HH:mm", { locale: pt });
}

function OperationsDashboardPage() {
  const [range, setRange] = useState<RangeDays>(1);
  const query = useMemo(() => queryForDays(range), [range]);
  const { data, isLoading, isError, error, isFetching, refetch } =
    useOperationsDashboard(query);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Operação
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Dashboard operacional
          </h1>
          <p className="text-sm text-muted-foreground">
            Acompanha o fluxo dos pedidos, os tempos de resposta e a atividade
            realizada pela equipa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-border bg-card p-1">
            {rangeOptions.map((option) => (
              <Button
                key={option.days}
                type="button"
                size="sm"
                variant={range === option.days ? "default" : "ghost"}
                onClick={() => setRange(option.days)}
                aria-pressed={range === option.days}
              >
                {option.label}
              </Button>
            ))}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={cn(isFetching && "animate-spin")} />
            Atualizar
          </Button>
        </div>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : isError ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p role="alert" className="text-sm text-destructive">
              {getApiErrorMessage(
                error,
                "Não foi possível carregar o dashboard operacional",
              )}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => void refetch()}
            >
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      ) : data ? (
        <DashboardContent data={data} />
      ) : null}
    </div>
  );
}

function DashboardContent({ data }: { data: OperationsDashboard }) {
  const money = new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: data.currency,
  });
  const formatMoney = (cents: number | null) =>
    cents === null ? "—" : money.format(cents / 100);
  const statusCount = (status: OperationsDashboardOrder["status"]) =>
    data.statusCounts.find((item) => item.status === status)?.count ?? 0;
  const cancelledTotal = data.cancelledCount + data.rejectedCount;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          label="Pedidos recebidos"
          value={String(data.ordersCount)}
          description="No período selecionado"
          icon={<ClipboardList />}
        />
        <StatCard
          label="Em curso"
          value={String(data.activeCount)}
          description="Pendentes, aceites, preparação e prontos"
          icon={<Clock3 />}
        />
        <StatCard
          label="Concluídos"
          value={String(data.completedCount)}
          description="Entregues ao cliente"
          icon={<CheckCheck />}
        />
        <StatCard
          label="Cancelados"
          value={String(cancelledTotal)}
          description={`${data.rejectedCount} rejeitado(s)`}
          icon={<CircleX />}
          tone="danger"
        />
        <StatCard
          label="Vendas"
          value={formatMoney(data.salesCents)}
          description="Pedidos aceites e concluídos"
          icon={<Banknote />}
          tone="success"
        />
        <StatCard
          label="Ticket médio"
          value={formatMoney(data.averageTicketCents)}
          description="Por pedido faturado"
          icon={<ReceiptText />}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Fluxo dos pedidos</CardTitle>
            <CardDescription>
              Distribuição por estado desde a entrada até à entrega.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-2 sm:grid-cols-5">
              {flowStatuses.map((status, index) => {
                const Icon = statusIcons[status];
                return (
                  <div
                    key={status}
                    className="relative rounded-xl border border-border bg-muted/35 p-3"
                  >
                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                      <Icon className="size-3.5" aria-hidden="true" />
                      <span className="truncate">{statusLabels[status]}</span>
                    </div>
                    <p className="mt-2 text-2xl font-semibold tracking-tight">
                      {statusCount(status)}
                    </p>
                    {index < flowStatuses.length - 1 ? (
                      <ChevronRight
                        className="absolute -right-2 top-1/2 hidden size-4 -translate-y-1/2 text-muted-foreground sm:block"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge className={cn("gap-1", statusStyles.REJECTED)}>
                <CircleX className="size-3" aria-hidden="true" />
                Rejeitados: {data.rejectedCount}
              </Badge>
              <Badge className={cn("gap-1", statusStyles.CANCELLED)}>
                <X className="size-3" aria-hidden="true" />
                Cancelados: {data.cancelledCount}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tempos do fluxo</CardTitle>
            <CardDescription>
              Média entre os principais momentos do pedido.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            <TimeMetric
              label="Receção"
              description="Criação → aceite"
              value={formatDuration(data.averageAcceptanceMinutes)}
            />
            <TimeMetric
              label="Preparação"
              description="Aceite → pronto"
              value={formatDuration(data.averagePreparationMinutes)}
            />
            <TimeMetric
              label="Entrega"
              description="Pronto → entregue"
              value={formatDuration(data.averageDeliveryMinutes)}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Atividade por hora</CardTitle>
          <CardDescription>
            Pedidos criados em cada hora, no fuso de Luanda.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HourlyChart hours={data.hours} />
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Evolução diária</CardTitle>
            <CardDescription>
              Pedidos e vendas por dia no período selecionado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DailyEvolution data={data} formatMoney={formatMoney} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Atividade recente</CardTitle>
              <CardDescription>
                Os últimos pedidos movimentados no período.
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/app/orders">
                Ver pedidos
                <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <RecentOrders
              orders={data.recentOrders}
              formatMoney={formatMoney}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function StatCard({
  label,
  value,
  description,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  description: string;
  icon: React.ReactNode;
  tone?: "default" | "danger" | "success";
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 pt-5">
        <div className="min-w-0">
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 truncate text-2xl font-semibold tracking-tight">
            {value}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4",
            tone === "danger" && "bg-perigo-suave text-perigo-texto",
            tone === "success" && "bg-sucesso-suave text-sucesso-texto",
          )}
        >
          {icon}
        </span>
      </CardContent>
    </Card>
  );
}

function TimeMetric({
  label,
  description,
  value,
}: {
  label: string;
  description: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-muted/35 p-3">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <Timer className="size-3.5" aria-hidden="true" />
        {label}
      </div>
      <p className="mt-2 text-xl font-semibold tracking-tight">{value}</p>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

function HourlyChart({
  hours,
}: {
  hours: OperationsDashboard["hours"];
}) {
  const max = Math.max(1, ...hours.map((hour) => hour.ordersCount));

  return (
    <div>
      <div className="flex h-40 items-end gap-1">
        {hours.map((hour) => {
          const height = (hour.ordersCount / max) * 100;
          return (
            <div
              key={hour.hour}
              className="group flex h-full flex-1 flex-col justify-end"
              title={`${String(hour.hour).padStart(2, "0")}:00 · ${hour.ordersCount} pedido(s)`}
            >
              <div className="flex h-full items-end rounded-md bg-muted/50">
                <div
                  role="meter"
                  aria-label={`Pedidos às ${String(hour.hour).padStart(2, "0")}:00`}
                  aria-valuemin={0}
                  aria-valuemax={max}
                  aria-valuenow={hour.ordersCount}
                  className={cn(
                    "w-full rounded-md transition-colors",
                    hour.ordersCount > 0
                      ? "bg-primary/80 group-hover:bg-primary"
                      : "bg-transparent",
                  )}
                  style={{ height: hour.ordersCount > 0 ? `${height}%` : 0 }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1">
        {hours.map((hour) => (
          <span
            key={hour.hour}
            className={cn(
              "flex-1 text-center text-[10px] text-muted-foreground",
              hour.hour % 3 === 0 ? "opacity-100" : "opacity-0 sm:opacity-40",
            )}
          >
            {String(hour.hour).padStart(2, "0")}
          </span>
        ))}
      </div>
    </div>
  );
}

function DailyEvolution({
  data,
  formatMoney,
}: {
  data: OperationsDashboard;
  formatMoney: (cents: number | null) => string;
}) {
  const max = Math.max(1, ...data.days.map((day) => day.ordersCount));

  return (
    <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
      {data.days.map((day) => (
        <div
          key={day.date}
          className="grid grid-cols-[3.5rem_minmax(0,1fr)_4.5rem] items-center gap-x-3 gap-y-1"
        >
          <span className="text-sm capitalize text-muted-foreground">
            {formatDay(day.date)}
          </span>
          <div
            role="meter"
            aria-label={`Pedidos de ${day.date}`}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={day.ordersCount}
            className="h-2.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(day.ordersCount / max) * 100}%` }}
            />
          </div>
          <span className="text-right text-sm font-medium">
            {day.ordersCount} ped.
          </span>
          <span className="col-start-2 text-xs text-muted-foreground">
            {day.deliveredCount} entregue(s) · {day.cancelledCount} cancelado(s)
          </span>
          <span className="col-start-3 text-right text-xs text-muted-foreground">
            {formatMoney(day.salesCents)}
          </span>
        </div>
      ))}
    </div>
  );
}

function RecentOrders({
  orders,
  formatMoney,
}: {
  orders: OperationsDashboardOrder[];
  formatMoney: (cents: number | null) => string;
}) {
  if (orders.length === 0) {
    return (
      <div className="py-10 text-center">
        <ClipboardList className="mx-auto size-7 text-muted-foreground" />
        <p className="mt-2 text-sm text-muted-foreground">
          Ainda não há pedidos neste período.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Pedido</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Atualizado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.id}>
              <TableCell>
                <p className="font-medium">#{order.number}</p>
                <p className="text-xs text-muted-foreground">
                  {order.tableLabel} · {order.guestsCount} pessoa(s)
                </p>
              </TableCell>
              <TableCell>
                <StatusBadge status={order.status} />
              </TableCell>
              <TableCell className="text-right font-medium">
                {formatMoney(order.totalCents)}
              </TableCell>
              <TableCell className="text-right text-xs text-muted-foreground">
                {formatRecentTime(order.updatedAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: OperationsDashboardOrder["status"];
}) {
  const Icon = statusIcons[status];
  return (
    <Badge className={cn("h-6 gap-1 px-2", statusStyles[status])}>
      <Icon className="size-3" aria-hidden="true" />
      {statusLabels[status]}
    </Badge>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
