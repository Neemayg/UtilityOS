// Runs in the page's own JavaScript world (MAIN) so it can scale audio the page plays.
// The page keeps seeing the volume it set itself; the real output is multiplied by this tab's factor.
(() => {
  if (window.__utilityosVolume) return;
  const volDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "volume");
  const clamp = (v) => Math.max(0, Math.min(1, v));
  let factor = 1;
  const wanted = new WeakMap(); // element -> volume the page asked for
  const tracked = new Set();    // weak-ish: elements we have touched (for re-applying)

  const pageVolume = (el) => (wanted.has(el) ? wanted.get(el) : volDesc.get.call(el));
  const applyTo = (el) => {
    const w = pageVolume(el);
    wanted.set(el, w);
    tracked.add(new WeakRef(el));
    volDesc.set.call(el, clamp(w * factor));
  };

  Object.defineProperty(HTMLMediaElement.prototype, "volume", {
    configurable: true,
    enumerable: true,
    get() { return pageVolume(this); },
    set(v) { wanted.set(this, Number(v)); tracked.add(new WeakRef(this)); volDesc.set.call(this, clamp(Number(v) * factor)); },
  });

  // Elements created with `new Audio()` may never enter the DOM: catch them when they start playing.
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) { applyTo(this); return play.apply(this, args); };

  // Web Audio: route each live AudioContext's destination through a gain node.
  const gains = new Set();
  const destDesc = typeof BaseAudioContext !== "undefined" && Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, "destination");
  if (destDesc) {
    Object.defineProperty(BaseAudioContext.prototype, "destination", {
      configurable: true,
      get() {
        const real = destDesc.get.call(this);
        if (typeof OfflineAudioContext !== "undefined" && this instanceof OfflineAudioContext) return real;
        if (!this.__utilityosGain) {
          const g = GainNode.prototype.constructor === GainNode ? new GainNode(this, { gain: factor }) : this.createGain();
          g.connect(real);
          Object.defineProperty(this, "__utilityosGain", { value: g });
          gains.add(new WeakRef(g));
        }
        return this.__utilityosGain;
      },
    });
  }

  function setFactor(v) {
    factor = clamp(v);
    document.querySelectorAll("audio, video").forEach(applyTo);
    for (const ref of tracked) { const el = ref.deref(); if (el) volDesc.set.call(el, clamp(pageVolume(el) * factor)); else tracked.delete(ref); }
    for (const ref of gains) { const g = ref.deref(); if (g) g.gain.value = factor; else gains.delete(ref); }
  }

  new MutationObserver((records) => {
    if (factor === 1) return;
    for (const r of records) for (const n of r.addedNodes) {
      if (n instanceof HTMLMediaElement) applyTo(n);
      else if (n.querySelectorAll) n.querySelectorAll("audio, video").forEach(applyTo);
    }
  }).observe(document, { childList: true, subtree: true });

  window.addEventListener("message", (e) => {
    if (e.source === window && e.data && e.data.__utilityos === "set-volume" && typeof e.data.value === "number") setFactor(e.data.value);
  });

  // Test hook: the real output volume of an element (not the page-visible one).
  Object.defineProperty(window, "__utilityosVolume", { value: { actual: (el) => volDesc.get.call(el), factor: () => factor } });
})();
