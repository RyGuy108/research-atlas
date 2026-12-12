"""Store the search result a reviewer can reopen from a saved link.

Revision ID: 20261207_05
Revises: 20260816_04
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261207_05"
down_revision: str | None = "20260816_04"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("searches", sa.Column("outcome", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("searches", "outcome")
