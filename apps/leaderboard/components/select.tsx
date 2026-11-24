"use client";

/**
 * A compact picker for narrow screens, where a segmented control with many options won't fit. It
 * looks like one of the page's segmented controls, but opens the phone's native picker. The select
 * is 16px under its caption-sized label, so iOS doesn't zoom in on tap.
 */
export function Select<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const current = options.find((option) => option.value === value);
  return (
    <label className="relative inline-flex min-h-10 cursor-pointer items-center gap-e2e-8 border border-e2e-neutral-700 px-e2e-8 focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-e2e-pass">
      <span className="type-caption text-e2e-neutral-500">{label}</span>
      <span className="type-caption text-e2e-blank">{current?.label}</span>
      <svg width="8" height="5" viewBox="0 0 8 5" aria-hidden className="text-e2e-neutral-400">
        <path d="M0 0h8L4 5z" fill="currentColor" />
      </svg>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="absolute inset-0 cursor-pointer appearance-none text-base opacity-0"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
