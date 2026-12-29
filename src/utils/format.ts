/** 1,023,000 → "102만 3천" */
export function formatPeople(count: number): string {
  const man = Math.floor(count / 10000);
  const cheon = Math.round((count % 10000) / 1000);
  if (cheon === 10) return `${(man + 1).toLocaleString()}만`;
  return [man && `${man.toLocaleString()}만`, cheon && `${cheon}천`].filter(Boolean).join(' ') || '0';
}

const SHORT_NAMES: Record<string, string> = {
  충청북도: '충북', 충청남도: '충남', 전라남도: '전남', 전북특별자치도: '전북', 경상북도: '경북', 경상남도: '경남',
};

/** 전라남도 → 전남, 서울특별시 → 서울 */
export function shortName(name: string): string {
  return SHORT_NAMES[name] ?? name.slice(0, 2);
}

/** 346 → "346명", 77,012 → "7만 7천 명" */
export function formatExact(people: number): string {
  return people < 1000 ? `${people}명` : `${formatPeople(people)} 명`;
}
