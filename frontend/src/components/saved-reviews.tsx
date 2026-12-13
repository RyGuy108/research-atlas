import Link from "next/link";

import type { SearchSummary } from "@/lib/api";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function progressLabel(review: SearchSummary): string {
  if (review.has_landscape) return "Mapped";
  if (review.extraction_count > 0) return `${review.extraction_count} notes`;
  return "Papers only";
}

interface SavedReviewsProps {
  reviews: SearchSummary[] | null;
  total: number;
  error: string | null;
}

export function SavedReviews({ reviews, total, error }: SavedReviewsProps) {
  return (
    <section className="savedReviews" aria-labelledby="saved-heading">
      <div className="savedHeading">
        <h2 id="saved-heading">Saved reviews</h2>
        {reviews && reviews.length > 0 && (
          <span>
            {total > reviews.length ? `${reviews.length} of ${total}` : total}
          </span>
        )}
      </div>

      {error && (
        <div className="notice notice--error" role="alert">
          Saved reviews could not be loaded. {error}
        </div>
      )}

      {!error && reviews === null && <p className="emptyState">Loading saved reviews…</p>}

      {reviews && reviews.length === 0 && (
        <p className="emptyState">
          No reviews yet. Search for a topic above and your review is saved here automatically.
        </p>
      )}

      {reviews && reviews.length > 0 && (
        <ul className="reviewList">
          {reviews.map((review) => (
            <li key={review.search_id}>
              <Link href={`/reviews/${review.search_id}`}>
                <strong>{review.topic}</strong>
                <span className="reviewMeta">
                  <span>{dateFormat.format(new Date(review.created_at))}</span>
                  <span>{review.paper_count} papers</span>
                  <span>{review.ranking_strategy.replace("_", " ")}</span>
                </span>
                <span
                  className={`reviewStatus${review.has_landscape ? " reviewStatus--mapped" : ""}`}
                >
                  {progressLabel(review)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
