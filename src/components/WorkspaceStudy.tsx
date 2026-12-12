import { GlassTabs } from "./liquid-glass/glass-tabs";
import { useProjectChoice } from "./useProjectChoice";
import "../styles/workspace.css";

const tools = ["docs", "sheets", "slides"] as const;
const options = tools.map((value, i) => ({ value, label: ["Docs", "Sheets", "Slides"][i] }));

function RouteMap() {
  return (
    <svg className="gs-map" viewBox="0 0 146 126" fill="none" aria-hidden="true">
      <rect width="146" height="126" fill="#d5edc2"/>
      <path d="M0 80C25 67 27 84 56 72S80 16 108 30 146 21 146 21V0H0Z" fill="#b3dba7"/>
      <path d="M14 126Q30 89 68 105T146 77V126Z" fill="#b7dda0"/>
      <path d="M-5 25C64 4 48 78 87 78S126 73 140 135" stroke="#fffbea" strokeWidth="22"/>
      <path d="M-5 25C64 4 48 78 87 78S126 73 140 135" stroke="#6db8f2" strokeWidth="17"/>
      <path d="M-5 25C64 4 48 78 87 78S126 73 140 135" stroke="#d7f5ff" strokeWidth="1.5" strokeDasharray="8 9"/>
      <ellipse cx="116" cy="25" rx="20" ry="12" transform="rotate(-23 116 25)" fill="#65b0ed" stroke="#e7f5c9" strokeWidth="4"/>
      <g stroke="#f7ffed" strokeWidth="4">
        <path d="M-4 51L38 67 52 129M62-4 76 22 67 37M102 130 109 85 149 62"/>
        <path d="M16 93 37 67 78 43 91 48 106 35"/>
      </g>
      {[[16, 42], [48, 10], [21, 57], [79, 109], [94, 101], [13, 112], [93, 15], [128, 50], [141, 40]].map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x + 2} cy={y + 4} rx="6" ry="4" fill="#649860" opacity=".4"/>
          <circle cx={x} cy={y} r="6" fill="#218060"/>
          <circle cx={x - 1} cy={y - 2} r="4" fill="#4eaa66"/>
        </g>
      ))}
      <g transform="rotate(-30 57 55)">
        <rect x="43" y="50" width="28" height="10" rx="2" fill="#725a44"/>
        <path d="M46 52v6m5-6v6m5-6v6m5-6v6m5-6v6" stroke="#ffeecc" strokeWidth="2"/>
      </g>
      <path d="M16 93 37 67 78 43 91 48 106 35" stroke="#fc5627" strokeWidth="4" strokeLinejoin="round" className="gs-route"/>
      {[[16, 93], [78, 43], [106, 35]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="4.5" fill="#fff" stroke="#b73513" strokeWidth="2.5"/>
      ))}
      <path d="M106 32Q88 13 106 11Q124 13 106 32Z" fill="#f85428" stroke="#ad310e" strokeWidth="1.2"/>
      <circle cx="106" cy="20" r="3" fill="#fff"/>
    </svg>
  );
}

function WalkBrief() {
  return <>
    <div className="gs-copy">
      <span>Saturday · 8 am</span>
      <strong>Bishan river walk</strong>
      <p>Meet at the bridge. Follow the river through the grove to the pond.</p>
    </div>
    <RouteMap />
  </>;
}

function WalkSheet() {
  return (
    <table aria-label="Bishan river walk distances and estimated walking times">
      <thead><tr><th>Route</th><th>Distance</th><th>Time</th></tr></thead>
      <tbody>
        <tr><td>Bridge → Grove</td><td><i style={{width:"40%"}}/>0.8 km</td><td>10 min</td></tr>
        <tr><td>Grove → Pond</td><td><i style={{width:"60%"}}/>1.2 km</td><td>15 min</td></tr>
      </tbody>
      <tfoot><tr><th>Total</th><td>2 km</td><td>25 min</td></tr></tfoot>
    </table>
  );
}

function WalkSlide() {
  return <>
    <div className="gs-copy">
      <span>Bishan river walk</span>
      <strong>2 km</strong>
      <p>Bridge to pond · 25 min</p>
    </div>
    <RouteMap />
  </>;
}

export default function WorkspaceStudy() {
  const [tool, select] = useProjectChoice("tool", tools, true);
  return (
    <div className="workspace-study" data-editor={tool} data-project-choice="tool" data-choices={tools.join(" ")}>
      <div className="gs-window">
        <div className="gs-chrome">
          <svg width="16" height="18" viewBox="0 0 16 18" fill="none" aria-hidden="true">
            <path fill="currentColor" d="M0 2Q0 0 2 0H10L16 6V16Q16 18 14 18H2Q0 18 0 16Z"/>
            <path fill="#fff" opacity=".55" d="M10 0V6H16Z"/>
            <path d={tool === "docs" ? "M3 8H12M3 11H12M3 14H9" : tool === "sheets" ? "M3 8H13V14H3ZM3 11H13M7 8V14" : "M3 8H13V14H3Z"} stroke="white" strokeWidth="1.3"/>
          </svg>
          <b>GovSuite</b>
          <span>Fictional example</span>
          <div className="gs-avatars" aria-hidden="true"><i>J</i><i>N</i></div>
        </div>
        <div className="gs-content" key={tool} aria-live="polite">
          {tool === "docs" ? <WalkBrief /> : tool === "sheets" ? <WalkSheet /> : <WalkSlide />}
        </div>
      </div>
      <GlassTabs options={options} value={tool} onValueChange={select} aria-label="GovSuite editor preview" className="liquid-segments workspace-tabs" highlightClassName="liquid-selection" size="lg"/>
    </div>
  );
}
