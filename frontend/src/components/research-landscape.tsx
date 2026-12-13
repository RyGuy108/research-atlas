"use client";

import { useMemo, useState, type CSSProperties } from "react";

import type { ExtractionBatch, ResearchLandscape as Landscape } from "@/lib/api";

const tintCount = 5;

interface ResearchLandscapeProps {
  landscape: Landscape;
  extractions: ExtractionBatch;
}

type Point = [number, number];

// Positions arrive in [-1, 1]; the map keeps an 8% margin inside its frame.
const toPercent = (coordinate: number) => 8 + ((coordinate + 1) / 2) * 84;

function cross(o: Point, a: Point, b: Point): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

// Monotone-chain convex hull, so each theme is drawn as one region around its papers.
function convexHull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length <= 2) return sorted;
  const lower: Point[] = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) {
      lower.pop();
    }
    lower.push(point);
  }
  const upper: Point[] = [];
  for (const point of [...sorted].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) {
      upper.pop();
    }
    upper.push(point);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function regionPath(hull: Point[]): string {
  if (hull.length === 0) return "";
  const [first, ...rest] = hull;
  // A lone paper still gets a small round region: a near-zero segment with round caps.
  if (rest.length === 0) return `M${first[0]} ${first[1]}l0.01 0`;
  return `M${first[0]} ${first[1]}${rest.map(([x, y]) => `L${x} ${y}`).join("")}Z`;
}

const graticule = [10, 20, 30, 40, 50, 60, 70, 80, 90];

export function ResearchLandscape({ landscape, extractions }: ResearchLandscapeProps) {
  const { clustered, synthesis_run: synthesisRun } = landscape;
  const synthesis = synthesisRun.synthesis;
  const [selectedPaperId, setSelectedPaperId] = useState(clustered.positions[0]?.paper_id ?? "");

  const papers = useMemo(
    () => new Map(extractions.completed.map((item) => [item.paper_id, item])),
    [extractions.completed],
  );
  const positions = useMemo(
    () => new Map(clustered.positions.map((position) => [position.paper_id, position])),
    [clustered.positions],
  );
  const themeNames = useMemo(
    () => new Map(synthesis.clusters.map((cluster) => [cluster.cluster_id, cluster.name])),
    [synthesis.clusters],
  );
  const regions = useMemo(
    () =>
      clustered.clusters.map((cluster) => {
        const points = clustered.positions
          .filter((position) => position.cluster_id === cluster.cluster_id)
          .map((position): Point => [toPercent(position.x), toPercent(position.y)]);
        const hull = convexHull(points);
        const xs = points.map(([x]) => x);
        const ys = points.map(([, y]) => y);
        const left = Math.min(...xs);
        const right = Math.max(...xs);
        const top = Math.min(...ys);
        const bottom = Math.max(...ys);
        const centreX = (left + right) / 2;
        const centreY = (top + bottom) / 2;
        // Label a region above its papers, else below them, else beside them on the
        // side with more open map, so the label never sits on the region itself.
        let placement: "above" | "below" | "left" | "right";
        if (top >= 16) placement = "above";
        else if (bottom <= 84) placement = "below";
        else placement = 100 - right >= left ? "right" : "left";
        const beside = placement === "left" || placement === "right";
        const labelCentre = Math.min(80, Math.max(20, centreX));
        return {
          id: cluster.cluster_id,
          path: regionPath(hull),
          placement,
          labelX: beside ? (placement === "right" ? right : left) : labelCentre,
          labelY: beside ? centreY : placement === "above" ? top : bottom,
          // Width the label may take, as a share of the map, before it wraps.
          room: beside
            ? placement === "right"
              ? 100 - right
              : left
            : Math.min(48, 2 * Math.min(labelCentre, 100 - labelCentre)),
        };
      }),
    [clustered.clusters, clustered.positions],
  );

  const selectedPaper = papers.get(selectedPaperId);
  const selectedPosition = positions.get(selectedPaperId);
  const selectedTheme =
    selectedPosition !== undefined ? themeNames.get(selectedPosition.cluster_id) : undefined;
  const tint = (clusterId: number) => `region--${clusterId % tintCount}`;
  const paperLabel = (paperId: string) => {
    const paper = papers.get(paperId);
    return paper ? `Paper ${paper.rank}` : `Paper ${paperId.slice(0, 4)}`;
  };

  return (
    <section className="landscapeSection" aria-labelledby="landscape-heading">
      <div className="landscapeIntro">
        <h2 id="landscape-heading">A field, organized by evidence.</h2>
        <p>{synthesis.overview}</p>
      </div>

      <div className="mapLayout">
        <figure className="mapPlate">
          <figcaption className="mapHeader">
            <span>Reading map</span>
            <span>
              {clustered.clusters.length} themes · {clustered.similarity_edges.length} links
            </span>
          </figcaption>
          <div className="mapCanvas">
            <svg
              aria-hidden="true"
              className="mapDrawing"
              preserveAspectRatio="none"
              viewBox="0 0 100 100"
            >
              <g className="graticule">
                {graticule.map((at) => (
                  <path d={`M${at} 0v2M${at} 98v2M0 ${at}h1.2M98.8 ${at}h1.2`} key={at} />
                ))}
              </g>
              {regions.map((region) => (
                <g className={`region ${tint(region.id)}`} key={region.id}>
                  <path className="regionEdge" d={region.path} />
                  <path className="regionFill" d={region.path} />
                </g>
              ))}
              {clustered.similarity_edges.map((edge) => {
                const source = positions.get(edge.source_paper_id);
                const target = positions.get(edge.target_paper_id);
                if (!source || !target) return null;
                return (
                  <line
                    className="mapRoute"
                    key={`${edge.source_paper_id}-${edge.target_paper_id}`}
                    opacity={0.35 + edge.similarity * 0.6}
                    x1={toPercent(source.x)}
                    x2={toPercent(target.x)}
                    y1={toPercent(source.y)}
                    y2={toPercent(target.y)}
                  />
                );
              })}
            </svg>

            {regions.map((region) => (
              <span
                aria-hidden="true"
                className={`regionLabel regionLabel--${region.placement} ${tint(region.id)}`}
                key={region.id}
                style={{
                  left: `${region.labelX}%`,
                  top: `${region.labelY}%`,
                  maxWidth: `calc(${region.room}% - ${region.placement === "left" || region.placement === "right" ? 44 : 8}px)`,
                }}
              >
                {themeNames.get(region.id) ?? `Theme ${region.id + 1}`}
              </span>
            ))}

            {clustered.positions.map((position) => {
              const paper = papers.get(position.paper_id);
              return (
                <button
                  aria-label={`${paperLabel(position.paper_id)}: ${paper?.title ?? "research paper"}`}
                  aria-pressed={selectedPaperId === position.paper_id}
                  className="mapNode"
                  key={position.paper_id}
                  onClick={() => setSelectedPaperId(position.paper_id)}
                  style={
                    {
                      left: `${toPercent(position.x)}%`,
                      top: `${toPercent(position.y)}%`,
                    } as CSSProperties
                  }
                  title={paper?.title}
                  type="button"
                >
                  <span className="mapDot" aria-hidden="true" />
                  <span className="mapNumber" aria-hidden="true">{paper?.rank ?? "·"}</span>
                </button>
              );
            })}
          </div>

          <ul className="mapLegend" aria-label="Legend">
            {synthesis.clusters.map((cluster) => (
              <li key={cluster.cluster_id}>
                <i className={`swatch ${tint(cluster.cluster_id)}`} />
                {cluster.name}
              </li>
            ))}
            <li>
              <i className="legendDot" />
              Paper, by rank
            </li>
            <li>
              <i className="legendRoute" />
              Similar work
            </li>
          </ul>
        </figure>

        <aside className="paperInspector" aria-live="polite" aria-label="Selected paper">
          {selectedPaper && selectedPosition ? (
            <>
              <p className="inspectorMeta">
                <span className="rank">{String(selectedPaper.rank).padStart(2, "0")}</span>
                <span>{selectedTheme}</span>
              </p>
              <h3>{selectedPaper.title}</h3>
              <dl className="diagnostics">
                <div>
                  <dt>Theme fit</dt>
                  <dd>{Math.round(selectedPosition.membership_score * 100)}%</dd>
                </div>
                <div><dt>Model</dt><dd>{selectedPaper.run.model}</dd></div>
              </dl>
              <div className="inspectorClaim">
                <h4 className="formLabel">Problem</h4>
                <p>{selectedPaper.run.extraction.problem.summary}</p>
              </div>
              <div className="inspectorClaim">
                <h4 className="formLabel">Method</h4>
                <p>{selectedPaper.run.extraction.method.summary}</p>
              </div>
            </>
          ) : (
            <p>Select a paper on the map to read its notes.</p>
          )}
        </aside>
      </div>

      <section className="landscapeBlock" aria-labelledby="themes-heading">
        <h3 id="themes-heading">Themes</h3>
        <ol className="themeList">
          {synthesis.clusters.map((cluster) => (
            <li key={cluster.cluster_id}>
              <i className={`swatch ${tint(cluster.cluster_id)}`} aria-hidden="true" />
              <div>
                <h4>{cluster.name}</h4>
                <p>{cluster.summary}</p>
              </div>
              <span className="themeCount">
                {cluster.evidence_paper_ids.length} paper
                {cluster.evidence_paper_ids.length === 1 ? "" : "s"}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="synthesisGrid">
        <section className="landscapeBlock" aria-labelledby="relationships-heading">
          <h3 id="relationships-heading">How the work relates</h3>
          {synthesis.relationships.length > 0 ? (
            <ul className="insightList">
              {synthesis.relationships.map((relationship) => (
                <li
                  key={`${relationship.source_paper_id}-${relationship.target_paper_id}-${relationship.kind}`}
                >
                  <span className="formLabel">{relationship.kind.replace("_", " ")}</span>
                  <p>{relationship.summary}</p>
                  <small>
                    {paperLabel(relationship.source_paper_id)} to{" "}
                    {paperLabel(relationship.target_paper_id)}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="emptyInsight">No strong links between papers were found.</p>
          )}
        </section>

        <section className="landscapeBlock" aria-labelledby="questions-heading">
          <h3 id="questions-heading">What remains open</h3>
          <ol className="insightList questionList">
            {synthesis.open_questions.map((question, index) => (
              <li key={question.question}>
                <span className="questionNumber">Q{index + 1}</span>
                <div>
                  <h4>{question.question}</h4>
                  <p>{question.rationale}</p>
                  <small>{question.evidence_paper_ids.map(paperLabel).join(" · ")}</small>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {synthesis.tensions.length > 0 && (
        <section className="landscapeBlock" aria-labelledby="tensions-heading">
          <h3 id="tensions-heading">Where the evidence disagrees</h3>
          <ul className="insightList">
            {synthesis.tensions.map((tension) => (
              <li key={tension.summary}>
                <p>{tension.summary}</p>
                <small>{tension.evidence_paper_ids.map(paperLabel).join(" · ")}</small>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="modelFootnote">
        Synthesized with {synthesisRun.model} · {synthesisRun.usage.total_tokens.toLocaleString()}{" "}
        tokens · {Math.round(synthesisRun.elapsed_ms)} ms
      </p>
    </section>
  );
}
