import { useState } from "react";
import Link from "next/link";
import { DataGrid, GridColDef, GridPaginationModel } from "@mui/x-data-grid";
import {
  formatOrderNumber,
  movementReasonLabels,
  movementTypes,
  type MovementType,
  type StockMovement,
} from "@inventory/shared";
import ErrorState from "@/app/(components)/ErrorState";
import { formatCurrency } from "@/lib/currency";
import { useGetProductMovementsQuery } from "@/state/api";
import { movementStyles } from "./movementTypes";

const dateTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});
const formatAmount = (value: number | null) =>
  value == null ? "" : formatCurrency(value);

const columns: GridColDef<StockMovement>[] = [
  {
    field: "createdAt",
    headerName: "Date",
    width: 180,
    valueFormatter: (value: string) => dateTime.format(new Date(value)),
  },
  {
    field: "type",
    headerName: "Type",
    width: 125,
    renderCell: ({ row }) => (
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${movementStyles[row.type].pill}`}
      >
        {movementStyles[row.type].label}
      </span>
    ),
  },
  {
    field: "quantityChange",
    headerName: "Change",
    width: 95,
    type: "number",
    renderCell: ({ row }) => (
      <span className={`font-semibold ${movementStyles[row.type].text}`}>
        {row.quantityChange > 0 ? "+" : ""}
        {row.quantityChange.toLocaleString()}
      </span>
    ),
  },
  {
    field: "stockAfter",
    headerName: "Stock after",
    width: 110,
    type: "number",
  },
  {
    field: "unitAmount",
    headerName: "Unit price / cost",
    width: 135,
    type: "number",
    valueFormatter: formatAmount,
  },
  {
    field: "totalAmount",
    headerName: "Total",
    width: 125,
    type: "number",
    valueFormatter: formatAmount,
  },
  {
    field: "performedBy",
    headerName: "By",
    width: 130,
    valueGetter: (_value, row) => row.performedBy?.name ?? "",
  },
  {
    field: "reason",
    headerName: "Details",
    flex: 1,
    minWidth: 200,
    valueGetter: (_value, row) =>
      [
        row.reason ? (movementReasonLabels[row.reason] ?? row.reason) : null,
        row.note,
      ]
        .filter(Boolean)
        .join(": "),
    renderCell: ({ row, value }) =>
      row.purchaseOrder ? (
        <Link
          href={`/purchase-orders/${encodeURIComponent(row.purchaseOrder.orderId)}`}
          className="font-semibold text-brand hover:underline"
        >
          {formatOrderNumber(row.purchaseOrder.number)}
        </Link>
      ) : (
        value
      ),
  },
];

const typeFilters = [undefined, ...movementTypes];

const StockHistory = ({ productId }: { productId: string }) => {
  const [type, setType] = useState<MovementType | undefined>();
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({
    page: 0,
    pageSize: 10,
  });
  const { data, currentData, isFetching, isError, refetch } =
    useGetProductMovementsQuery({
      productId,
      page: paginationModel.page + 1,
      pageSize: paginationModel.pageSize,
      ...(type && { type }),
    });

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">Stock history</h2>
        <div role="group" aria-label="Type" className="flex flex-wrap gap-2">
          {typeFilters.map((value) => (
            <button
              key={value ?? "all"}
              type="button"
              aria-pressed={type === value}
              onClick={() => {
                setType(value);
                setPaginationModel((model) => ({ ...model, page: 0 }));
              }}
              className={`h-9 rounded-full border px-3 text-[13px] font-medium ${
                type === value
                  ? "border-ink bg-ink text-canvas"
                  : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              {value ? movementStyles[value].plural : "All"}
            </button>
          ))}
        </div>
      </div>
      {isError ? (
        <ErrorState
          title="Couldn't load the stock history."
          onRetry={refetch}
        />
      ) : (
        <DataGrid
          rows={data?.items ?? []}
          columns={columns}
          getRowId={(row) => row.movementId}
          rowCount={data?.total ?? 0}
          loading={isFetching && !currentData}
          paginationMode="server"
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[10, 25, 50]}
          disableColumnSorting
          disableColumnFilter
          disableRowSelectionOnClick
          autoHeight
          localeText={{
            noRowsLabel: type
              ? "Nothing of this type yet."
              : "No stock movements yet. Record a sale or purchase to start the history.",
          }}
        />
      )}
    </section>
  );
};

export default StockHistory;
