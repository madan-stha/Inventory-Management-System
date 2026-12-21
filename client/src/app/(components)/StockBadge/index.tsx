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
      className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${
        out ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
      }`}
      title={`Reorder level: ${props.reorderLevel}`}
    >
      {out ? "Out of stock" : "Low stock"}
    </span>
  );
};

export default StockBadge;
