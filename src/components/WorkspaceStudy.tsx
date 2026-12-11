import { GlassTabs } from "./liquid-glass/glass-tabs";
import { useProjectChoice } from "./useProjectChoice";

const tools = ["docs","sheets","slides"] as const;
const options = tools.map((value,i)=>({value,label:["Docs","Sheets","Slides"][i]}));

export default function WorkspaceStudy() {
  const [tool,select] = useProjectChoice("tool", tools, true);
  return <div className="workspace-study" data-project-choice="tool" data-choices={tools.join(" ")}>
    <div className="workspace-paper" aria-live="polite">
      <div className="paper-head"><span>GovSuite</span><span>Workflow example</span></div>
      <div className="paper-body" key={tool}>
        {tool==="docs" && <><small>Team document</small><strong>Project brief</strong><div className="paper-lines" aria-hidden="true"><i/><i/><i/></div></>}
        {tool==="sheets" && <><small>Team spreadsheet</small><table><thead><tr><th>Work item</th><th>Status</th></tr></thead><tbody><tr><td>Draft brief</td><td>Ready</td></tr><tr><td>Team review</td><td>In progress</td></tr></tbody></table></>}
        {tool==="slides" && <><small>Team presentation</small><strong>Project update</strong><div className="paper-slides" aria-hidden="true"><i/><i/><i/></div></>}
      </div>
    </div>
    <GlassTabs options={options} value={tool} onValueChange={select} aria-label="GovSuite editor preview" className="liquid-segments workspace-tabs" highlightClassName="liquid-selection" size="lg"/>
  </div>;
}
