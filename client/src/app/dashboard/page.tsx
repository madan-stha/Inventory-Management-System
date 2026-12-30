"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  dashboardRangeLabels,
  dashboardRanges,
  type DashboardRange,
} from "@inventory/shared";
import ErrorState from "@/app/(components)/ErrorState";
import Header from "@/app/(components)/Header";
import SegmentedControl from "@/app/(components)/SegmentedControl";
import Skeleton from "@/app/(components)/Skeleton";
import { useGetDashboardMetricsQuery } from "@/state/api";
import ExpensesCard from "./ExpensesCard";
import { formatPeriod } from "./format";
import KpiStrip from "./KpiStrip";
import NeedsReorderCard from "./NeedsReorderCard";
import SalesPurchasesCard from "./SalesPurchasesCard";
import TopSellersCard from "./TopSellersCard";

const rangeOptions = dashboardRanges.map((value) => ({
  value,
  label: value,
  title: dashboardRangeLabels[value],
}));

const DEFAULT_RANGE: DashboardRange = "30d";
const isRange = (value: string | null): value is DashboardRange =>
  (dashboardRanges as readonly (string | null)[]).includes(value);

const Dashboard = () => {
  const router = useRouter();
  const pathname = usePathname();
  // The period lives in the URL, so a view can be bookmarked or shared.
  const param = useSearchParams().get("range");
  const range = isRange(param) ? param : DEFAULT_RANGE;
  // While a new period loads, `data` is still the previous one.
  const { data, currentData, isFetching, isError, refetch } =
    useGetDashboardMetricsQuery(range);
  // Not while the same list is refreshed in the background.
  const isChanging = isFetching && !currentData;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Header name="Dashboard" />
          <p className="mt-1 min-h-5 text-muted">
            {data &&
              !isError &&
              `${formatPeriod(data.range.start, data.range.end)}, compared with the period before`}
          </p>
        </div>
        <SegmentedControl
          label="Period"
          value={range}
          options={rangeOptions}
          onChange={(value) =>
            router.replace(`${pathname}?range=${value}`, { scroll: false })
          }
        />
      </div>

      {isError ? (
        <>
          <ErrorState title="Couldn't load the dashboard." onRetry={refetch} />
          <NeedsReorderCard />
        </>
      ) : (
        <div
          className={`flex flex-col gap-5 transition-opacity ${
            data && isChanging ? "opacity-60" : ""
          }`}
          aria-busy={isChanging}
        >
          {data ? <KpiStrip data={data} /> : <Skeleton className="h-28" />}
          <div className="grid gap-5 lg:grid-cols-3">
            {data ? (
              <SalesPurchasesCard data={data} />
            ) : (
              <Skeleton className="h-96 lg:col-span-2" />
            )}
            <NeedsReorderCard />
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            {data ? (
              <>
                <ExpensesCard data={data} />
                <TopSellersCard data={data} />
              </>
            ) : (
              <>
                <Skeleton className="h-80" />
                <Skeleton className="h-80 lg:col-span-2" />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const DashboardPage = () => (
  <Suspense>
    <Dashboard />
  </Suspense>
);

export default DashboardPage;
