import type { DashboardRange } from "@inventory/shared";
import { useGetDashboardMetricsQuery } from "@/state/api";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChangeBadge, formatCompactCurrency, formatCurrency } from "./format";

const colors = ["#00C49F", "#0088FE", "#FFBB28", "#db2777", "#8b5cf6"];

const CardExpenseSummary = ({ range }: { range: DashboardRange }) => {
  const { data, isLoading, isError } = useGetDashboardMetricsQuery(range);
  const categories = data?.expensesByCategory ?? [];

  return (
    <div className="row-span-3 bg-white shadow-md rounded-2xl flex flex-col justify-between">
      {isError ? (
        <div className="m-5">Failed to fetch data</div>
      ) : isLoading || !data ? (
        <div className="m-5">Loading...</div>
      ) : (
        <>
          {/* HEADER */}
          <div>
            <h2 className="text-lg font-semibold mb-2 px-7 pt-5">
              Expense Summary
            </h2>
            <hr />
          </div>
          {/* BODY */}
          {categories.length === 0 ? (
            <p className="px-7 text-sm text-gray-500">
              No expenses in this period.
            </p>
          ) : (
            <div className="xl:flex justify-between pr-7">
              <div className="relative basis-3/5">
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie
                      data={categories}
                      innerRadius={50}
                      outerRadius={60}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                    >
                      {categories.map((entry, index) => (
                        <Cell
                          key={entry.category}
                          fill={colors[index % colors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                  <span className="font-bold text-xl">
                    {formatCompactCurrency(data.kpis.expenses.current)}
                  </span>
                </div>
              </div>
              <ul className="flex flex-col justify-around items-center xl:items-start py-5 gap-3">
                {categories.map((entry, index) => (
                  <li
                    key={entry.category}
                    className="flex items-center text-xs"
                  >
                    <span
                      className="mr-2 w-3 h-3 rounded-full"
                      style={{ backgroundColor: colors[index % colors.length] }}
                    ></span>
                    {entry.category}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {/* FOOTER */}
          <div>
            <hr />
            <div className="mt-3 flex justify-between items-center px-7 mb-4">
              <p className="pt-2 text-sm">
                Total:{" "}
                <span className="font-semibold">
                  {formatCurrency(data.kpis.expenses.current)}
                </span>
              </p>
              <span className="mt-2">
                <ChangeBadge change={data.kpis.expenses.changePercent} invert />
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CardExpenseSummary;
