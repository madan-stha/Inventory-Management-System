"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { Archive, ArchiveRestore } from "lucide-react";
import Button, { buttonClass } from "@/app/(components)/Button";
import Dialog, { DialogBody, DialogFooter } from "@/app/(components)/Dialog";
import ErrorState from "@/app/(components)/ErrorState";
import { FormError } from "@/app/(components)/Field";
import Header from "@/app/(components)/Header";
import LiveNumber from "@/app/(components)/LiveNumber";
import ProductImage from "@/app/(components)/ProductImage";
import Rating from "@/app/(components)/Rating";
import Skeleton from "@/app/(components)/Skeleton";
import StockBadge, { isLowStock } from "@/app/(components)/StockBadge";
import StockMeter from "@/app/(components)/StockMeter";
import { readApiError } from "@/lib/apiError";
import { formatCurrency } from "@/lib/currency";
import { useHasRole } from "@/lib/useCurrentUser";
import {
  useArchiveProductMutation,
  useGetProductMovementsQuery,
  useGetProductQuery,
  useRestoreProductMutation,
} from "@/state/api";
import ProductFormModal from "../ProductFormModal";
import ProductActions from "./ProductActions";
import StockHistory from "./StockHistory";
import StockLevelCard from "./StockLevelCard";
import StockMovementModal, { MovementMode } from "./StockMovementModal";

const RECENT_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const Stat = ({
  label,
  value,
  children,
}: {
  label: string;
  value: ReactNode;
  children?: ReactNode;
}) => (
  <div className="rounded-card border border-line bg-surface p-4">
    <dt className="text-[13px] text-muted">{label}</dt>
    <dd>
      <p className="mt-1.5 font-display text-2xl font-semibold leading-tight md:text-3xl">
        {value}
      </p>
      <div className="mt-1.5 text-xs text-muted">{children}</div>
    </dd>
  </div>
);

const ProductDetail = () => {
  const { productId } = useParams<{ productId: string }>();
  const router = useRouter();
  const pathname = usePathname();
  // The dashboard's Restock button links here with ?action=purchase.
  const wantsPurchase = useSearchParams().get("action") === "purchase";
  const [modal, setModal] = useState<MovementMode | null>(
    wantsPurchase ? "purchase" : null
  );
  const [isEditing, setIsEditing] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const canManage = useHasRole("MANAGER");
  const [archiveProduct, archiveState] = useArchiveProductMutation();
  const [restoreProduct, restoreState] = useRestoreProductMutation();

  const {
    currentData: product,
    isError,
    error,
    refetch,
  } = useGetProductQuery(productId);
  // The latest 100 movements feed the chart and the figures. The history
  // table below pages through all of them.
  const { data: recent } = useGetProductMovementsQuery({
    productId,
    pageSize: 100,
  });

  if (isError && (error as { status?: number })?.status === 404) {
    return (
      <div className="py-16 text-center">
        <p className="font-display text-2xl font-semibold">
          This product doesn&apos;t exist
        </p>
        <Link href="/products" className={`${buttonClass()} mt-5`}>
          Back to products
        </Link>
      </div>
    );
  }
  // A failed refresh keeps what's on screen, and any open form.
  if (isError && !product) {
    return <ErrorState title="Couldn't load the product." onRetry={refetch} />;
  }
  if (!product) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-40" />
        <Skeleton className="h-28" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const isArchived = Boolean(product.deletedAt);
  const isLow = isLowStock(product);
  const movements = recent?.items ?? [];
  const hasAll = movements.length === (recent?.total ?? 0);

  const recentStart = now - RECENT_DAYS * DAY_MS;
  const recentSales = movements.filter(
    ({ type, createdAt }) =>
      type === "SALE" && Date.parse(createdAt) >= recentStart
  );
  const unitsSold = recentSales.reduce((sum, m) => sum - m.quantityChange, 0);
  const revenue = recentSales.reduce((sum, m) => sum + (m.totalAmount ?? 0), 0);
  // More than 100 movements in 30 days: the figures are a minimum.
  const oldest = movements[movements.length - 1];
  const isPartial =
    !hasAll && oldest && Date.parse(oldest.createdAt) >= recentStart;
  const lastCost = movements.find(
    ({ type }) => type === "PURCHASE"
  )?.unitAmount;

  const closeMovement = () => {
    setModal(null);
    // Otherwise a reload would open the purchase form again.
    if (wantsPurchase) router.replace(pathname, { scroll: false });
  };

  const handleArchive = async () => {
    setActionError(null);
    try {
      await archiveProduct(product.productId).unwrap();
      setIsArchiving(false);
    } catch (err) {
      setActionError(readApiError(err).message);
    }
  };

  const handleRestore = async () => {
    setActionError(null);
    try {
      await restoreProduct(product.productId).unwrap();
    } catch (err) {
      setActionError(readApiError(err).message);
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-20 md:pb-0">
      {isArchived && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-card bg-warn-soft px-4 py-3"
        >
          <Archive className="h-[18px] w-[18px] text-warn" aria-hidden />
          <p className="min-w-0 flex-1 basis-60">
            <b className="font-semibold">This product is archived.</b> It&apos;s
            hidden from lists and can&apos;t be sold or restocked. Its history
            is kept.
          </p>
          {canManage && (
            <Button onClick={handleRestore} disabled={restoreState.isLoading}>
              <ArchiveRestore className="h-4 w-4" aria-hidden />
              {restoreState.isLoading ? "Restoring..." : "Restore"}
            </Button>
          )}
        </div>
      )}
      {actionError && !isArchiving && <FormError message={actionError} />}

      {/* SUMMARY */}
      <section className="flex flex-col gap-4 rounded-card border border-line bg-surface p-4 sm:flex-row sm:items-center sm:gap-5 md:p-5">
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          className="h-40 w-full !rounded-card sm:h-32 sm:w-32"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Header name={product.name} />
            {!isArchived && <StockBadge {...product} />}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
            <span className="font-mono text-[13px]">{product.sku}</span>
            {product.category && <span>{product.category}</span>}
            {product.supplier && (
              <span>
                Supplier:{" "}
                <Link
                  href={`/suppliers/${encodeURIComponent(product.supplier.supplierId)}`}
                  className="font-semibold text-ink hover:text-brand hover:underline"
                >
                  {product.supplier.name}
                </Link>
              </span>
            )}
            {product.rating != null && (
              <span
                className="flex"
                role="img"
                aria-label={`Rated ${product.rating} out of 5`}
              >
                <Rating rating={product.rating} />
              </span>
            )}
          </div>
          {!isArchived && (
            <ProductActions
              product={product}
              onRecord={setModal}
              onEdit={() => setIsEditing(true)}
              onArchive={() => {
                setActionError(null);
                setIsArchiving(true);
              }}
            />
          )}
        </div>
      </section>

      {/* FIGURES */}
      <dl className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <Stat
          label="In stock"
          value={
            <span className={isLow ? "text-warn" : undefined}>
              <LiveNumber value={product.stockQuantity} />
            </span>
          }
        >
          <StockMeter {...product} className="mb-2 mt-2.5" />
          Reorder at {product.reorderLevel.toLocaleString()}
        </Stat>
        <Stat label="Price" value={formatCurrency(product.price)}>
          {lastCost != null && `Last bought at ${formatCurrency(lastCost)}`}
        </Stat>
        <Stat
          label="Stock value"
          value={formatCurrency(product.price * product.stockQuantity)}
        >
          At the selling price
        </Stat>
        <Stat
          label={`Sold, last ${RECENT_DAYS} days`}
          value={
            recent
              ? `${unitsSold.toLocaleString()}${isPartial ? "+" : ""}`
              : "–"
          }
        >
          {recent &&
            `${formatCurrency(revenue)}${isPartial ? "+" : ""} revenue`}
        </Stat>
      </dl>

      {recent && recent.total > 0 && (
        <StockLevelCard
          product={product}
          movements={movements}
          hasAll={hasAll}
          now={now}
        />
      )}
      <StockHistory productId={productId} />

      {isEditing && (
        <ProductFormModal
          product={product}
          onClose={() => setIsEditing(false)}
        />
      )}
      {modal && !isArchived && (
        <StockMovementModal
          key={modal}
          mode={modal}
          product={product}
          onClose={closeMovement}
        />
      )}
      {isArchiving && (
        <Dialog
          title="Archive this product?"
          onClose={() => setIsArchiving(false)}
        >
          <DialogBody>
            <p>
              <b className="font-semibold">{product.name}</b> will be hidden
              from lists and can&apos;t be sold or restocked. Its history is
              kept, and you can restore it at any time.
            </p>
            {actionError && <FormError message={actionError} />}
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsArchiving(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleArchive}
              disabled={archiveState.isLoading}
              data-autofocus
            >
              {archiveState.isLoading ? "Archiving..." : "Archive"}
            </Button>
          </DialogFooter>
        </Dialog>
      )}
    </div>
  );
};

export default ProductDetail;
