import { ChevronLeft, ChevronRight } from "lucide-react";

type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  disabled?: boolean;
  onChange: (page: number) => void;
};

/** First, last, and the current page with its neighbours; 0 marks a gap. */
const visiblePages = (page: number, totalPages: number) => {
  const pages = [1, page - 1, page, page + 1, totalPages].filter(
    (n, i, all) => n >= 1 && n <= totalPages && all.indexOf(n) === i
  );
  return pages.flatMap((n, i) =>
    i > 0 && n - pages[i - 1] > 1 ? [0, n] : [n]
  );
};

const buttonClass =
  "flex h-10 min-w-10 items-center justify-center rounded-control border disabled:pointer-events-none disabled:opacity-40";

const Pagination = ({
  page,
  pageSize,
  total,
  totalPages,
  disabled = false,
  onChange,
}: PaginationProps) => (
  <nav
    aria-label="Pages"
    className="flex flex-wrap items-center justify-between gap-3 text-muted"
  >
    <span>
      Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of{" "}
      {total.toLocaleString()}
    </span>
    {totalPages > 1 && (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1 || disabled}
          aria-label="Previous page"
          className={`${buttonClass} border-line hover:bg-surface`}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        {visiblePages(page, totalPages).map((n, i) =>
          n === 0 ? (
            <span key={`gap-${i}`} className="px-1" aria-hidden>
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              disabled={disabled && n !== page}
              aria-label={`Page ${n}`}
              aria-current={n === page ? "page" : undefined}
              className={`${buttonClass} ${
                n === page
                  ? "border-line bg-surface font-semibold text-ink"
                  : "border-transparent hover:bg-surface"
              }`}
            >
              {n}
            </button>
          )
        )}
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages || disabled}
          aria-label="Next page"
          className={`${buttonClass} border-line hover:bg-surface`}
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    )}
  </nav>
);

export default Pagination;
