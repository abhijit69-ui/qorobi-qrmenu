"""add_whatsapp_config_to_branches

Revision ID: a1c2d3e4f5a6
Revises: f3a1b7c2d4e5
Create Date: 2026-06-12 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = 'a1c2d3e4f5a6'
down_revision = 'd4e5f6a7b8c9'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        'branches',
        sa.Column('whatsapp_config', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
    )


def downgrade():
    op.drop_column('branches', 'whatsapp_config')
