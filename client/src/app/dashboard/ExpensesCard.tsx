import type { DashboardMetrics } from "@inventory/shared";
import Card from "@/app/(components)/Card";
import { cssColor, type ColorToken } from "@/theme/tokens";
import { formatWholeCurrency } from "@/lib/currency";
import { ChangeBadge } from "./format";

const series: ColorToken[] = ["brand", "sage", "pollen", "bloom", "slate"];

/** One colour each: past five categories, the smallest are added up as "Other". */
const groupSmallest = (categories: DashboardMetrics["expensesByCategory"]) => {
  if (categories.length <= series.length) return categories;
  const kept = categories.slice(0, series.length - 1);
  const rest = categories.slice(series.length - 1);
  return [
    ...kept,
    {
      category: "Other",
      amount: rest.reduce((sum, { amount }) => sum + amount, 0),
    },
  ];
};

const ExpensesCard = ({ data }: { data: DashboardMetrics }) => {
  const { expenses } = data.kpis;
  // The API sorts categories by amount, largest first.
  const categories = groupSmallest(data.expensesByCategory);

  return (
    <Card
      title="Expenses"
      aside={
        <span className="flex items-center gap-2">
          <span className="font-display text-lg font-semibold">
            {formatWholeCurrency(expenses.current)}
          </span>
          <ChangeBadge change={expenses.changePercent} invert />
        </span>
      }
    >
      {categories.length === 0 ? (
        <p className="border-t border-line px-4 py-6 text-muted">
          No expenses in this period.
        </p>
      ) : (
        <>
          <div
            className="mx-4 mb-4 mt-1 flex h-3 gap-0.5 overflow-hidden rounded-md"
            aria-hidden
          >
            {categories.map(({ category, amount }, i) => (
              <span
                key={category}
                style={{ flexGrow: amount, background: cssColor(series[i]) }}
              />
            ))}
          </div>
          <ul>
            {categories.map(({ category, amount }, i) => (
              <li
                key={category}
                className="flex items-center gap-3 border-t border-line px-4 py-3"
              >
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ background: cssColor(series[i]) }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate">{category}</span>
                <span className="text-xs text-muted">
                  {Math.round((amount / expenses.current) * 100)}%
                </span>
                <span className="w-20 text-right font-semibold tabular-nums">
                  {formatWholeCurrency(amount)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
};

export default ExpensesCard;
