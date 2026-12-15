/**
 * Normalizador local de vocabulario MASC (México - LGMASC) para limpiar
 * errores fonéticos frecuentes del dictado en voz sin añadir latencia.
 */
export function normalizeMediationText(raw: string): string {
  let text = raw.replace(/\s+/g, " ").trim();
  if (!text) return "";

  const replacements: Array<[RegExp, string]> = [
    [/\b(el\s+eje\s+m[aá]s|l\s*g\s*m\s*a\s*s\s*c|el\s+g\s+m[aá]s|lg\s+m[aá]s|ele\s+ge\s+m[aá]s)\b/gi, "LGMASC"],
    [/\b(cauc[uú]s|caucos|cauc[uú])\b/gi, "caucus"],
    [/\b(d\s*a\s*m)\b/gi, "DAM"],
    [/\b(n\s*n\s*a)\b/gi, "NNA"],
    [/\b(m\s*a\s*s\s*c)\b/gi, "MASC"],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Selecciona el texto corregido por el modelo solo si mantiene una longitud
 * coherente con la intervención original del mediador.
 */
export function pickSafeCleanedText(
  original: string,
  candidate?: string | null
): string {
  const base = original.trim();
  if (!candidate || typeof candidate !== "string") {
    return base;
  }
  const cleaned = candidate.trim();
  if (!cleaned) {
    return base;
  }

  const minLen = Math.floor(base.length * 0.5);
  const maxLen = Math.ceil(base.length * 1.8) + 25;
  if (cleaned.length < minLen || cleaned.length > maxLen) {
    return base;
  }

  return cleaned;
}
