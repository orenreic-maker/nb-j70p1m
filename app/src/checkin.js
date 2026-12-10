/** Toast after a mood tap on the evening check-in. One day is singular; two or more keep the count. */
export function checkinTapToast(streak) {
  const n = Math.max(0, Math.floor(Number(streak) || 0));
  if (n === 1) return 'נשמר ✓ · רצף של יום אחד';
  return `נשמר ✓ · רצף ${n} ימים`;
}

/** Visible label on the journal craving control. It is optional. */
export function craveSliderLabel() {
  return 'לא חובה';
}

export function craveFieldHeading() {
  return `עוצמת החשק היום · ${craveSliderLabel()}`;
}
