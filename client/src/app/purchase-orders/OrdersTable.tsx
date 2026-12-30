import Link from "next/link";
import {
  formatOrderNumber,
  type PurchaseOrderSummary,
} from "@inventory/shared";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/dates";
import OrderStatusPill from "./OrderStatusPill";

const headClass = "px-4 py-2.5 font-semibold";

type OrdersTableProps = {
  orders: PurchaseOrderSummary[];
  /** Leave the supplier out on the supplier's own page. */
  showSupplier?: boolean;
};

const OrdersTable = ({ orders, showSupplier = true }: OrdersTableProps) => (
  <table className="w-full text-left text-[13px]">
    <thead className="bg-sunken text-xs text-muted">
      <tr>
        <th scope="col" className={headClass}>
          Order
        </th>
        {showSupplier && (
          <th scope="col" className={`${headClass} hidden sm:table-cell`}>
            Supplier
          </th>
        )}
        <th scope="col" className={headClass}>
          Status
        </th>
        <th scope="col" className={`${headClass} hidden md:table-cell`}>
          Created
        </th>
        <th
          scope="col"
          className={`${headClass} hidden text-right md:table-cell`}
        >
          Products
        </th>
        <th scope="col" className={`${headClass} text-right`}>
          Total
        </th>
      </tr>
    </thead>
    <tbody>
      {orders.map((order) => (
        <tr
          key={order.orderId}
          className="border-t border-line hover:bg-canvas"
        >
          <td className="px-4 py-3">
            <Link
              href={`/purchase-orders/${encodeURIComponent(order.orderId)}`}
              className="whitespace-nowrap font-semibold hover:text-brand hover:underline"
            >
              {formatOrderNumber(order.number)}
            </Link>
            {showSupplier && (
              <p className="text-xs text-muted sm:hidden">
                {order.supplier.name}
              </p>
            )}
          </td>
          {showSupplier && (
            <td className="hidden px-4 py-3 sm:table-cell">
              {order.supplier.name}
            </td>
          )}
          <td className="px-4 py-3">
            <OrderStatusPill status={order.status} />
          </td>
          <td className="hidden px-4 py-3 text-muted md:table-cell">
            {formatDate(order.createdAt)}
          </td>
          <td className="hidden px-4 py-3 text-right tabular-nums md:table-cell">
            {order.productCount}
          </td>
          <td className="px-4 py-3 text-right tabular-nums">
            {formatCurrency(order.total)}
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

export default OrdersTable;
