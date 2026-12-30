"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/app/(components)/Header";
import NotFound from "@/app/(components)/NotFound";
import { useHasRole } from "@/lib/useCurrentUser";
import OrderForm from "../OrderForm";

const NewOrder = () => {
  const router = useRouter();
  const params = useSearchParams();
  const canManage = useHasRole("MANAGER");

  if (!canManage) {
    return (
      <NotFound
        title="Only managers can create orders"
        href="/purchase-orders"
        linkLabel="Back to purchase orders"
      />
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <Header name="New order" />
      <OrderForm
        initialSupplierId={params.get("supplierId") ?? undefined}
        initialProductId={params.get("productId") ?? undefined}
        onSaved={(order) =>
          router.replace(
            `/purchase-orders/${encodeURIComponent(order.orderId)}`
          )
        }
        onCancel={() => router.back()}
      />
    </div>
  );
};

const NewOrderPage = () => (
  <Suspense>
    <NewOrder />
  </Suspense>
);

export default NewOrderPage;
