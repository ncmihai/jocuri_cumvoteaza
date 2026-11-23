/** Colour of a party the database holds no colour for. Neutral: it favours no one. */
export const FALLBACK_PARTY_COLOR = "#8e8ca8";

/** The party's own colour, or the neutral grey when it has none. */
export function partyColor(color: string | null | undefined): string {
  const trimmed = color?.trim();
  return trimmed ? trimmed : FALLBACK_PARTY_COLOR;
}
