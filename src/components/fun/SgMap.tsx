import { useEffect, useState } from "react";
import { MAP_WIDTH, type projectAreas } from "../../lib/fun/map";

interface MapResult {
  choice: string;
  confidence: number;
  probabilities: Record<string, number>;
  inScope: number;
  model: string;
}
type Status = "idle" | "thinking" | "done" | "error";

const EXAMPLES = [
  "east side best side",
  "somewhere that proves Yishun isn't that bad",
  "places to cry after a bad meeting",
  "a first date with Wi-Fi",
  "supper at 2am",
];

// The map, rank bars, and legend all sample the active view's colour stops.
const RAMP = ["#eef3f9", "#c9dcf3", "#8fb8ea", "#4a86d8", "#1d4ed8", "#172f7a"].map(
  (color, index) => `var(--map-stop-${index}, ${color})`,
);
function rampColor(t: number) {
  const x = Math.min(1, Math.max(0, t)) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(x));
  return `color-mix(in srgb, ${RAMP[i]} ${(1 - (x - i)) * 100}%, ${RAMP[i + 1]})`;
}

const pct = (n: number) => (n >= 0.01 ? `${Math.round(n * 100)}%` : "<1%");

export default function SgMap({ areas, height }: ReturnType<typeof projectAreas>) {
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<MapResult | null>(null);
  const [pinned, setPinned] = useState("");
  const [hover, setHover] = useState<string | null>(null);
  const [canInspect, setCanInspect] = useState(false);
  useEffect(() => setCanInspect(true), []);

  async function ask(text: string) {
    const q = text.trim();
    if (q.length < 3 || status === "thinking") return;
    setQuery(q);
    setStatus("thinking");
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/sg-map", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setAsked(q);
      setResult(data);
      setStatus("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setStatus("error");
    }
  }

  const shaded = result && result.inScope >= 0.5 ? result : null;
  const maxP = shaded ? Math.max(...Object.values(shaded.probabilities)) : 1;
  const top = shaded ? areas.find((a) => a.id === shaded.choice) : undefined;
  const ranked = shaded
    ? areas
        .map((a) => ({ ...a, p: shaded.probabilities[a.id] ?? 0 }))
        .sort((a, b) => b.p - a.p)
        .slice(0, 6)
    : [];
  const labelled = new Set(top ? [top.id] : []);
  const hovered = areas.find((a) => a.id === (hover || pinned));
  const hoverLabel = hovered
    ? `${hovered.name}${shaded ? ` · ${pct(shaded.probabilities[hovered.id] ?? 0)}` : ""}`
    : "";
  const hoverLabelWidth = Math.max(150, hoverLabel.length * 14);

  return (
    <div className="sg">
      <form
        className="sg-ask"
        onSubmit={(e) => {
          e.preventDefault();
          ask(query);
        }}
      >
        <label className="nb-label" htmlFor="sg-q">
          What are you in the mood for?
        </label>
        <div className="sg-row">
          <input
            id="sg-q"
            className="sg-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="places to cry after a bad meeting"
            maxLength={200}
            autoComplete="off"
          />
          <button className="nb-btn" disabled={query.trim().length < 3 || status === "thinking"}>
            {status === "thinking" ? "Jev is thinking" : "Ask Jev"}
          </button>
        </div>
        <p className="sg-examples nb-mono">
          <span data-skin="editorial">or try:{" "}</span>
          {EXAMPLES.map((ex) => (
            <button type="button" key={ex} onClick={() => ask(ex)} disabled={status === "thinking"}>
              {ex}
            </button>
          ))}
        </p>
      </form>

      <div className="sg-grid">
        <figure className="sg-map" data-thinking={status === "thinking"} data-ranked={!!shaded}>
          <div className="map-instrument-head" data-skin="playground">
            <label htmlFor="inspect-area">Singapore</label>
            <select id="inspect-area" aria-label="Inspect a planning area" disabled={!canInspect} value={pinned} onChange={event => setPinned(event.target.value)}>
              <option value="">Explore {areas.length} areas</option>
              {areas.map(area => <option key={area.id} value={area.id}>{area.name}</option>)}
            </select>
          </div>
          <svg viewBox={`-10 -10 ${MAP_WIDTH + 20} ${height + 20}`} role="img" aria-label="Map of Singapore planning areas">
            {areas.map((a) => {
              const p = shaded?.probabilities[a.id] ?? 0;
              const t = shaded ? Math.sqrt(p / maxP) : 0;
              const dist = top ? Math.hypot(a.cx - top.cx, a.cy - top.cy) : 0;
              return (
                <path
                  key={a.id}
                  d={a.d}
                  className="sg-area"
                  data-top={a.id === top?.id}
                  style={{
                    fill: shaded ? rampColor(t) : RAMP[0],
                    transitionDelay: shaded ? `${Math.round(dist * 1.1)}ms` : "0ms",
                  }}
                  onPointerEnter={(event) => { if (event.pointerType === "mouse") setHover(a.id); }}
                  onPointerLeave={() => setHover(null)}
                  onClick={() => setPinned(current => current === a.id ? "" : a.id)}
                />
              );
            })}
            <g className="sg-borders" aria-hidden="true">
              {areas.map((a) => (
                <path key={a.id} d={a.d} vectorEffect="non-scaling-stroke" />
              ))}
            </g>
            {!shaded && !hovered && status !== "thinking" && (
              <g className="map-places" data-skin="playground" aria-hidden="true">
                {areas.filter(area => ["Yishun", "Bedok"].includes(area.name)).map(area => (
                  <g key={area.id} transform={`translate(${area.cx} ${area.cy})`}>
                    <circle r="7" /><text x="12" y="5">{area.name}</text>
                  </g>
                ))}
              </g>
            )}
            {hovered && <path d={hovered.d} className="sg-hover" vectorEffect="non-scaling-stroke" />}
            {top && <path d={top.d} className="sg-pulse" />}
            {areas
              .filter((a) => labelled.has(a.id) && a.id !== hovered?.id)
              .map((a) => (
                <g key={a.id} className="sg-label" transform={`translate(${a.cx},${a.cy})`}>
                  <text className="sg-label-name" y="-44">{a.name}</text>
                  <text className="sg-label-p" y="-18">
                    {pct(shaded!.probabilities[a.id])}
                  </text>
                </g>
              ))}
            {hovered && (
              <g className="sg-hover-label" transform={`translate(${hovered.cx},${hovered.cy})`} aria-hidden="true">
                <rect x={-hoverLabelWidth / 2} y="-44" width={hoverLabelWidth} height="36" rx="6" />
                <text y="-20">{hoverLabel}</text>
              </g>
            )}
          </svg>
          <figcaption className="sg-caption">
            <div className="sg-legend" data-active={!!shaded}>
              <span className="nb-mono sg-legend-title">How likely each area is the answer</span>
              <span className="sg-ramp" style={{ background: `linear-gradient(90deg, ${RAMP.join(", ")})` }} />
              <span className="nb-mono sg-ticks">
                <span>0%</span>
                <span>{shaded ? pct(maxP / 4) : ""}</span>
                <span>{shaded ? pct(maxP) : "more likely"}</span>
              </span>
            </div>
            <p className="nb-mono sg-hovered">
              {hovered
                ? `${hovered.name}${shaded ? `: ${pct(shaded.probabilities[hovered.id] ?? 0)}` : ""}`
                : "Tap or hover over an area to see its name."}
            </p>
          </figcaption>
        </figure>

        <div className="sg-side" aria-live={status === "idle" ? "off" : "polite"}>
          {status === "idle" && (
            <p className="sg-hint" data-skin="editorial">
              Ask something above and your best match, plus the next five, will show up here.
            </p>
          )}
          {status === "idle" && <div data-skin="playground" className="area-readout">
            <p className="nb-label">{hovered ? hovered.region : "Planning areas"}</p>
            <p className="area-name">{hovered ? hovered.name : `${areas.length} areas`}</p>
            <p className="sg-hint">{hovered ? "Ask Jev to compare this area with the rest of Singapore." : "Hover or tap the map to inspect a neighbourhood."}</p>
          </div>}
          {status === "thinking" && (
            <p className="nb-mono sg-status">
              weighing every part of the island<span className="nb-caret" />
            </p>
          )}
          {status === "error" && <p className="nb-error nb-mono">{error}</p>}
          {result && !shaded && (
            <p className="sg-hint">That's not really a "where" question. Try a food, a vibe or a mood.</p>
          )}
          {shaded && top && (
            <>
              <p className="nb-label">"{asked}"</p>
              <p className="sg-answer">{top.name}</p>
              <p className="nb-mono nb-conf">Jev is {pct(shaded.probabilities[top.id] ?? 0)} sure</p>
              <p className="nb-label sg-rank-title">Top picks</p>
              <table className="nb-dist sg-rank">
                <tbody>
                  {ranked.map((r, i) => (
                    <tr key={r.id} data-top={r.id === top.id} style={{ "--i": i } as React.CSSProperties}>
                      <th scope="row">{r.name}</th>
                      <td className="nb-bar-cell">
                        <span className="nb-bar" style={{ "--w": r.p, background: rampColor(0.25 + 0.75 * Math.sqrt(r.p / maxP)) } as React.CSSProperties} />
                      </td>
                      <td className="nb-mono nb-num">{pct(r.p)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="nb-mono nb-foot">Out of 55 areas. {shaded.model}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
