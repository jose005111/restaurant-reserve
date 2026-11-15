import { api } from "@/lib/api";
import type {
  OperationsDashboard,
  ReportQuery,
  ReportSummary,
} from "@/types/api";

export async function getReportSummary(
  params: ReportQuery,
  signal?: AbortSignal,
): Promise<ReportSummary> {
  return (await api.get<ReportSummary>("/reports/summary", { params, signal }))
    .data;
}

export async function getOperationsDashboard(
  params: ReportQuery,
  signal?: AbortSignal,
): Promise<OperationsDashboard> {
  return (
    await api.get<OperationsDashboard>("/reports/dashboard", {
      params,
      signal,
    })
  ).data;
}
