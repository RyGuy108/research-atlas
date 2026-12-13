from collections.abc import Sequence
from uuid import UUID

from sqlalchemy import and_, delete, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import (
    PaperExtractionModel,
    PaperModel,
    PaperSourceModel,
    RankingEvaluationModel,
    ResearchLandscapeModel,
    SearchModel,
    SearchResultModel,
)
from app.domain.evaluation import RankingEvaluationRun
from app.domain.extraction import (
    CompletedExtraction,
    ExtractionBatch,
    ExtractionRun,
    ExtractionTarget,
    ExtractionUsage,
    PaperExtraction,
)
from app.domain.landscape import (
    ClusteredLandscape,
    LandscapePaper,
    LandscapeSynthesis,
    LandscapeSynthesisRun,
    ResearchLandscape,
    SynthesisUsage,
)
from app.domain.paper import Author, Paper, PaperProvider, PaperSource
from app.domain.search import SearchRequest
from app.domain.search_result import SearchList, SearchOutcome, SearchSummary
from app.services.paper_normalizer import canonical_paper_key, normalize_paper


class ResearchRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create_search(self, request: SearchRequest) -> UUID:
        search = SearchModel(
            topic=request.topic,
            filters=request.filters.model_dump(mode="json"),
            strategies=[strategy.value for strategy in request.strategies],
        )
        self._session.add(search)
        await self._session.flush()
        return search.id

    async def save_search_outcome(self, outcome: SearchOutcome) -> None:
        search = await self._session.get(SearchModel, outcome.search_id)
        if search is None:
            raise ValueError("Search does not exist")
        search.outcome = outcome.model_dump(mode="json")
        await self._session.flush()

    async def get_search_outcome(self, search_id: UUID) -> SearchOutcome | None:
        search = await self._session.get(SearchModel, search_id)
        if search is None or search.outcome is None:
            return None
        return SearchOutcome.model_validate(search.outcome)

    async def list_searches(self, *, limit: int, offset: int = 0) -> SearchList:
        """Return saved searches that finished discovery, newest first."""
        saved = SearchModel.outcome.is_not(None)
        total = await self._session.scalar(
            select(func.count()).select_from(SearchModel).where(saved)
        )
        searches = (
            await self._session.scalars(
                select(SearchModel)
                .where(saved)
                .order_by(SearchModel.created_at.desc(), SearchModel.id)
                .limit(limit)
                .offset(offset)
            )
        ).all()
        search_ids = [search.id for search in searches]
        extraction_counts: dict[UUID, int] = {}
        landscape_ids: set[UUID] = set()
        if search_ids:
            extraction_counts = {
                search_id: count
                for search_id, count in (
                    await self._session.execute(
                        select(PaperExtractionModel.search_id, func.count())
                        .where(PaperExtractionModel.search_id.in_(search_ids))
                        .group_by(PaperExtractionModel.search_id)
                    )
                ).all()
            }
            landscape_ids = set(
                (
                    await self._session.scalars(
                        select(ResearchLandscapeModel.search_id).where(
                            ResearchLandscapeModel.search_id.in_(search_ids)
                        )
                    )
                ).all()
            )

        items = []
        for search in searches:
            if search.outcome is None:
                continue
            outcome = SearchOutcome.model_validate(search.outcome)
            items.append(
                SearchSummary(
                    search_id=search.id,
                    topic=outcome.topic,
                    ranking_strategy=outcome.ranking_strategy,
                    created_at=search.created_at,
                    paper_count=len(outcome.results),
                    extraction_count=extraction_counts.get(search.id, 0),
                    has_landscape=search.id in landscape_ids,
                )
            )
        return SearchList(items=tuple(items), total=total or 0)

    async def upsert_paper(self, raw_paper: Paper) -> PaperModel:
        paper = normalize_paper(raw_paper)
        stored = await self._find_paper(paper)
        if stored is None:
            stored = PaperModel(canonical_key=canonical_paper_key(paper))
            self._session.add(stored)

        _copy_paper_fields(stored, paper)
        existing_sources = {source.provider: source for source in stored.sources}
        for source in paper.sources:
            provider = source.provider.value
            if provider in existing_sources:
                existing_sources[provider].external_id = source.identifier
            else:
                stored.sources.append(
                    PaperSourceModel(provider=provider, external_id=source.identifier)
                )
        await self._session.flush()
        return stored

    async def attach_results(
        self,
        search_id: UUID,
        papers: Sequence[Paper],
        scores: Sequence[float | None] | None = None,
    ) -> None:
        if scores is not None and len(scores) != len(papers):
            raise ValueError("scores must align with papers")

        for index, paper in enumerate(papers):
            stored = await self.upsert_paper(paper)
            score = scores[index] if scores is not None else None
            result = await self._session.get(SearchResultModel, (search_id, stored.id))
            if result is None:
                result = SearchResultModel(search_id=search_id, paper_id=stored.id)
                self._session.add(result)
            result.rank = index + 1
            result.relevance_score = score

        await self._session.flush()

    async def list_search_papers(self, search_id: UUID) -> list[Paper]:
        statement = (
            select(PaperModel)
            .join(SearchResultModel)
            .where(SearchResultModel.search_id == search_id)
            .options(selectinload(PaperModel.sources))
            .order_by(SearchResultModel.rank)
        )
        result = await self._session.scalars(statement)
        return [_to_domain_paper(model) for model in result]

    async def list_ranked_paper_ids(self, search_id: UUID) -> list[UUID]:
        statement = (
            select(SearchResultModel.paper_id)
            .where(SearchResultModel.search_id == search_id)
            .order_by(SearchResultModel.rank)
        )
        return list(await self._session.scalars(statement))

    async def save_evaluation(self, evaluation: RankingEvaluationRun) -> None:
        self._session.add(
            RankingEvaluationModel(
                id=evaluation.evaluation_id,
                search_id=evaluation.search_id,
                judgments=[judgment.model_dump(mode="json") for judgment in evaluation.judgments],
                k=evaluation.metrics.k,
                recall=evaluation.metrics.recall,
                reciprocal_rank=evaluation.metrics.reciprocal_rank,
                ndcg=evaluation.metrics.ndcg,
                created_at=evaluation.created_at,
            )
        )
        await self._session.flush()

    async def list_extraction_targets(
        self,
        search_id: UUID,
        *,
        limit: int,
    ) -> list[ExtractionTarget]:
        statement = (
            select(PaperModel, SearchResultModel.rank)
            .join(SearchResultModel)
            .where(SearchResultModel.search_id == search_id)
            .options(selectinload(PaperModel.sources))
            .order_by(SearchResultModel.rank)
            .limit(limit)
        )
        rows = (await self._session.execute(statement)).all()
        return [
            ExtractionTarget(paper_id=paper.id, rank=rank, paper=_to_domain_paper(paper))
            for paper, rank in rows
        ]

    async def save_extraction(
        self,
        search_id: UUID,
        paper_id: UUID,
        run: ExtractionRun,
    ) -> None:
        stored = await self._session.get(PaperExtractionModel, (search_id, paper_id))
        if stored is None:
            stored = PaperExtractionModel(search_id=search_id, paper_id=paper_id)
            self._session.add(stored)

        stored.extraction = run.extraction.model_dump(mode="json")
        stored.model = run.model
        stored.prompt_version = run.prompt_version
        stored.provider_response_id = run.provider_response_id
        stored.input_tokens = run.usage.input_tokens
        stored.output_tokens = run.usage.output_tokens
        stored.total_tokens = run.usage.total_tokens
        stored.elapsed_ms = run.elapsed_ms
        await self._session.execute(
            delete(ResearchLandscapeModel).where(ResearchLandscapeModel.search_id == search_id)
        )
        await self._session.flush()

    async def get_extraction_batch(self, search_id: UUID) -> ExtractionBatch | None:
        statement = (
            select(PaperExtractionModel, PaperModel.title, SearchResultModel.rank)
            .join(
                SearchResultModel,
                and_(
                    PaperExtractionModel.search_id == SearchResultModel.search_id,
                    PaperExtractionModel.paper_id == SearchResultModel.paper_id,
                ),
            )
            .join(PaperModel, PaperExtractionModel.paper_id == PaperModel.id)
            .where(PaperExtractionModel.search_id == search_id)
            .order_by(SearchResultModel.rank)
        )
        rows = (await self._session.execute(statement)).all()
        if not rows:
            return None
        completed = tuple(
            CompletedExtraction(
                paper_id=stored.paper_id,
                rank=rank,
                title=title,
                run=ExtractionRun(
                    extraction=PaperExtraction.model_validate(stored.extraction),
                    model=stored.model,
                    prompt_version=stored.prompt_version,
                    provider_response_id=stored.provider_response_id,
                    usage=ExtractionUsage(
                        input_tokens=stored.input_tokens,
                        output_tokens=stored.output_tokens,
                        total_tokens=stored.total_tokens,
                    ),
                    elapsed_ms=stored.elapsed_ms,
                ),
            )
            for stored, title, rank in rows
        )
        return ExtractionBatch(
            search_id=search_id,
            requested_count=len(completed),
            completed=completed,
            failures=(),
            usage=ExtractionUsage(
                input_tokens=sum(item.run.usage.input_tokens for item in completed),
                output_tokens=sum(item.run.usage.output_tokens for item in completed),
                total_tokens=sum(item.run.usage.total_tokens for item in completed),
            ),
        )

    async def list_landscape_papers(self, search_id: UUID) -> list[LandscapePaper]:
        batch = await self.get_extraction_batch(search_id)
        if batch is None:
            return []
        return [
            LandscapePaper(
                paper_id=item.paper_id,
                rank=item.rank,
                title=item.title,
                extraction=item.run.extraction,
            )
            for item in batch.completed
        ]

    async def save_landscape(self, landscape: ResearchLandscape) -> None:
        stored = await self._session.get(ResearchLandscapeModel, landscape.search_id)
        if stored is None:
            stored = ResearchLandscapeModel(search_id=landscape.search_id)
            self._session.add(stored)

        run = landscape.synthesis_run
        stored.clustered = landscape.clustered.model_dump(mode="json")
        stored.synthesis = run.synthesis.model_dump(mode="json")
        stored.model = run.model
        stored.prompt_version = run.prompt_version
        stored.provider_response_id = run.provider_response_id
        stored.input_tokens = run.usage.input_tokens
        stored.output_tokens = run.usage.output_tokens
        stored.total_tokens = run.usage.total_tokens
        stored.elapsed_ms = run.elapsed_ms
        await self._session.flush()

    async def get_landscape(self, search_id: UUID) -> ResearchLandscape | None:
        stored = await self._session.get(ResearchLandscapeModel, search_id)
        if stored is None:
            return None
        return ResearchLandscape(
            search_id=search_id,
            clustered=ClusteredLandscape.model_validate(stored.clustered),
            synthesis_run=LandscapeSynthesisRun(
                synthesis=LandscapeSynthesis.model_validate(stored.synthesis),
                model=stored.model,
                prompt_version=stored.prompt_version,
                provider_response_id=stored.provider_response_id,
                usage=SynthesisUsage(
                    input_tokens=stored.input_tokens,
                    output_tokens=stored.output_tokens,
                    total_tokens=stored.total_tokens,
                ),
                elapsed_ms=stored.elapsed_ms,
            ),
        )

    async def _find_paper(self, paper: Paper) -> PaperModel | None:
        conditions = [PaperModel.canonical_key == canonical_paper_key(paper)]
        if paper.doi:
            conditions.append(PaperModel.doi == paper.doi)
        if paper.arxiv_id:
            conditions.append(PaperModel.arxiv_id == paper.arxiv_id)

        source_pairs = [(source.provider.value, source.identifier) for source in paper.sources]
        source_match = select(PaperSourceModel.paper_id).where(
            or_(
                *(
                    (PaperSourceModel.provider == provider)
                    & (PaperSourceModel.external_id == identifier)
                    for provider, identifier in source_pairs
                )
            )
        )
        conditions.append(PaperModel.id.in_(source_match))
        statement = (
            select(PaperModel).where(or_(*conditions)).options(selectinload(PaperModel.sources))
        )
        result = await self._session.scalars(statement)
        return result.one_or_none()


def _copy_paper_fields(model: PaperModel, paper: Paper) -> None:
    model.canonical_key = canonical_paper_key(paper)
    model.title = paper.title
    model.abstract = paper.abstract
    model.authors = [author.model_dump(mode="json") for author in paper.authors]
    model.categories = list(paper.categories)
    model.doi = paper.doi
    model.arxiv_id = paper.arxiv_id
    model.citation_count = paper.citation_count
    model.published_on = paper.published_on
    model.updated_on = paper.updated_on
    model.venue = paper.venue
    model.landing_page_url = str(paper.landing_page_url)
    model.pdf_url = str(paper.pdf_url) if paper.pdf_url else None


def _to_domain_paper(model: PaperModel) -> Paper:
    return Paper(
        sources=tuple(
            PaperSource(provider=PaperProvider(source.provider), identifier=source.external_id)
            for source in model.sources
        ),
        title=model.title,
        abstract=model.abstract,
        authors=tuple(Author.model_validate(author) for author in model.authors),
        categories=tuple(model.categories),
        doi=model.doi,
        arxiv_id=model.arxiv_id,
        citation_count=model.citation_count,
        published_on=model.published_on,
        updated_on=model.updated_on,
        venue=model.venue,
        landing_page_url=model.landing_page_url,
        pdf_url=model.pdf_url,
    )
