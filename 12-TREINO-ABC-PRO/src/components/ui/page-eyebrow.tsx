import type { ReactNode } from "react";

interface PageEyebrowProps {
  children: ReactNode;
  visible?: boolean;
}

export function PageEyebrow({ children, visible = false }: PageEyebrowProps) {
  if (!visible) return null;

  return (
    <p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">
      {children}
    </p>
  );
}
