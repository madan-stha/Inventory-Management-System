import { isLowStock } from "@/app/(components)/StockBadge";

type StockMeterProps = {
  stockQuantity: number;
  reorderLevel: number;
  className?: string;
};

/**
 * Stock as a bar with a tick at the reorder level. Decorative: always show the
 * numbers next to it.
 */
const StockMeter = ({
  stockQuantity,
  reorderLevel,
  className = "",
}: StockMeterProps) => {
  // Full at three times the reorder level, or at current stock if higher.
  const max = Math.max(reorderLevel * 3, stockQuantity, 1);
  return (
    <div
      className={`relative h-1.5 rounded-full bg-sunken ${className}`}
      aria-hidden
    >
      <div
        className={`h-full rounded-full ${
          isLowStock({ stockQuantity, reorderLevel }) ? "bg-warn" : "bg-brand"
        }`}
        style={{ width: `${(stockQuantity / max) * 100}%` }}
      />
      {reorderLevel > 0 && (
        <div
          className="absolute -inset-y-0.5 w-0.5 rounded-full bg-ink/40"
          style={{ left: `${(reorderLevel / max) * 100}%` }}
        />
      )}
    </div>
  );
};

export default StockMeter;
