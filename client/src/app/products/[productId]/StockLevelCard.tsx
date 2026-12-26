import type { Product, StockMovement } from "@inventory/shared";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card from "@/app/(components)/Card";
import { cssColor } from "@/theme/tokens";
import { movementStyles } from "./movementTypes";

const DAY_MS = 24 * 60 * 60 * 1000;
export const CHART_DAYS = 90;

type Point = { time: number; stock: number; movement?: StockMovement };

/**
 * Stock over the window as steps: the level it opened at, each movement, and
 * the level now. `movements` is newest first, and may be cut short.
 */
const toPoints = (
  product: Product,
  movements: StockMovement[],
  hasAll: boolean,
  now: number
): Point[] => {
  const windowStart = now - CHART_DAYS * DAY_MS;
  const oldestFirst = [...movements].reverse();
  const inWindow = oldestFirst.filter(
    ({ createdAt }) => Date.parse(createdAt) >= windowStart
  );
  const points: Point[] = inWindow.map((movement) => ({
    time: Date.parse(movement.createdAt),
    stock: movement.stockAfter,
    movement,
  }));

  const first = inWindow[0];
  if (!first) {
    points.push({ time: windowStart, stock: product.stockQuantity });
  } else {
    // The level at the start is only known if an earlier movement was loaded,
    // or if this is the first one ever and there was already stock.
    const openingStock = first.stockAfter - first.quantityChange;
    const startsBefore = inWindow.length < movements.length;
    if (startsBefore || (hasAll && openingStock !== 0)) {
      points.unshift({ time: windowStart, stock: openingStock });
    }
  }
  points.push({
    time: Math.max(now, points[points.length - 1].time),
    stock: product.stockQuantity,
  });
  return points;
};

const formatDay = (time: number) =>
  new Date(time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

const tick = { fontSize: 12, fill: cssColor("faint") };

const MovementDot = (props: { cx?: number; cy?: number; payload?: Point }) => {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null || !payload?.movement) return <g />;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={3.5}
      fill={cssColor("surface")}
      stroke={cssColor(movementStyles[payload.movement.type].dot)}
      strokeWidth={2}
    />
  );
};

const PointTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: Point }[];
}) => {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  const { movement } = point;
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 text-[13px]">
      <p className="font-semibold">{formatDay(point.time)}</p>
      {movement && (
        <p className={movementStyles[movement.type].text}>
          {movementStyles[movement.type].label}{" "}
          {movement.quantityChange > 0 ? "+" : ""}
          {movement.quantityChange.toLocaleString()}
        </p>
      )}
      <p className="text-muted">{point.stock.toLocaleString()} in stock</p>
    </div>
  );
};

type StockLevelCardProps = {
  product: Product;
  movements: StockMovement[];
  /** False when older movements exist that weren't loaded. */
  hasAll: boolean;
  now: number;
};

const StockLevelCard = ({
  product,
  movements,
  hasAll,
  now,
}: StockLevelCardProps) => {
  const points = toPoints(product, movements, hasAll, now);

  return (
    <Card
      title={`Stock level, last ${CHART_DAYS} days`}
      aside={
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
          {Object.values(movementStyles).map(({ label, dot }) => (
            <li key={label} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full border-2"
                style={{ borderColor: cssColor(dot) }}
                aria-hidden
              />
              {label}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span
              className="w-4 border-t-2 border-dashed border-warn"
              aria-hidden
            />
            Reorder level {product.reorderLevel.toLocaleString()}
          </li>
        </ul>
      }
    >
      <div className="h-52 pb-2 pr-4">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 8 }}>
            <CartesianGrid vertical={false} stroke={cssColor("line")} />
            <XAxis
              dataKey="time"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              tickFormatter={formatDay}
              tick={tick}
              tickLine={false}
              axisLine={{ stroke: cssColor("line") }}
              minTickGap={32}
            />
            <YAxis
              tick={tick}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              domain={[0, "auto"]}
            />
            <Tooltip content={<PointTooltip />} />
            <Area
              dataKey="stock"
              type="stepAfter"
              stroke={cssColor("brand")}
              strokeWidth={2}
              fill={cssColor("brand")}
              fillOpacity={0.1}
              dot={<MovementDot />}
              isAnimationActive={false}
            />
            <ReferenceLine
              y={product.reorderLevel}
              stroke={cssColor("warn")}
              strokeDasharray="5 4"
              ifOverflow="extendDomain"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

export default StockLevelCard;
