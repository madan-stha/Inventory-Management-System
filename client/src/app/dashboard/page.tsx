"use client";

import { useState } from "react";
import {
  dashboardRangeLabels,
  dashboardRanges,
  type DashboardRange,
} from "@inventory/shared";
import { Boxes, Receipt, Tag } from "lucide-react";
import Header from "@/app/(components)/Header";
import { useGetDashboardMetricsQuery } from "@/state/api";
import CardExpenseSummary from "./CardExpenseSummary";
import CardPopularProducts from "./CardPopularProducts";
import CardPurchaseSummary from "./CardPurchaseSummary";
import CardSalesSummary from "./CardSalesSummary";
import StatCard from "./StatCard";
import { formatCompactCurrency, formatCurrency, formatPeriod } from "./format";

const Dashboard = () => {
  const [range, setRange] = useState<DashboardRange>("30d");
  // The cards share this query; RTK Query sends one request per range.
  const { data } = useGetDashboardMetricsQuery(range);
  const period = data ? formatPeriod(data.range.start, data.range.end) : "";
  const kpis = data?.kpis;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Header name="Dashboard" />
          <p className="text-sm text-gray-500">
            {period && `${period} · compared with the previous period`}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-600">
          Period
          <select
            className="shadow-sm border border-gray-300 bg-white p-2 rounded"
            value={range}
            onChange={(e) => setRange(e.target.value as DashboardRange)}
          >
            {dashboardRanges.map((value) => (
              <option key={value} value={value}>
                {dashboardRangeLabels[value]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 xl:overflow-auto gap-10 pb-4 custom-grid-rows">
        <CardPopularProducts range={range} />
        <CardSalesSummary range={range} />
        <CardPurchaseSummary range={range} />
        <CardExpenseSummary range={range} />
        {kpis && data && (
          <>
            <StatCard
              title="Sales"
              primaryIcon={<Tag className="text-blue-600 w-6 h-6" />}
              dateRange={dashboardRangeLabels[range]}
              details={[
                {
                  title: "Transactions",
                  amount: kpis.sales.current.toLocaleString(),
                  change: kpis.sales.changePercent,
                },
                {
                  title: "Average sale",
                  amount: formatCurrency(kpis.averageSale.current),
                  change: kpis.averageSale.changePercent,
                },
              ]}
            />
            <StatCard
              title="Units"
              primaryIcon={<Boxes className="text-blue-600 w-6 h-6" />}
              dateRange={dashboardRangeLabels[range]}
              details={[
                {
                  title: "Sold",
                  amount: kpis.unitsSold.current.toLocaleString(),
                  change: kpis.unitsSold.changePercent,
                },
                {
                  title: "Purchased",
                  amount: kpis.unitsPurchased.current.toLocaleString(),
                  change: kpis.unitsPurchased.changePercent,
                },
              ]}
            />
            <StatCard
              title="Inventory"
              primaryIcon={<Receipt className="text-blue-600 w-6 h-6" />}
              dateRange="Right now"
              details={[
                {
                  title: "Stock value",
                  amount: formatCompactCurrency(data.inventory.stockValue),
                },
                {
                  title: "Low / out of stock",
                  amount: `${data.inventory.lowStock} / ${data.inventory.outOfStock}`,
                },
              ]}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
