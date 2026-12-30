import Link from "next/link";
import { buttonClass } from "@/app/(components)/Button";
import Card from "@/app/(components)/Card";
import ErrorState from "@/app/(components)/ErrorState";
import ProductImage from "@/app/(components)/ProductImage";
import Skeleton from "@/app/(components)/Skeleton";
import StockMeter from "@/app/(components)/StockMeter";
import { useHasRole } from "@/lib/useCurrentUser";
import { useLowStockProducts } from "@/lib/useLowStockProducts";
import { useGetOnOrderQuery, type Product } from "@/state/api";

const VISIBLE = 4;

const NeedsReorderCard = () => {
  const { products, count, isLoading, isError, refetch } =
    useLowStockProducts();

  const canOrder = useHasRole("MANAGER");
  const { data: onOrder = {} } = useGetOnOrderQuery();

  // Start an order at the supplier or, without one (or without the role),
  // record a purchase.
  const restockHref = ({ productId, supplierId }: Product) =>
    canOrder && supplierId
      ? `/purchase-orders/new?${new URLSearchParams({ supplierId, productId })}`
      : `/products/${encodeURIComponent(productId)}?action=purchase`;

  return (
    <Card
      title="Needs reorder"
      aside={
        count > 0 && (
          <span className="text-[13px] text-muted">
            {count} {count === 1 ? "product" : "products"}
          </span>
        )
      }
      footer={
        count > VISIBLE && (
          <Link
            href="/inventory"
            className="font-semibold text-brand hover:underline"
          >
            See all {count} in Inventory
          </Link>
        )
      }
    >
      {isError ? (
        <div className="px-4 pb-4">
          <ErrorState title="Couldn't load low stock." onRetry={refetch} />
        </div>
      ) : isLoading ? (
        <div className="space-y-3 px-4 pb-4">
          {Array.from({ length: VISIBLE }, (_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : count === 0 ? (
        <p className="border-t border-line px-4 py-6 text-muted">
          Every product is above its reorder level.
        </p>
      ) : (
        <ul>
          {products.slice(0, VISIBLE).map((product) => (
            <li
              key={product.productId}
              className="flex items-center gap-3 border-t border-line px-4 py-3"
            >
              <ProductImage
                src={product.imageUrl}
                alt=""
                className="h-10 w-10"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{product.name}</p>
                <StockMeter {...product} className="my-1.5" />
                <p className="text-xs text-muted">
                  {product.stockQuantity === 0
                    ? "None left"
                    : `${product.stockQuantity} left`}
                  , reorder at {product.reorderLevel}
                  {onOrder[product.productId] > 0 &&
                    `, ${onOrder[product.productId]} on order`}
                </p>
              </div>
              <Link
                href={restockHref(product)}
                aria-label={`Restock ${product.name}`}
                className={buttonClass()}
              >
                Restock
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};

export default NeedsReorderCard;
