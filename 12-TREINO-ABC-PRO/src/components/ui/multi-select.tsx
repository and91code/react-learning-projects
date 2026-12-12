import { X } from "lucide-react";

export type MultiSelectOption<Value extends string> = {
  value: Value;
  label: string;
};

export function MultiSelect<Value extends string>({
  options,
  value,
  onChange,
  onClear,
  emptyLabel,
  ariaLabel,
}: {
  options: MultiSelectOption<Value>[];
  value: Value[];
  onChange: (value: Value[]) => void;
  onClear?: () => void;
  emptyLabel: string;
  ariaLabel: string;
}) {
  const toggleValue = (optionValue: Value) => {
    onChange(
      value.includes(optionValue)
        ? value.filter((selectedValue) => selectedValue !== optionValue)
        : [...value, optionValue],
    );
  };

  return (
    <div className="relative">
      <details className="relative">
        <summary
          aria-label={ariaLabel}
          className="cursor-pointer rounded-lg border border-white/10 bg-slate-950 px-3 py-2 pr-9 text-white"
        >
          {value.length ? `${value.length} selecionado(s)` : emptyLabel}
        </summary>
        <div className="absolute right-0 z-20 mt-1 max-h-60 w-56 overflow-y-auto rounded-lg border border-white/10 bg-slate-900 p-3 shadow-xl">
          {options.map((option) => (
            <label
              key={option.value}
              className="flex items-center gap-2 py-1 text-xs text-slate-300"
            >
              <input
                type="checkbox"
                checked={value.includes(option.value)}
                onChange={() => toggleValue(option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>
      </details>
      {value.length > 0 && onClear && (
        <button
          type="button"
          aria-label="Limpar seleção de grupos"
          title="Limpar seleção de grupos"
          onClick={onClear}
          className="absolute right-2 top-1/2 z-10 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
