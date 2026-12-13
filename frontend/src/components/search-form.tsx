"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { createSearch, startPipelineJob, type RankingStrategy } from "@/lib/api";

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something unexpected happened. Please try again.";
}

export function SearchForm() {
  const router = useRouter();
  const [topic, setTopic] = useState("adaptive retrieval for small language models");
  const [strategy, setStrategy] = useState<RankingStrategy>("cross_encoder");
  const [yearFrom, setYearFrom] = useState(2020);
  const [maxCandidates, setMaxCandidates] = useState(50);
  const [extractionLimit, setExtractionLimit] = useState(5);
  const [automatic, setAutomatic] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const search = {
      topic,
      strategies: [strategy],
      filters: { year_from: yearFrom, max_candidates: maxCandidates },
    };

    try {
      if (automatic) {
        const job = await startPipelineJob({ search, extraction_limit: extractionLimit });
        router.push(`/jobs/${job.job_id}`);
      } else {
        const outcome = await createSearch(search);
        router.push(`/reviews/${outcome.search_id}`);
      }
    } catch (requestError) {
      setError(errorMessage(requestError));
      setSubmitting(false);
    }
  }

  return (
    <>
      <form className="requestForm" onSubmit={handleSubmit}>
        <label className="topicLine">
          <span className="formLabel">Research topic</span>
          <input
            minLength={3}
            maxLength={240}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="What do you want to understand?"
            required
            type="search"
            value={topic}
          />
        </label>
        <div className="formRow">
          <label className="formField">
            <select
              value={strategy}
              onChange={(event) => setStrategy(event.target.value as RankingStrategy)}
            >
              <option value="cross_encoder">Semantic reranker</option>
              <option value="keyword">TF-IDF baseline</option>
            </select>
            <span className="formLabel">Ranking</span>
          </label>
          <label className="formField formField--short">
            <input
              min={1950}
              max={new Date().getFullYear()}
              onChange={(event) => setYearFrom(Number(event.target.value))}
              type="number"
              value={yearFrom}
            />
            <span className="formLabel">Since</span>
          </label>
          <label className="formField">
            <select
              value={maxCandidates}
              onChange={(event) => setMaxCandidates(Number(event.target.value))}
            >
              <option value={25}>25 papers</option>
              <option value={50}>50 papers</option>
              <option value={100}>100 papers</option>
            </select>
            <span className="formLabel">Candidate pool</span>
          </label>
          <div className="formField automaticOption">
            <span className="automaticControls">
              <label className="checkLine">
                <input
                  checked={automatic}
                  disabled={submitting}
                  onChange={(event) => setAutomatic(event.target.checked)}
                  type="checkbox"
                />
                Run all stages
              </label>
              <select
                aria-label="Papers to extract automatically"
                disabled={!automatic || submitting}
                onChange={(event) => setExtractionLimit(Number(event.target.value))}
                value={extractionLimit}
              >
                {[2, 3, 5, 8].map((limit) => (
                  <option key={limit} value={limit}>
                    Top {limit}
                  </option>
                ))}
              </select>
            </span>
            <span className="formLabel" aria-hidden="true">Notes and map</span>
          </div>
          <button className="inkButton" disabled={submitting} type="submit">
            {submitting
              ? automatic
                ? "Starting pipeline…"
                : "Finding papers…"
              : automatic
                ? "Build atlas"
                : "Find papers"}
          </button>
        </div>
      </form>
      {error && (
        <div className="notice notice--error formNotice" role="alert">
          <strong>Search failed.</strong> {error}
        </div>
      )}
    </>
  );
}
