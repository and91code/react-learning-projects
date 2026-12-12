import type { ReactNode } from "react";

export function FormField({
  label,
  error,
  required = false,
  hasValue = true,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  hasValue?: boolean;
  children: ReactNode;
}) {
  const message = error || (required && !hasValue ? "Campo obrigatório." : "");

  return (
    <div className="space-y-2 text-sm text-slate-200">
      <label className="block space-y-2">
        <span>{label}</span>
        {children}
      </label>
      {message && <span role="alert" className="block text-xs text-rose-300">{message}</span>}
    </div>
  );
}
