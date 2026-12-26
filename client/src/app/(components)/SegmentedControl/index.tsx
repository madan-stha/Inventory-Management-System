type SegmentedControlProps<T extends string> = {
  label: string;
  value: T;
  /** `title` is the full wording when `label` is an abbreviation. */
  options: { value: T; label: string; title?: string }[];
  onChange: (value: T) => void;
};

const SegmentedControl = <T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) => (
  <div
    role="group"
    aria-label={label}
    className="flex gap-0.5 rounded-control bg-sunken p-1"
  >
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        aria-label={option.title}
        title={option.title}
        onClick={() => onChange(option.value)}
        className={`h-9 flex-1 rounded-md px-3.5 text-[13px] font-medium md:h-8 ${
          option.value === value
            ? "bg-surface text-ink shadow-sm"
            : "text-muted hover:text-ink"
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export default SegmentedControl;
