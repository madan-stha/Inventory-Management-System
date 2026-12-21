import Link from "next/link";
import type { DashboardMetrics } from "@inventory/shared";
import Card from "@/app/(components)/Card";
import ProductImage from "@/app/(components)/ProductImage";
import { formatWholeCurrency } from "@/lib/currency";

const VISIBLE = 5;

const TopSellersCard = ({ data }: { data: DashboardMetrics }) => {
  const products = data.popularProducts.slice(0, VISIBLE);
  const mostSold = products[0]?.unitsSold ?? 1;

  return (
    <Card
      title="Top sellers"
      className="lg:col-span-2"
      aside={<span className="text-[13px] text-muted">By units sold</span>}
    >
      {products.length === 0 ? (
        <p className="border-t border-line px-4 py-6 text-muted">
          No sales in this period.
        </p>
      ) : (
        <ol>
          {products.map((product, i) => (
            <li key={product.productId} className="border-t border-line">
              <Link
                href={`/products/${encodeURIComponent(product.productId)}`}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-canvas"
              >
                <span className="w-3 text-xs text-muted" aria-hidden>
                  {i + 1}
                </span>
                <ProductImage
                  src={product.imageUrl}
                  alt=""
                  className="h-10 w-10"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {product.name}
                  </span>
                  <span className="block font-mono text-xs text-muted">
                    {product.sku}
                    <span className="font-sans sm:hidden">
                      {", "}
                      {product.unitsSold.toLocaleString()} units
                    </span>
                  </span>
                </span>
                <span className="hidden w-40 sm:block">
                  <span
                    className="block h-1.5 rounded-full bg-sunken"
                    aria-hidden
                  >
                    <span
                      className="block h-full rounded-full bg-bloom"
                      style={{
                        width: `${(product.unitsSold / mostSold) * 100}%`,
                      }}
                    />
                  </span>
                  <span className="mt-1 block text-xs text-muted">
                    {product.unitsSold.toLocaleString()} units
                  </span>
                </span>
                <span className="w-16 text-right font-semibold tabular-nums sm:w-20">
                  {formatWholeCurrency(product.revenue)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
};

export default TopSellersCard;
