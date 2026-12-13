# Product

## Users

Researchers and students who need to get their bearings in a machine-learning
research area: what the main papers are, what each one claims, and how the
work groups into themes and open questions. They come back to a review over
several sessions, so saved reviews must be easy to find and reopen.

## Purpose

Research Atlas searches arXiv and OpenAlex, reranks the candidates, extracts
notes from the strongest papers with every claim tied to a quote, and maps the
field's themes, relationships, tensions and open questions. Graded relevance
judgments measure the ranking with Recall@K, MRR and nDCG.

## Principles

1. Evidence first: every note and theme points back to the papers and quotes it
   came from.
2. The literature is visibly separate from the tool's own words (see the
   Literature Rule in DESIGN.md).
3. Calm and dense: it is read for a long time, so it uses rules and spacing,
   tabular figures and one primary action per view.
4. Methods stay inspectable: the ranker, counts, model and token use are shown
   where they apply.

## Accessibility

WCAG AA contrast, keyboard-operable tabs, folds and map, visible focus,
semantic heading order and `prefers-reduced-motion` support.
