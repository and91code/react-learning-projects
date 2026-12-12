export function levelLabel(level: string | undefined) {
  if (!level) return "Pendente de classificação";
  if (level === "BAIXO") return "Baixo";
  if (level === "MEDIO") return "Médio";
  return "Alto";
}
