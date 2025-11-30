let actx;
export function ensureAudio() {
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)({
      latencyHint: "interactive",
    });
  }
  if (actx.state === "suspended") {
    actx.resume().catch(() => {});
  }
  return actx;
}