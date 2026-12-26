"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Expense } from "@inventory/shared";
import { useGetExpensesQuery } from "@/state/api";
import Header from "@/app/(components)/Header";
import Card from "@/app/(components)/Card";
import ErrorState from "@/app/(components)/ErrorState";
import Skeleton from "@/app/(components)/Skeleton";
import { inputClass } from "@/app/(components)/Field";
import { cssColor } from "@/theme/tokens";
import { categorySeries } from "@/theme/series";
import {
  formatCompactCurrency,
  formatCurrency,
  formatWholeCurrency,
} from "@/lib/currency";

const tick = { fontSize: 12, fill: cssColor("faint") };

/** "2026-03-07" for a local date, as date inputs use. */
const toDateInput = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

/** Every "YYYY-MM" from the month of `start` to the month of `end`. */
const monthsBetween = (start: string, end: string) => {
  const months: string[] = [];
  let [year, month] = start.slice(0, 7).split("-").map(Number);
  const last = end.slice(0, 7);
  for (;;) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    if (key > last) return months;
    months.push(key);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
};

const monthDate = (key: string) => new Date(`${key}-01T00:00:00`);
const formatMonth = (key: string, withYear: boolean) =>
  monthDate(key).toLocaleDateString("en-US", {
    month: "short",
    year: withYear ? "2-digit" : undefined,
  });
const formatDay = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** The first day of the month eleven months before `today`: twelve months in all. */
const yearStart = (today: string) => {
  const [year, month] = today.split("-").map(Number);
  return toDateInput(new Date(year, month - 12, 1));
};

// "Today" as the browser sees it. The page is prerendered at build time, so
// the server has no today and renders without one.
const noSubscribe = () => () => {};
const useToday = () =>
  useSyncExternalStore(
    noSubscribe,
    () => toDateInput(new Date()),
    () => ""
  );

const Expenses = () => {
  const { data, isError, refetch } = useGetExpensesQuery();
  const [category, setCategory] = useState("All");
  const todayInput = useToday();
  // null until the user picks a date: then the last twelve months.
  const [pickedStart, setStartDate] = useState<string | null>(null);
  const [pickedEnd, setEndDate] = useState<string | null>(null);
  const startDate = pickedStart ?? (todayInput && yearStart(todayInput));
  const endDate = pickedEnd ?? todayInput;

  const expenses = useMemo(() => data ?? [], [data]);

  // Colours follow each category's all-time total, so they don't change with
  // the filters.
  const categories = useMemo(() => {
    const totals = new Map<string, number>();
    for (const { category, amount } of expenses) {
      totals.set(category, (totals.get(category) ?? 0) + Number(amount));
    }
    return [...totals.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name], i) => ({
        name,
        color: cssColor(categorySeries[i % categorySeries.length]),
      }));
  }, [expenses]);

  const rangeError =
    startDate && endDate && startDate > endDate
      ? "The start date is after the end date."
      : undefined;

  const filtered = useMemo(() => {
    if (rangeError) return [];
    return expenses.filter((expense: Expense) => {
      // Timestamps are UTC; compare their calendar dates.
      const day = expense.timestamp.slice(0, 10);
      return (
        (category === "All" || expense.category === category) &&
        (!startDate || day >= startDate) &&
        (!endDate || day <= endDate)
      );
    });
  }, [expenses, category, startDate, endDate, rangeError]);

  const shown = categories.filter(
    ({ name }) => category === "All" || name === category
  );

  const { byMonth, byCategory, total } = useMemo(() => {
    const first =
      startDate ||
      filtered.reduce(
        (min, e) => (e.timestamp < min ? e.timestamp : min),
        todayInput
      );
    const last = endDate || todayInput;
    const months = new Map(
      monthsBetween(first, last).map((key) => [
        key,
        { month: key } as Record<string, number | string>,
      ])
    );
    const sums = new Map<string, number>();
    let total = 0;
    for (const { category, amount, timestamp } of filtered) {
      const value = Number(amount);
      const row = months.get(timestamp.slice(0, 7));
      if (row) row[category] = ((row[category] as number) ?? 0) + value;
      sums.set(category, (sums.get(category) ?? 0) + value);
      total += value;
    }
    return {
      byMonth: [...months.values()],
      byCategory: [...sums.entries()]
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount),
      total,
    };
  }, [filtered, startDate, endDate, todayInput]);

  const colorOf = (name: string) =>
    categories.find((c) => c.name === name)?.color ?? cssColor("slate");
  const spansYears =
    byMonth.length > 0 &&
    String(byMonth[0].month).slice(0, 4) !==
      String(byMonth[byMonth.length - 1].month).slice(0, 4);
  const largest = byCategory[0]?.amount ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Header name="Expenses" />
          <p className="mt-1 min-h-5 text-muted">
            {data &&
              todayInput &&
              !rangeError &&
              `${startDate ? formatDay(startDate) : "All time"} – ${formatDay(
                endDate || todayInput
              )} · ${formatWholeCurrency(total)} in total`}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex w-full flex-col gap-1.5 text-[13px] font-semibold sm:w-44">
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass()}
            >
              <option value="All">All categories</option>
              {categories.map(({ name }) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-1 flex-col gap-1.5 text-[13px] font-semibold sm:w-40 sm:flex-none">
            From
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => setStartDate(e.target.value)}
              className={inputClass(Boolean(rangeError))}
              aria-invalid={Boolean(rangeError)}
            />
          </label>
          <label className="flex flex-1 flex-col gap-1.5 text-[13px] font-semibold sm:w-40 sm:flex-none">
            To
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className={inputClass(Boolean(rangeError))}
              aria-invalid={Boolean(rangeError)}
            />
          </label>
        </div>
      </div>

      {rangeError && (
        <p role="alert" className="font-medium text-danger">
          {rangeError}
        </p>
      )}

      {isError ? (
        <ErrorState title="Couldn't load expenses." onRetry={refetch} />
      ) : !data ? (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Card
            title="By month"
            aside={
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
                {shown.map(({ name, color }) => (
                  <li key={name} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ background: color }}
                      aria-hidden
                    />
                    {name}
                  </li>
                ))}
              </ul>
            }
          >
            {total === 0 ? (
              <p className="flex h-72 items-center justify-center px-4 text-center text-muted">
                No expenses in this period.
              </p>
            ) : (
              <div className="h-80 pb-2 pr-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byMonth} margin={{ top: 8 }}>
                    <CartesianGrid vertical={false} stroke={cssColor("line")} />
                    <XAxis
                      dataKey="month"
                      tickFormatter={(value) => formatMonth(value, spansYears)}
                      tick={tick}
                      tickLine={false}
                      axisLine={{ stroke: cssColor("line") }}
                      minTickGap={8}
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
                      labelFormatter={(label) => formatMonth(label, true)}
                    />
                    {shown.map(({ name, color }) => (
                      <Bar
                        key={name}
                        dataKey={name}
                        name={name}
                        stackId="expenses"
                        fill={color}
                        maxBarSize={40}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card
            title="By category"
            aside={<span className="text-xs text-faint">Share of total</span>}
          >
            {byCategory.length === 0 ? (
              <p className="border-t border-line px-4 py-6 text-muted">
                No expenses in this period.
              </p>
            ) : (
              <ul>
                {byCategory.map(({ name, amount }) => (
                  <li
                    key={name}
                    className="flex flex-col gap-1.5 border-t border-line px-4 py-3.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-sm"
                          style={{ background: colorOf(name) }}
                          aria-hidden
                        />
                        <span className="truncate">{name}</span>
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatWholeCurrency(amount)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-sunken" aria-hidden>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(amount / largest) * 100}%`,
                          background: colorOf(name),
                        }}
                      />
                    </div>
                    <span className="text-xs text-faint">
                      {((amount / total) * 100).toFixed(1)}% of spend
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default Expenses;
