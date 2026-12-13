import type { DashboardRange } from "@inventory/shared";
import { useGetDashboardMetricsQuery } from "@/state/api";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChangeBadge,
  formatBucketLabel,
  formatBucketTick,
  formatCompactCurrency,
  formatCurrency,
} from "./format";

const CardSalesSummary = ({ range }: { range: DashboardRange }) => {
  const { data, isLoading, isError } = useGetDashboardMetricsQuery(range);

  if (isError) {
    return <div className="m-5">Failed to fetch data</div>;
  }

  const series = data?.salesSeries ?? [];
  const interval = data?.range.interval ?? "day";
  const best = series.reduce<(typeof series)[number] | null>(
    (top, point) =>
      point.revenue > 0 && (!top || point.revenue > top.revenue) ? point : top,
    null
  );
  const bestLabel = { day: "Best day", week: "Best week", month: "Best month" }[
    interval
  ];

  return (
    <div className="row-span-3 xl:row-span-6 bg-white shadow-md rounded-2xl flex flex-col justify-between">
      {isLoading || !data ? (
        <div className="m-5">Loading...</div>
      ) : (
        <>
          {/* HEADER */}
          <div>
            <h2 className="text-lg font-semibold mb-2 px-7 pt-5">
              Sales Summary
            </h2>
            <hr />
          </div>

          {/* BODY */}
          <div>
            <div className="mb-6 px-7 mt-5">
              <p className="text-xs text-gray-400">Revenue</p>
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-extrabold">
                  {formatCompactCurrency(data.kpis.revenue.current)}
                </span>
                <ChangeBadge change={data.kpis.revenue.changePercent} />
              </div>
            </div>
            <ResponsiveContainer width="100%" height={350} className="px-7">
              <BarChart
                data={series}
                margin={{ top: 0, right: 0, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => formatBucketTick(value, interval)}
                  tick={{ fontSize: 12 }}
                  minTickGap={12}
                />
                <YAxis
                  tickFormatter={(value) => formatCompactCurrency(value)}
                  tick={{ fontSize: 12, dx: -1 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value: number) => [
                    formatCurrency(value),
                    "Revenue",
                  ]}
                  labelFormatter={(label) => formatBucketLabel(label, interval)}
                />
                <Bar
                  dataKey="revenue"
                  fill="#3182ce"
                  maxBarSize={24}
                  radius={[10, 10, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* FOOTER */}
          <div>
            <hr />
            <div className="flex flex-wrap justify-between items-center gap-x-4 gap-y-1 mt-6 text-sm px-7 mb-4">
              <p>
                {data.kpis.sales.current.toLocaleString()} sales ·{" "}
                {data.kpis.unitsSold.current.toLocaleString()} units
              </p>
              <p className="text-sm">
                {bestLabel}:{" "}
                <span className="font-bold">
                  {best ? formatBucketLabel(best.date, interval) : "N/A"}
                </span>
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CardSalesSummary;
