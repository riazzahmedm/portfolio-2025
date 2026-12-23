// The logic of the trail map (ebc.html) that does not touch the page, so lib/trail-core.test.ts can run it.
;(function (g) {
  // stops: { p: scroll position 0-1, alt: metres }, in order. Returns where the walker is for a scroll position.
  g.trailState = function (stops, p) {
    let i = 0
    while (i < stops.length - 1 && p >= stops[i + 1].p) i++
    const a = stops[i], b = stops[i + 1] || a
    const t = b === a ? 0 : Math.max(0, Math.min(1, (p - a.p) / (b.p - a.p)))
    const near = b !== a && t > 0.55 ? i + 1 : i      // the next day takes over a little past halfway
    return { i, t, alt: Math.round((a.alt + (b.alt - a.alt) * t) / 10) * 10, near, card: p < 0.035 ? 0 : near }
  }
})(globalThis)
