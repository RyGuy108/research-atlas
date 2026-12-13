import Link from "next/link";

import { StatusMark, type SurveyStatus } from "@/components/marks";
import type { SearchSummary } from "@/lib/api";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function surveyStatus(review: SearchSummary): SurveyStatus {
  if (review.has_landscape) return "mapped";
  if (review.extraction_count > 0) return "notes";
  return "papers";
}

function statusLabel(review: SearchSummary): string {
  if (review.has_landscape) return "Mapped";
  if (review.extraction_count > 0) return `${review.extraction_count} notes`;
  return "Papers only";
}

const rankerNames: Record<string, string> = {
  keyword: "TF-IDF",
  cross_encoder: "Semantic",
  embedding: "Embedding",
  citation_expansion: "Citations",
};

interface SavedReviewsProps {
  reviews: SearchSummary[] | null;
  total: number;
  error: string | null;
}

export function SavedReviews({ reviews, total, error }: SavedReviewsProps) {
  return (
    <section className="savedReviews" aria-labelledby="saved-heading">
      <div className="indexHeading">
        <h2 id="saved-heading">Saved reviews</h2>
        {reviews && reviews.length > 0 && (
          <span className="indexCount">
            {total > reviews.length ? `${reviews.length} of ${total}` : total}
          </span>
        )}
        <ul className="legend" aria-label="Legend">
          <li><StatusMark status="papers" /> Papers only</li>
          <li><StatusMark status="notes" /> Notes taken</li>
          <li><StatusMark status="mapped" /> Mapped</li>
        </ul>
      </div>

      {error && (
        <div className="notice notice--error" role="alert">
          <strong>Saved reviews could not be loaded.</strong> {error}
        </div>
      )}

      {!error && reviews === null && <p className="emptyState">Loading saved reviews…</p>}

      {reviews && reviews.length === 0 && (
        <p className="emptyState">
          No reviews yet. Search for a topic above and the review is saved here automatically.
        </p>
      )}

      {reviews && reviews.length > 0 && (
        <>
          <div className="reviewColumns" aria-hidden="true">
            <span>No.</span>
            <span>Topic</span>
            <span>Saved</span>
            <span>Papers</span>
            <span>Ranker</span>
            <span>Status</span>
          </div>
          <ol className="reviewList">
            {reviews.map((review, index) => (
              <li key={review.search_id}>
                <Link href={`/reviews/${review.search_id}`}>
                  <span className="reviewNumber">{String(total - index).padStart(2, "0")}</span>
                  <strong>{review.topic}</strong>
                  <span className="reviewDate">{dateFormat.format(new Date(review.created_at))}</span>
                  <span className="reviewPapers">{review.paper_count} papers</span>
                  <span className="reviewRanker">
                    {rankerNames[review.ranking_strategy] ?? review.ranking_strategy}
                  </span>
                  <span className={`reviewStatus reviewStatus--${surveyStatus(review)}`}>
                    <StatusMark status={surveyStatus(review)} />
                    {statusLabel(review)}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
