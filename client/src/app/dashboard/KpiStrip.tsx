import type { ReactNode } from "react";
import type { DashboardMetrics } from "@inventory/shared";
import {
  formatCompactCurrency,
  formatCurrency,
  formatWholeCurrency,
} from "@/lib/currency";
import { ChangeBadge } from "./format";
import Sparkline from "./Sparkline";

type KpiProps = {
  label: string;
  value: string;
  detail: ReactNode;
  /** Percent change vs the previous period; omit for point-in-time figures. */
  change?: number | null;
  trend?: number[];
};

const Kpi = ({ label, value, detail, change, trend }: KpiProps) => (
  <div className="min-w-0 bg-surface p-4">
    <dt className="text-[13px] text-muted">{label}</dt>
    <dd className="mt-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-2xl font-semibold leading-tight md:text-3xl">
          {value}
        </span>
        {trend && <Sparkline values={trend} />}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        {change !== undefined && <ChangeBadge change={change} />}
        {detail}
      </div>
    </dd>
  </div>
);

const KpiStrip = ({ data }: { data: DashboardMetrics }) => {
  const { kpis, salesSeries, inventory } = data;
  return (
    // The 1px gaps over a line-coloured background draw the rules between cells.
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line lg:grid-cols-4">
      <Kpi
        label="Revenue"
        value={formatWholeCurrency(kpis.revenue.current)}
        change={kpis.revenue.changePercent}
        detail={`vs ${formatWholeCurrency(kpis.revenue.previous)}`}
        trend={salesSeries.map((point) => point.revenue)}
      />
      <Kpi
        label="Sales"
        value={kpis.sales.current.toLocaleString()}
        change={kpis.sales.changePercent}
        detail={`Average ${formatCurrency(kpis.averageSale.current)}`}
        trend={salesSeries.map((point) => point.sales)}
      />
      <Kpi
        label="Units sold"
        value={kpis.unitsSold.current.toLocaleString()}
        change={kpis.unitsSold.changePercent}
        detail={`${kpis.unitsPurchased.current.toLocaleString()} purchased`}
        trend={salesSeries.map((point) => point.units)}
      />
      <Kpi
        label="Stock value right now"
        value={formatCompactCurrency(inventory.stockValue)}
        detail={`${inventory.lowStock} to reorder, ${inventory.outOfStock} out of stock`}
      />
    </dl>
  );
};

export default KpiStrip;
