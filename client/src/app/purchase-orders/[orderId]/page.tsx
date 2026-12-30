"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PackageCheck, Pencil, Send } from "lucide-react";
import { formatOrderNumber } from "@inventory/shared";
import Button from "@/app/(components)/Button";
import Dialog, { DialogBody, DialogFooter } from "@/app/(components)/Dialog";
import ErrorState from "@/app/(components)/ErrorState";
import { FormError } from "@/app/(components)/Field";
import Header from "@/app/(components)/Header";
import NotFound from "@/app/(components)/NotFound";
import ProductImage from "@/app/(components)/ProductImage";
import Skeleton from "@/app/(components)/Skeleton";
import { readApiError } from "@/lib/apiError";
import { formatCurrency } from "@/lib/currency";
import { formatDate } from "@/lib/dates";
import { useHasRole } from "@/lib/useCurrentUser";
import {
  useCancelPurchaseOrderMutation,
  useGetPurchaseOrderQuery,
  usePlacePurchaseOrderMutation,
} from "@/state/api";
import OrderForm from "../OrderForm";
import OrderStatusPill from "../OrderStatusPill";
import ReceiveDialog from "./ReceiveDialog";

const headClass = "px-2.5 sm:px-4 py-2.5 font-semibold";

const PurchaseOrderPage = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const canManage = useHasRole("MANAGER");
  const [isEditing, setIsEditing] = useState(false);
  const [dialog, setDialog] = useState<"receive" | "cancel" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const {
    currentData: order,
    isError,
    error,
    refetch,
  } = useGetPurchaseOrderQuery(orderId);
  const [placeOrder, placeState] = usePlacePurchaseOrderMutation();
  const [cancelOrder, cancelState] = useCancelPurchaseOrderMutation();

  if (isError && (error as { status?: number })?.status === 404) {
    return (
      <NotFound
        title="This order doesn't exist"
        href="/purchase-orders"
        linkLabel="Back to purchase orders"
      />
    );
  }
  // A failed refresh keeps what's on screen, and any open form.
  if (isError && !order) {
    return <ErrorState title="Couldn't load the order." onRetry={refetch} />;
  }
  if (!order) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-28" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const number = formatOrderNumber(order.number);
  const { status } = order;
  const isReceived = status === "RECEIVED";
  const isOpen = status === "DRAFT" || status === "ORDERED";

  if (isEditing && status === "DRAFT") {
    return (
      <div className="flex flex-col gap-5">
        <Header name={`Edit ${number}`} />
        <OrderForm
          order={order}
          onSaved={() => setIsEditing(false)}
          onCancel={() => setIsEditing(false)}
        />
      </div>
    );
  }

  const handlePlace = async () => {
    setActionError(null);
    try {
      await placeOrder(orderId).unwrap();
    } catch (err) {
      setActionError(readApiError(err).message);
    }
  };
  const handleCancel = async () => {
    setActionError(null);
    try {
      await cancelOrder(orderId).unwrap();
    } catch (err) {
      setActionError(readApiError(err).message);
    }
    setDialog(null);
  };

  const dates = [
    `Created ${formatDate(order.createdAt)}${
      order.createdBy ? ` by ${order.createdBy.name}` : ""
    }`,
    order.orderedAt && `Ordered ${formatDate(order.orderedAt)}`,
    order.receivedAt && `Received ${formatDate(order.receivedAt)}`,
    order.cancelledAt && `Cancelled ${formatDate(order.cancelledAt)}`,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <Header name={number} />
            <OrderStatusPill status={status} />
          </div>
          <p className="mt-2">
            <Link
              href={`/suppliers/${encodeURIComponent(order.supplier.supplierId)}`}
              className="font-semibold text-brand hover:underline"
            >
              {order.supplier.name}
            </Link>
          </p>
          <p className="mt-1 text-muted">{dates.join(" · ")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManage && isOpen && (
            <Button variant="ghost" onClick={() => setDialog("cancel")}>
              Cancel order
            </Button>
          )}
          {canManage && status === "DRAFT" && (
            <>
              <Button onClick={() => setIsEditing(true)}>
                <Pencil className="h-4 w-4" aria-hidden />
                Edit
              </Button>
              <Button
                variant="primary"
                onClick={handlePlace}
                disabled={placeState.isLoading}
              >
                <Send className="h-4 w-4" aria-hidden />
                {placeState.isLoading ? "Saving..." : "Mark as ordered"}
              </Button>
            </>
          )}
          {status === "ORDERED" && (
            <Button variant="primary" onClick={() => setDialog("receive")}>
              <PackageCheck className="h-4 w-4" aria-hidden />
              Receive
            </Button>
          )}
        </div>
      </div>
      {actionError && <FormError message={actionError} />}
      {canManage && status === "DRAFT" && (
        <p className="text-muted">
          Rootstock doesn&apos;t send orders. Contact the supplier yourself,
          then mark this as ordered.
        </p>
      )}
      {order.note && (
        <p className="rounded-card border border-line bg-surface px-4 py-3">
          <span className="text-muted">Note: </span>
          {order.note}
        </p>
      )}

      <div className="overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-sunken text-xs text-muted">
            <tr>
              <th scope="col" className={headClass}>
                Product
              </th>
              <th scope="col" className={`${headClass} text-right`}>
                Ordered
              </th>
              {isReceived && (
                <th scope="col" className={`${headClass} text-right`}>
                  Received
                </th>
              )}
              <th
                scope="col"
                className={`${headClass} hidden text-right sm:table-cell`}
              >
                Unit cost
              </th>
              <th scope="col" className={`${headClass} text-right`}>
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => {
              const { product, quantity, receivedQuantity, unitCost } = item;
              return (
                <tr key={item.productId} className="border-t border-line">
                  <td className="px-2.5 py-3 sm:px-4">
                    <Link
                      href={`/products/${encodeURIComponent(item.productId)}`}
                      className="flex items-center gap-2.5 font-semibold hover:text-brand"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt=""
                        className="hidden h-8 w-8 sm:grid"
                      />
                      <span>
                        {product.name}
                        <span className="block font-mono text-xs font-normal text-muted">
                          {product.sku}
                          {product.isArchived && " (archived)"}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-2.5 py-3 text-right tabular-nums sm:px-4">
                    {quantity.toLocaleString()}
                  </td>
                  {isReceived && (
                    <td
                      className={`px-2.5 py-3 text-right tabular-nums sm:px-4 ${
                        receivedQuantity !== quantity
                          ? "font-semibold text-warn"
                          : ""
                      }`}
                    >
                      {receivedQuantity?.toLocaleString()}
                    </td>
                  )}
                  <td className="hidden px-4 py-3 text-right tabular-nums sm:table-cell">
                    {formatCurrency(unitCost)}
                  </td>
                  <td className="px-2.5 py-3 text-right tabular-nums sm:px-4">
                    {formatCurrency((receivedQuantity ?? quantity) * unitCost)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t border-line px-4 py-3 text-right">
          Total{" "}
          <b className="font-semibold tabular-nums">
            {formatCurrency(order.total)}
          </b>
        </p>
      </div>

      {dialog === "receive" && status === "ORDERED" && (
        <ReceiveDialog order={order} onClose={() => setDialog(null)} />
      )}
      {dialog === "cancel" && isOpen && (
        <Dialog title={`Cancel ${number}?`} onClose={() => setDialog(null)}>
          <DialogBody>
            <p>
              The order stays in the list as cancelled and can&apos;t be
              reopened.
              {status === "ORDERED" &&
                " Let the supplier know yourself: Rootstock doesn't."}
            </p>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialog(null)}>
              Keep it
            </Button>
            <Button
              variant="danger"
              onClick={handleCancel}
              disabled={cancelState.isLoading}
              data-autofocus
            >
              {cancelState.isLoading ? "Cancelling..." : "Cancel order"}
            </Button>
          </DialogFooter>
        </Dialog>
      )}
    </div>
  );
};

export default PurchaseOrderPage;
