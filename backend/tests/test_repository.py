from datetime import UTC, date, datetime

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.db.base import Base
from app.db.models import SearchModel
from app.db.repository import ResearchRepository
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
    LandscapeSynthesis,
    LandscapeSynthesisRun,
    OpenResearchQuestion,
    PaperPosition,
    ResearchLandscape,
    SynthesisUsage,
    ThemeCluster,
)
from app.domain.paper import Author, Paper, PaperProvider, PaperSource
from app.domain.search import SearchRequest
from app.rankers.tfidf import TfidfRanker
from app.services.search_service import SearchService


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.mark.anyio
async def test_repository_persists_search_and_ranked_papers() -> None:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    factory = async_sessionmaker(engine, expire_on_commit=False)
    async with factory.begin() as session:
        repository = ResearchRepository(session)
        search_id = await repository.create_search(SearchRequest(topic="adaptive retrieval"))
        papers = [_paper(PaperProvider.ARXIV, "2608.00001", 5)]
        await repository.attach_results(search_id, papers, scores=[0.91])

    async with factory() as session:
        stored = await ResearchRepository(session).list_search_papers(search_id)

    await engine.dispose()
    assert len(stored) == 1
    assert stored[0].title == "Adaptive Retrieval"
    assert stored[0].citation_count == 5
    assert stored[0].sources[0].identifier == "2608.00001"


@pytest.mark.anyio
async def test_repository_reopens_the_exact_saved_search_result() -> None:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    class FixtureProvider:
        provider = PaperProvider.ARXIV

        async def search(self, request: SearchRequest) -> list[Paper]:
            return [_paper(PaperProvider.ARXIV, "2608.00001", 5)]

    factory = async_sessionmaker(engine, expire_on_commit=False)
    async with factory.begin() as session:
        outcome = await SearchService(
            providers=[FixtureProvider()],
            store=ResearchRepository(session),
            baseline_ranker=TfidfRanker(),
        ).search(SearchRequest(topic="adaptive retrieval"))

    async with factory() as session:
        reopened = await ResearchRepository(session).get_search_outcome(outcome.search_id)

    await engine.dispose()
    assert reopened == outcome


@pytest.mark.anyio
async def test_repository_upserts_same_canonical_paper() -> None:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    factory: async_sessionmaker[AsyncSession] = async_sessionmaker(engine, expire_on_commit=False)
    async with factory.begin() as session:
        repository = ResearchRepository(session)
        first = await repository.upsert_paper(_paper(PaperProvider.ARXIV, "2608.00001", 2))
        second = await repository.upsert_paper(_paper(PaperProvider.ARXIV, "2608.00001", 12))

    await engine.dispose()
    assert first.id == second.id
    assert second.citation_count == 12


@pytest.mark.anyio
async def test_repository_lists_ranked_targets_and_upserts_extraction() -> None:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    factory = async_sessionmaker(engine, expire_on_commit=False)
    async with factory.begin() as session:
        repository = ResearchRepository(session)
        search_id = await repository.create_search(SearchRequest(topic="adaptive retrieval"))
        await repository.attach_results(
            search_id,
            [_paper(PaperProvider.ARXIV, "2608.00001", 5)],
            scores=[0.91],
        )
        targets = await repository.list_extraction_targets(search_id, limit=5)
        await repository.save_extraction(search_id, targets[0].paper_id, _extraction_run())
        await repository.save_extraction(search_id, targets[0].paper_id, _extraction_run())
        landscape_papers = await repository.list_landscape_papers(search_id)
        landscape = _landscape(search_id, targets[0].paper_id)
        await repository.save_landscape(landscape)
        await repository.save_landscape(landscape)

    async with factory() as session:
        reopened = ResearchRepository(session)
        stored_extractions = await reopened.get_extraction_batch(search_id)
        stored_landscape = await reopened.get_landscape(search_id)

    assert len(targets) == 1
    assert targets[0].rank == 1
    assert targets[0].paper.title == "Adaptive Retrieval"
    assert landscape_papers[0].extraction == _extraction_run().extraction
    assert stored_extractions is not None
    assert stored_extractions.requested_count == 1
    assert stored_extractions.failures == ()
    assert stored_extractions.completed[0].run == _extraction_run()
    assert stored_extractions.usage == _extraction_run().usage
    assert stored_landscape == landscape

    async with factory.begin() as session:
        await ResearchRepository(session).save_extraction(
            search_id, targets[0].paper_id, _extraction_run()
        )
    async with factory() as session:
        assert await ResearchRepository(session).get_landscape(search_id) is None

    await engine.dispose()


@pytest.mark.anyio
async def test_repository_lists_saved_searches_newest_first_with_progress() -> None:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    class FixtureProvider:
        provider = PaperProvider.ARXIV

        async def search(self, request: SearchRequest) -> list[Paper]:
            return [_paper(PaperProvider.ARXIV, "2608.00001", 5)]

    factory = async_sessionmaker(engine, expire_on_commit=False)
    async with factory.begin() as session:
        repository = ResearchRepository(session)
        service = SearchService(
            providers=[FixtureProvider()],
            store=repository,
            baseline_ranker=TfidfRanker(),
        )
        older = await service.search(SearchRequest(topic="adaptive retrieval"))
        newer = await service.search(SearchRequest(topic="retrieval evaluation"))
        await repository.create_search(SearchRequest(topic="never finished"))
        for search_id, day in ((older.search_id, 1), (newer.search_id, 2)):
            stored = await session.get(SearchModel, search_id)
            assert stored is not None
            stored.created_at = datetime(2026, 12, day, tzinfo=UTC)
        targets = await repository.list_extraction_targets(older.search_id, limit=5)
        await repository.save_extraction(older.search_id, targets[0].paper_id, _extraction_run())
        await repository.save_landscape(_landscape(older.search_id, targets[0].paper_id))

    async with factory() as session:
        repository = ResearchRepository(session)
        listed = await repository.list_searches(limit=10)
        second_page = await repository.list_searches(limit=1, offset=1)

    await engine.dispose()
    assert listed.total == 2
    assert [item.topic for item in listed.items] == ["retrieval evaluation", "adaptive retrieval"]
    assert listed.items[0].paper_count == 1
    assert listed.items[0].extraction_count == 0
    assert listed.items[0].has_landscape is False
    assert listed.items[1].extraction_count == 1
    assert listed.items[1].has_landscape is True
    assert [item.search_id for item in second_page.items] == [older.search_id]


def _paper(provider: PaperProvider, identifier: str, citation_count: int) -> Paper:
    return Paper(
        sources=(PaperSource(provider=provider, identifier=identifier),),
        title="Adaptive Retrieval",
        abstract="A study of adaptive retrieval policies.",
        authors=(Author(name="Ada Researcher"),),
        arxiv_id="2608.00001",
        citation_count=citation_count,
        published_on=date(2026, 8, 1),
        landing_page_url="https://arxiv.org/abs/2608.00001",
    )


def _extraction_run() -> ExtractionRun:
    evidence = EvidenceQuote(
        quote="A study of adaptive retrieval policies.",
        section=EvidenceSection.ABSTRACT,
    )
    claim = EvidenceClaim(summary="A supported claim.", evidence=(evidence,))
    return ExtractionRun(
        extraction=PaperExtraction(
            problem=claim,
            method=claim,
            results=(claim,),
            contributions=(claim,),
            limitations=(),
            keywords=("retrieval", "routing", "evaluation"),
        ),
        model="test-model",
        prompt_version="test-v1",
        provider_response_id="response-1",
        usage=ExtractionUsage(input_tokens=10, output_tokens=20, total_tokens=30),
        elapsed_ms=5,
    )


def _landscape(search_id: object, paper_id: object) -> ResearchLandscape:
    return ResearchLandscape.model_validate(
        {
            "search_id": search_id,
            "clustered": ClusteredLandscape(
                clusters=(ThemeCluster(cluster_id=0, label="retrieval", paper_ids=(paper_id,)),),
                positions=(
                    PaperPosition(
                        paper_id=paper_id,
                        cluster_id=0,
                        membership_score=1,
                        x=0,
                        y=0,
                    ),
                ),
                similarity_edges=(),
            ),
            "synthesis_run": LandscapeSynthesisRun(
                synthesis=LandscapeSynthesis(
                    overview="The landscape studies adaptive retrieval policies and evaluation.",
                    clusters=(
                        ClusterNarrative(
                            cluster_id=0,
                            name="Adaptive retrieval",
                            summary="This theme studies when systems should retrieve evidence.",
                            evidence_paper_ids=(paper_id,),
                        ),
                    ),
                    relationships=(),
                    tensions=(),
                    open_questions=(
                        OpenResearchQuestion(
                            question="How should adaptive retrieval quality and cost be balanced?",
                            rationale=(
                                "The paper motivates evaluating both behavior and efficiency."
                            ),
                            evidence_paper_ids=(paper_id,),
                        ),
                    ),
                ),
                model="test-model",
                prompt_version="test-v1",
                provider_response_id="response-landscape",
                usage=SynthesisUsage(input_tokens=100, output_tokens=50, total_tokens=150),
                elapsed_ms=20,
            ),
        }
    )
