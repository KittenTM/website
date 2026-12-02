export function pickDailyObservance(
  observances: string[],
  previousObservance: string | null,
  random: () => number = Math.random,
): string | null {
  const international = observances.filter((name) =>
    /^(?:international|world|global)\b/i.test(name)
  );
  const eligible = international.length > 0 ? international : observances;
  const alternatives = eligible.filter((name) => name !== previousObservance);
  const candidates = alternatives.length > 0 ? alternatives : eligible;
  if (candidates.length === 0) return null;

  const index = Math.floor(random() * candidates.length);
  return candidates[index] ?? null;
}
