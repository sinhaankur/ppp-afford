// Game framing for the affordability score — shared by the live card (step 1),
// the verdict (step 2) and the mobile HUD so the words never drift apart.

export interface Level {
  level: number;
  word: string;
  verdict: string;
}

export function levelFor(score: number): Level {
  if (score >= 90) return { level: 6, word: "Untouchable", verdict: "well within reach" };
  if (score >= 80) return { level: 5, word: "Comfortable", verdict: "well within reach" };
  if (score >= 70) return { level: 4, word: "Steady", verdict: "well within reach" };
  if (score >= 55) return { level: 3, word: "Climbing", verdict: "a stretch but doable" };
  if (score >= 40) return { level: 2, word: "Squeezed", verdict: "a stretch but doable" };
  return { level: 1, word: "Priced out", verdict: "a hard climb" };
}
