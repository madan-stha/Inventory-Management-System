type StockBadgeProps = {
  stockQuantity: number;
  reorderLevel: number;
};

export const isLowStock = ({ stockQuantity, reorderLevel }: StockBadgeProps) =>
  stockQuantity <= reorderLevel;

/** "Out of stock" or "Low stock" when a product needs reordering; otherwise nothing. */
const StockBadge = (props: StockBadgeProps) => {
  if (!isLowStock(props)) return null;
  const out = props.stockQuantity === 0;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${
        out ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn"
      }`}
      title={`Reorder level: ${props.reorderLevel}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {out ? "Out of stock" : "Low stock"}
    </span>
  );
};

export default StockBadge;
