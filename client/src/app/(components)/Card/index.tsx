import type { ReactNode } from "react";

type CardProps = {
  title: string;
  /** Right side of the title row: a legend, total or short note. */
  aside?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
};

const Card = ({
  title,
  aside,
  footer,
  className = "",
  children,
}: CardProps) => (
  <section
    className={`flex min-w-0 flex-col rounded-card border border-line bg-surface ${className}`}
  >
    <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {aside}
    </div>
    <div className="flex-1">{children}</div>
    {footer && (
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-[13px] text-muted">
        {footer}
      </div>
    )}
  </section>
);

export default Card;
