import type { DashboardMetrics } from "@inventory/shared";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card from "@/app/(components)/Card";
import { cssColor } from "@/theme/tokens";
import {
  formatCompactCurrency,
  formatCurrency,
  formatWholeCurrency,
} from "@/lib/currency";
import { ChangeBadge, formatBucketLabel, formatBucketTick } from "./format";

const tick = { fontSize: 12, fill: cssColor("faint") };
const bestLabels = { day: "Best day", week: "Best week", month: "Best month" };

const SalesPurchasesCard = ({ data }: { data: DashboardMetrics }) => {
  const { kpis, salesSeries, purchaseSeries } = data;
  const { interval } = data.range;
  const purchasesByDate = new Map(
    purchaseSeries.map((point) => [point.date, point.total])
  );
  const series = salesSeries.map(({ date, revenue }) => ({
    date,
    revenue,
    purchases: purchasesByDate.get(date) ?? 0,
  }));
  const best = salesSeries.reduce((top, point) =>
    point.revenue > top.revenue ? point : top
  );
  const isEmpty = kpis.revenue.current === 0 && kpis.purchases.current === 0;

  return (
    <Card
      title="Sales and purchases"
      className="lg:col-span-2"
      aside={
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-bloom" aria-hidden />
            Revenue {formatWholeCurrency(kpis.revenue.current)}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-brand" aria-hidden />
            Purchases {formatWholeCurrency(kpis.purchases.current)}
            <ChangeBadge change={kpis.purchases.changePercent} invert />
          </li>
        </ul>
      }
      footer={
        <>
          <span>
            {kpis.sales.current.toLocaleString()} sales,{" "}
            {kpis.unitsSold.current.toLocaleString()} units
          </span>
          {best.revenue > 0 && (
            <span>
              {bestLabels[interval]}{" "}
              <b className="font-semibold text-ink">
                {formatBucketLabel(best.date, interval)},{" "}
                {formatWholeCurrency(best.revenue)}
              </b>
            </span>
          )}
        </>
      }
    >
      {isEmpty ? (
        <p className="flex h-64 items-center justify-center px-4 text-center text-muted">
          No sales or purchases in this period. Try a longer one.
        </p>
      ) : (
        <div className="h-64 pb-2 pr-3 lg:h-full lg:min-h-[288px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} barGap={1} margin={{ top: 8 }}>
              <CartesianGrid vertical={false} stroke={cssColor("line")} />
              <XAxis
                dataKey="date"
                tickFormatter={(value) => formatBucketTick(value, interval)}
                tick={tick}
                tickLine={false}
                axisLine={{ stroke: cssColor("line") }}
                minTickGap={16}
              />
              <YAxis
                tickFormatter={formatCompactCurrency}
                tick={tick}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: cssColor("sunken") }}
                contentStyle={{
                  backgroundColor: cssColor("surface"),
                  borderColor: cssColor("line"),
                  borderRadius: 9,
                }}
                labelStyle={{ fontWeight: 600 }}
                formatter={(value: number, name) => [
                  formatCurrency(value),
                  name,
                ]}
                labelFormatter={(label) => formatBucketLabel(label, interval)}
              />
              <Bar
                dataKey="revenue"
                name="Revenue"
                fill={cssColor("bloom")}
                radius={[2, 2, 0, 0]}
                maxBarSize={24}
              />
              <Bar
                dataKey="purchases"
                name="Purchases"
                fill={cssColor("brand")}
                radius={[2, 2, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
};

export default SalesPurchasesCard;
