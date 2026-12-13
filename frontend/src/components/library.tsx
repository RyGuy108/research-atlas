"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { SavedReviews } from "@/components/saved-reviews";
import { SearchForm } from "@/components/search-form";
import { listSearches, type SearchSummary } from "@/lib/api";

export function Library() {
  const router = useRouter();
  const [reviews, setReviews] = useState<SearchSummary[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Older bookmarks used query strings on the home page.
    const params = new URLSearchParams(window.location.search);
    const legacySearch = params.get("search");
    const legacyJob = params.get("job");
    if (legacySearch) {
      router.replace(`/reviews/${legacySearch}`);
      return;
    }
    if (legacyJob) {
      router.replace(`/jobs/${legacyJob}`);
      return;
    }

    let active = true;
    listSearches()
      .then((list) => {
        if (!active) return;
        setReviews(list.items);
        setTotal(list.total);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "");
      });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="library">
      <section className="libraryIntro" aria-labelledby="library-heading">
        <h1 id="library-heading">Map a research field from its papers.</h1>
        <p className="lede">
          Search arXiv and OpenAlex, rerank what comes back, then turn the strongest papers into
          notes quoted from their abstracts and a map of the field&apos;s themes and open questions.
        </p>
        <SearchForm />
      </section>
      <SavedReviews reviews={reviews} total={total} error={error} />
    </div>
  );
}
