import Link from "next/link";
import type { Product } from "@inventory/shared";
import LiveNumber from "@/app/(components)/LiveNumber";
import ProductImage from "@/app/(components)/ProductImage";
import StockBadge from "@/app/(components)/StockBadge";
import StockMeter from "@/app/(components)/StockMeter";
import { formatCurrency } from "@/lib/currency";

const StatusBadge = ({ product }: { product: Product }) =>
  product.deletedAt ? (
    <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-muted">
      Archived
    </span>
  ) : (
    <StockBadge {...product} />
  );

const productHref = (product: Product) =>
  `/products/${encodeURIComponent(product.productId)}`;

export const ProductCard = ({ product }: { product: Product }) => (
  <Link
    href={productHref(product)}
    className="flex flex-col overflow-hidden rounded-card border border-line bg-surface transition-colors hover:border-brand"
  >
    <div className="relative">
      <ProductImage
        src={product.imageUrl}
        alt=""
        className="h-36 w-full !rounded-none"
      />
      <span className="absolute left-2.5 top-2.5 flex">
        <StatusBadge product={product} />
      </span>
    </div>
    <div className="flex flex-1 flex-col gap-2.5 p-3.5">
      <div>
        <h2 className="truncate font-semibold" title={product.name}>
          {product.name}
        </h2>
        <p className="mt-0.5 flex gap-2 text-xs text-muted">
          <span className="font-mono">{product.sku}</span>
          <span className="truncate">{product.category}</span>
        </p>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-display text-lg font-semibold">
          {formatCurrency(product.price)}
        </span>
        <span className="truncate text-xs text-muted">
          {product.supplier?.name}
        </span>
      </div>
      <div className="mt-auto">
        <StockMeter {...product} />
        <p className="mt-1.5 flex justify-between text-xs text-muted">
          <span>
            <b className="font-semibold text-ink">
              <LiveNumber value={product.stockQuantity} />
            </b>{" "}
            in stock
          </span>
          <span>reorder at {product.reorderLevel.toLocaleString()}</span>
        </p>
      </div>
    </div>
  </Link>
);

export const ProductRow = ({ product }: { product: Product }) => (
  <Link
    href={productHref(product)}
    className="flex items-center gap-3 px-3.5 py-3 hover:bg-canvas"
  >
    <ProductImage src={product.imageUrl} alt="" className="h-12 w-12" />
    <div className="min-w-0 flex-1">
      <h2 className="truncate font-semibold">{product.name}</h2>
      <p className="mt-0.5 flex gap-2 text-xs text-muted">
        <span className="font-mono">{product.sku}</span>
        <span className="hidden truncate sm:inline">{product.category}</span>
        <span className="md:hidden">{formatCurrency(product.price)}</span>
        {product.deletedAt && <span className="sm:hidden">Archived</span>}
      </p>
    </div>
    <span className="hidden w-44 truncate text-muted lg:block">
      {product.supplier?.name}
    </span>
    <span className="hidden w-24 text-right font-semibold tabular-nums md:block">
      {formatCurrency(product.price)}
    </span>
    <div className="w-20 md:ml-4 md:w-32">
      <StockMeter {...product} />
      <p className="mt-1 text-xs text-muted">
        <LiveNumber value={product.stockQuantity} /> in stock
      </p>
    </div>
    <span className="hidden w-28 justify-end sm:flex">
      <StatusBadge product={product} />
    </span>
  </Link>
);
