type StageState = "waiting" | "active" | "complete" | "error";

export interface PipelineStage {
  name: string;
  detail: string;
  state: StageState;
}

const stateLabels: Record<StageState, string> = {
  waiting: "not started",
  active: "in progress",
  complete: "done",
  error: "stopped",
};

// The four stages read as stations on one route: the line is drawn solid up to
// the last finished stage and dashed beyond it.
export function PipelineProgress({ stages }: { stages: PipelineStage[] }) {
  return (
    <ol className="route" aria-label="Research pipeline progress">
      {stages.map((stage) => (
        <li className={`station station--${stage.state}`} key={stage.name}>
          <svg aria-hidden="true" className="stationMark" viewBox="0 0 16 16">
            <circle cx="8" cy="8" r="5.5" />
            {stage.state === "error" && <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" />}
          </svg>
          <span className="stationText">
            <strong>{stage.name}</strong>
            <small>{stage.detail}</small>
          </span>
          <span className="visuallyHidden">, {stateLabels[stage.state]}</span>
        </li>
      ))}
    </ol>
  );
}
