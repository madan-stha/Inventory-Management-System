import type { DashboardRange } from "@inventory/shared";
import { useGetDashboardMetricsQuery } from "@/state/api";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChangeBadge,
  formatBucketLabel,
  formatCompactCurrency,
  formatCurrency,
} from "./format";

const CardPurchaseSummary = ({ range }: { range: DashboardRange }) => {
  const { data, isLoading, isError } = useGetDashboardMetricsQuery(range);
  const interval = data?.range.interval ?? "day";

  return (
    <div className="flex flex-col justify-between row-span-2 xl:row-span-3 col-span-1 md:col-span-2 xl:col-span-1 bg-white shadow-md rounded-2xl">
      {isError ? (
        <div className="m-5">Failed to fetch data</div>
      ) : isLoading || !data ? (
        <div className="m-5">Loading...</div>
      ) : (
        <>
          {/* HEADER */}
          <div>
            <h2 className="text-lg font-semibold mb-2 px-7 pt-5">
              Purchase Summary
            </h2>
            <hr />
          </div>

          {/* BODY */}
          <div>
            <div className="mb-4 mt-7 px-7">
              <p className="text-xs text-gray-400">
                Purchased · {data.kpis.unitsPurchased.current.toLocaleString()}{" "}
                units
              </p>
              <div className="flex items-baseline gap-3">
                <p className="text-2xl font-bold">
                  {formatCompactCurrency(data.kpis.purchases.current)}
                </p>
                <ChangeBadge
                  change={data.kpis.purchases.changePercent}
                  invert
                />
              </div>
            </div>
            <ResponsiveContainer width="100%" height={200} className="p-2">
              <AreaChart
                data={data.purchaseSeries}
                margin={{ top: 0, right: 0, left: -50, bottom: 45 }}
              >
                <XAxis dataKey="date" tick={false} axisLine={false} />
                <YAxis tickLine={false} tick={false} axisLine={false} />
                <Tooltip
                  formatter={(value: number) => [
                    formatCurrency(value),
                    "Purchased",
                  ]}
                  labelFormatter={(label) => formatBucketLabel(label, interval)}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#8884d8"
                  fill="#8884d8"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
};

export default CardPurchaseSummary;
