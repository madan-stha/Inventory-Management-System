import { orderStatusLabels, type OrderStatus } from "@inventory/shared";

const styles: Record<OrderStatus, string> = {
  DRAFT: "bg-sunken text-muted",
  ORDERED: "bg-warn-soft text-warn",
  RECEIVED: "bg-brand-soft text-brand",
  CANCELLED: "bg-danger-soft text-danger",
};

const OrderStatusPill = ({ status }: { status: OrderStatus }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${styles[status]}`}
  >
    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
    {orderStatusLabels[status]}
  </span>
);

export default OrderStatusPill;
