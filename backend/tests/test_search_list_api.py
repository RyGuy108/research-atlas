from collections.abc import AsyncIterator
from datetime import date

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import AppEnvironment, Settings
from app.db.base import Base
from app.db.repository import ResearchRepository
from app.db.session import get_session
from app.domain.paper import Author, Paper, PaperProvider, PaperSource
from app.domain.search import SearchRequest
from app.main import create_app
from app.rankers.tfidf import TfidfRanker
from app.services.search_service import SearchService


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


class FixtureProvider:
    provider = PaperProvider.ARXIV

    async def search(self, request: SearchRequest) -> list[Paper]:
        return [
            Paper(
                sources=(PaperSource(provider=PaperProvider.ARXIV, identifier="2608.00001"),),
                title="Adaptive Retrieval",
                abstract="A study of adaptive retrieval policies.",
                authors=(Author(name="Ada Researcher"),),
                published_on=date(2026, 8, 1),
                landing_page_url="https://arxiv.org/abs/2608.00001",
            )
        ]


@pytest.mark.anyio
async def test_list_searches_returns_saved_reviews_and_validates_paging() -> None:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
    factory = async_sessionmaker(engine, expire_on_commit=False)

    async with factory.begin() as session:
        saved = await SearchService(
            providers=[FixtureProvider()],
            store=ResearchRepository(session),
            baseline_ranker=TfidfRanker(),
        ).search(SearchRequest(topic="adaptive retrieval"))

    async def test_session() -> AsyncIterator[AsyncSession]:
        async with factory() as session:
            yield session

    app = create_app(Settings(app_env=AppEnvironment.TEST))
    app.dependency_overrides[get_session] = test_session
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/searches")
        invalid = await client.get("/api/v1/searches", params={"limit": 0})

    await engine.dispose()
    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == 1
    assert payload["items"][0]["search_id"] == str(saved.search_id)
    assert payload["items"][0]["topic"] == "adaptive retrieval"
    assert payload["items"][0]["paper_count"] == 1
    assert payload["items"][0]["has_landscape"] is False
    assert invalid.status_code == 422
