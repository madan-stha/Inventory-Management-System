type FilterPillsProps<T> = {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

/** A row of rounded buttons of which one is on. */
const FilterPills = <T extends string | undefined>({
  label,
  value,
  options,
  onChange,
}: FilterPillsProps<T>) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
    {options.map((option) => (
      <button
        key={option.value ?? "all"}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={`h-9 rounded-full border px-3 text-[13px] font-medium md:h-8 ${
          option.value === value
            ? "border-ink bg-ink text-canvas"
            : "border-line bg-surface text-muted hover:text-ink"
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export default FilterPills;
