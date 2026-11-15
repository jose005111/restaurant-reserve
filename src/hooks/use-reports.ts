import { useQuery } from "@tanstack/react-query";
import { getOperationsDashboard, getReportSummary } from "@/services/reports";
import { useAuthStore } from "@/stores/auth-store";
import { UserRole } from "@/types/api";
import type { OperationsDashboard, ReportQuery } from "@/types/api";

export const reportKeys = {
  summary: (tenant: string | null, query: ReportQuery) =>
    ["reports", tenant, "summary", query] as const,
  dashboard: (tenant: string | null, query: ReportQuery) =>
    ["reports", tenant, "dashboard", query] as const,
};

export function useReportSummary(query: ReportQuery) {
  const user = useAuthStore((state) => state.user);
  const tenant = user?.restaurantId ?? null;
  return useQuery({
    queryKey: reportKeys.summary(tenant, query),
    queryFn: ({ signal }) => getReportSummary(query, signal),
    enabled: user?.role === UserRole.ADMIN && Boolean(tenant),
    staleTime: 30_000,
  });
}

export function useOperationsDashboard(query: ReportQuery) {
  const user = useAuthStore((state) => state.user);
  const tenant = user?.restaurantId ?? null;
  const enabled =
    Boolean(tenant) &&
    (user?.role === UserRole.ADMIN || user?.role === UserRole.COUNTER);

  return useQuery<OperationsDashboard>({
    queryKey: reportKeys.dashboard(tenant, query),
    queryFn: ({ signal }) => getOperationsDashboard(query, signal),
    enabled,
    staleTime: 30_000,
    refetchInterval: enabled ? 30_000 : false,
  });
}
