// A tiny synthesized "detent" tick — the click a physical wheel makes as it snaps to
// the next notch. Pure Web Audio, no asset, works offline. Very short + quiet so it
// reads as tactile feedback, not a notification. Lazily creates one shared AudioContext
// on first use (which only happens inside a user gesture, so it never autoplays), and
// honours prefers-reduced-motion and an explicit mute.

let ctx: AudioContext | null = null;
let muted = false;

export function setTickMuted(v: boolean) {
  muted = v;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

export function tick() {
  if (typeof window === "undefined" || muted || prefersReducedMotion()) return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    // A short filtered blip: a quick pitch drop through a band-pass, ~18ms.
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.018);

    filter.type = "bandpass";
    filter.frequency.value = 1400;
    filter.Q.value = 0.8;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.002); // soft, quiet
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch {
    // Audio is a nicety — never let it break the interaction.
  }
}
