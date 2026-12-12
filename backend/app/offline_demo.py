"""Deterministic adapters for the isolated browser and worker demo."""

from collections.abc import Sequence
from datetime import date

from pydantic import HttpUrl

from app.domain.extraction import (
    EvidenceClaim,
    EvidenceQuote,
    EvidenceSection,
    ExtractionRun,
    ExtractionUsage,
    PaperExtraction,
)
from app.domain.landscape import (
    ClusteredLandscape,
    ClusterNarrative,
    LandscapePaper,
    LandscapeSynthesis,
    LandscapeSynthesisRun,
    OpenResearchQuestion,
    SynthesisUsage,
)
from app.domain.paper import Author, Paper, PaperProvider, PaperSource
from app.domain.search import SearchRequest


def _paper(
    provider: PaperProvider, identifier: str, title: str, abstract: str, doi: str | None = None
) -> Paper:
    return Paper(
        sources=(PaperSource(provider=provider, identifier=identifier),),
        title=title,
        abstract=abstract,
        authors=(Author(name="A. Researcher"),),
        doi=doi,
        published_on=date(2025, 5, 1),
        landing_page_url=HttpUrl(f"https://example.org/papers/{identifier}"),
    )


class OfflineArxivProvider:
    provider = PaperProvider.ARXIV

    async def search(self, request: SearchRequest) -> list[Paper]:
        return [
            _paper(
                self.provider,
                "demo-deception",
                "Detecting deception in multi-agent dialogue",
                "We evaluate deception labels against agents' private beliefs and public claims.",
                "10.1000/demo-deception",
            ),
            _paper(
                self.provider,
                "demo-beliefs",
                "Belief probes for cooperative agents",
                "We measure whether belief probes predict mistaken statements in agent teams.",
            ),
        ]


class OfflineOpenAlexProvider:
    provider = PaperProvider.OPENALEX

    async def search(self, request: SearchRequest) -> list[Paper]:
        if "[provider-error]" in request.topic:
            raise RuntimeError("offline OpenAlex fixture returned an error")
        return [
            _paper(
                self.provider,
                "demo-duplicate",
                "Detecting deception in multi-agent dialogue",
                "We evaluate deception labels against agents' private beliefs and public claims.",
                "10.1000/demo-deception",
            ),
            _paper(
                self.provider,
                "demo-evaluation",
                "Evaluating social deduction agents",
                "We compare agent decisions, evidence, and human judgments "
                "in social deduction games.",
            ),
        ]


class OfflineExtractor:
    async def extract(self, paper: Paper) -> ExtractionRun:
        evidence = EvidenceQuote(quote=paper.abstract, section=EvidenceSection.ABSTRACT)
        claim = EvidenceClaim(
            summary="The paper studies multi-agent evaluation.", evidence=(evidence,)
        )
        return ExtractionRun(
            extraction=PaperExtraction(
                problem=claim,
                method=claim,
                results=(claim,),
                contributions=(claim,),
                limitations=(),
                keywords=("agents", "evaluation", "deception"),
            ),
            model="offline-fixture",
            prompt_version="offline-v1",
            provider_response_id=f"offline-{paper.sources[0].identifier}",
            usage=ExtractionUsage(input_tokens=10, output_tokens=20, total_tokens=30),
            elapsed_ms=1,
        )


class OfflineSynthesizer:
    async def synthesize(
        self,
        papers: Sequence[LandscapePaper],
        clustered: ClusteredLandscape,
    ) -> LandscapeSynthesisRun:
        narratives = tuple(
            ClusterNarrative(
                cluster_id=cluster.cluster_id,
                name=cluster.label,
                summary="These papers compare agent behavior and evidence.",
                evidence_paper_ids=cluster.paper_ids,
            )
            for cluster in clustered.clusters
        )
        return LandscapeSynthesisRun(
            synthesis=LandscapeSynthesis(
                overview="The papers examine evidence and evaluation in multi-agent systems.",
                clusters=narratives,
                relationships=(),
                tensions=(),
                open_questions=(
                    OpenResearchQuestion(
                        question="How can private beliefs improve deception evaluation?",
                        rationale="The fixture papers compare beliefs with public claims.",
                        evidence_paper_ids=tuple(paper.paper_id for paper in papers),
                    ),
                ),
            ),
            model="offline-fixture",
            prompt_version="offline-v1",
            provider_response_id="offline-landscape",
            usage=SynthesisUsage(input_tokens=10, output_tokens=20, total_tokens=30),
            elapsed_ms=1,
        )
