"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { EvaluationPanel } from "@/components/evaluation-panel";
import { ExtractionNotes } from "@/components/extraction-notes";
import { ExtractionPanel } from "@/components/extraction-panel";
import { PaperResults } from "@/components/paper-results";
import { PipelineProgress, type PipelineStage } from "@/components/pipeline-progress";
import { ResearchLandscape } from "@/components/research-landscape";
import { ReviewTabs, type ReviewTab } from "@/components/review-tabs";
import {
  ApiError,
  buildLandscape,
  extractPapers,
  getExtractions,
  getLandscape,
  getPipelineJob,
  getSearch,
  subscribePipelineJob,
  type ExtractionBatch,
  type PipelineJobSnapshot,
  type ResearchLandscape as ResearchLandscapeData,
  type SearchOutcome,
} from "@/lib/api";

type RunningStage = "extract" | "landscape" | null;
type TabId = "papers" | "notes" | "map" | "evaluate";

const tabIds: TabId[] = ["papers", "notes", "map", "evaluate"];

const automaticStageOrder = {
  discover: 0,
  rerank: 1,
  extract: 2,
  map: 3,
  complete: 4,
};

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something unexpected happened. Please try again.";
}

async function savedOrNull<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

function tabFromHash(): TabId {
  const hash = window.location.hash.slice(1);
  return tabIds.includes(hash as TabId) ? (hash as TabId) : "papers";
}

function subscribeToHash(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

interface ReviewWorkspaceProps {
  searchId?: string;
  jobId?: string;
}

export function ReviewWorkspace({ searchId, jobId }: ReviewWorkspaceProps) {
  const [search, setSearch] = useState<SearchOutcome | null>(null);
  const [extractions, setExtractions] = useState<ExtractionBatch | null>(null);
  const [landscape, setLandscape] = useState<ResearchLandscapeData | null>(null);
  const [job, setJob] = useState<PipelineJobSnapshot | null>(null);
  const [extractionLimit, setExtractionLimit] = useState(5);
  const [running, setRunning] = useState<RunningStage>(null);
  const [failedStage, setFailedStage] = useState<RunningStage>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const tab = useSyncExternalStore(subscribeToHash, tabFromHash, () => "papers" as TabId);
  const closeJobStream = useRef<(() => void) | null>(null);

  useEffect(() => {
    let active = true;

    function applyJobSnapshot(snapshot: PipelineJobSnapshot) {
      if (!active) return;
      setJob(snapshot);
      setLoading(false);
      if (snapshot.artifacts.search) setSearch(snapshot.artifacts.search);
      if (snapshot.artifacts.extractions) setExtractions(snapshot.artifacts.extractions);
      if (snapshot.artifacts.landscape) setLandscape(snapshot.artifacts.landscape);
      if (snapshot.status === "failed") {
        setError(snapshot.error ?? "The pipeline stopped before it completed.");
      }
      if (snapshot.status === "succeeded" && snapshot.artifacts.search) {
        window.history.replaceState(
          null,
          "",
          `/reviews/${snapshot.artifacts.search.search_id}${window.location.hash}`,
        );
      }
    }

    if (jobId) {
      void getPipelineJob(jobId)
        .then((snapshot) => {
          applyJobSnapshot(snapshot);
          if (active && (snapshot.status === "queued" || snapshot.status === "running")) {
            closeJobStream.current = subscribePipelineJob(jobId, applyJobSnapshot);
          }
        })
        .catch((loadError: unknown) => {
          if (!active) return;
          setError(errorMessage(loadError));
          setLoading(false);
        });
    } else if (searchId) {
      void getSearch(searchId)
        .then(async (saved) => {
          if (!active) return;
          setSearch(saved);
          const [savedExtractions, savedLandscape] = await Promise.all([
            savedOrNull(getExtractions(searchId)),
            savedOrNull(getLandscape(searchId)),
          ]);
          if (!active) return;
          setExtractions(savedExtractions);
          setLandscape(savedLandscape);
        })
        .catch((loadError: unknown) => {
          if (active) setError(errorMessage(loadError));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
      closeJobStream.current?.();
      closeJobStream.current = null;
    };
  }, [jobId, searchId]);

  const jobIsRunning = job?.status === "queued" || job?.status === "running";
  const isBusy = running !== null || jobIsRunning;

  const stages = useMemo<PipelineStage[]>(() => {
    if (job && (jobIsRunning || job.status === "failed")) {
      const current = automaticStageOrder[job.stage];
      const defaults = [
        "arXiv + OpenAlex",
        "Semantic relevance",
        "Evidence-linked notes",
        "Themes + tensions",
      ];

      return ["Discover", "Rerank", "Extract", "Map"].map((name, index) => {
        let state: PipelineStage["state"] = "waiting";
        if (job.status === "failed" && index === current) state = "error";
        else if (index < current) state = "complete";
        else if (jobIsRunning && index === current) state = "active";

        return {
          name,
          detail: index === current && jobIsRunning ? job.message : defaults[index],
          state,
        };
      });
    }

    const stage = (
      name: string,
      detail: string,
      key: RunningStage,
      complete: boolean,
    ): PipelineStage => ({
      name,
      detail,
      state:
        key !== null && failedStage === key
          ? "error"
          : key !== null && running === key
            ? "active"
            : complete
              ? "complete"
              : "waiting",
    });

    return [
      stage("Discover", "arXiv + OpenAlex", null, Boolean(search)),
      stage(
        "Rerank",
        search?.ranking_strategy === "keyword" ? "TF-IDF" : "Cross-encoder",
        null,
        Boolean(search),
      ),
      stage("Extract", "Evidence-linked notes", "extract", Boolean(extractions)),
      stage("Map", "Themes + tensions", "landscape", Boolean(landscape)),
    ];
  }, [extractions, failedStage, job, jobIsRunning, landscape, running, search]);

  function selectTab(id: string) {
    const next = id as TabId;
    // The selected tab lives in the URL hash so a link or refresh reopens it.
    window.history.replaceState(
      null,
      "",
      next === "papers" ? window.location.pathname : `#${next}`,
    );
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  async function handleExtraction() {
    if (!search) return;
    setRunning("extract");
    setFailedStage(null);
    setError(null);
    setExtractions(null);
    setLandscape(null);

    try {
      setExtractions(
        await extractPapers(search.search_id, Math.min(extractionLimit, search.results.length)),
      );
    } catch (requestError) {
      setFailedStage("extract");
      setError(errorMessage(requestError));
    } finally {
      setRunning(null);
    }
  }

  async function handleLandscape() {
    if (!search) return;
    setRunning("landscape");
    setFailedStage(null);
    setError(null);
    setLandscape(null);

    try {
      setLandscape(await buildLandscape(search.search_id));
    } catch (requestError) {
      setFailedStage("landscape");
      setError(errorMessage(requestError));
    } finally {
      setRunning(null);
    }
  }

  const extractionCount = extractions?.completed.length ?? 0;
  const tabs: ReviewTab[] = [
    { id: "papers", label: "Papers", count: search?.results.length },
    { id: "notes", label: "Notes", count: extractions ? extractionCount : undefined },
    { id: "map", label: "Map" },
    { id: "evaluate", label: "Evaluate" },
  ];

  const extractionPanel = search && (
    <ExtractionPanel
      buttonLabel={
        running === "extract"
          ? "Reading papers…"
          : extractions
            ? "Run extraction again"
            : "Extract evidence"
      }
      extractionLimit={extractionLimit}
      isBusy={isBusy}
      onExtract={handleExtraction}
      onLimitChange={setExtractionLimit}
      resultCount={search.results.length}
    />
  );

  function emptyState(message: string, action?: { label: string; tab: TabId }) {
    return (
      <div className="emptyPanel">
        <p>{message}</p>
        {action && (
          <button className="textButton" onClick={() => selectTab(action.tab)} type="button">
            {action.label}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="review">
      <header className="reviewHeader">
        <Link className="backLink" href="/">
          <span aria-hidden="true">←</span> All reviews
        </Link>
        <p className="eyebrow">Research review</p>
        <h1>{search?.topic ?? (loading ? "Loading review…" : jobId ? "Building atlas…" : "Review")}</h1>
        {search && (
          <p className="reviewSaved" role="status">
            Saved. This page&apos;s address reopens these papers and any notes or map.
          </p>
        )}

        {jobIsRunning && job && (
          <div className="jobProgress" aria-live="polite">
            <div>
              <span>{job.message}</span>
              <strong>{job.percent}%</strong>
            </div>
            <div className="progressTrack" aria-hidden="true">
              <i style={{ width: `${job.percent}%` }} />
            </div>
          </div>
        )}

        <PipelineProgress stages={stages} />
      </header>

      {error && (
        <div className="notice notice--error reviewNotice" role="alert">
          <strong>Pipeline stopped.</strong> {error}
        </div>
      )}

      {search && (
        <ReviewTabs onSelect={selectTab} selected={tab} tabs={tabs}>
          {tab === "papers" && <PaperResults outcome={search} />}

          {tab === "notes" && (
            <>
              {extractions && <ExtractionNotes batch={extractions} />}
              {extractionPanel}
            </>
          )}

          {tab === "map" && (
            <>
              {!extractions &&
                emptyState(
                  "The map is built from evidence notes. Extract notes from at least two papers first.",
                  { label: "Go to Notes", tab: "notes" },
                )}
              {extractions && (
                <section className="actionPanel" aria-labelledby="map-heading">
                  <div>
                    <p className="eyebrow">Stage four</p>
                    <h2 id="map-heading">Synthesize the research landscape</h2>
                    <p>
                      Cluster the extracted papers, connect similar work, and surface themes,
                      disagreements, and open questions.
                    </p>
                  </div>
                  <div className="actionControls">
                    <button
                      className="secondaryButton"
                      disabled={isBusy || extractionCount < 2}
                      onClick={handleLandscape}
                      type="button"
                    >
                      {running === "landscape"
                        ? "Building landscape…"
                        : landscape
                          ? "Rebuild landscape"
                          : "Build landscape"}
                    </button>
                    <small>
                      {extractionCount < 2
                        ? "At least two successful extractions are required."
                        : `${extractionCount} evidence-backed papers ready.`}
                    </small>
                  </div>
                </section>
              )}
              {landscape && extractions && (
                <ResearchLandscape landscape={landscape} extractions={extractions} />
              )}
            </>
          )}

          {tab === "evaluate" &&
            (extractions && extractionCount > 0 ? (
              <EvaluationPanel batch={extractions} />
            ) : (
              emptyState("Grade papers here once they have evidence notes.", {
                label: "Go to Notes",
                tab: "notes",
              })
            ))}
        </ReviewTabs>
      )}
    </div>
  );
}
