"""add composite index on analytics_scans (branch_id, created_at)

Speeds up time-windowed dashboard queries (scans-by-period, peak hours,
referrer breakdown) which all filter on branch_id AND created_at.

Revision ID: d4e5f6a7b8c9
Revises: c1d2e3f4a5b6
Create Date: 2026-05-31 13:20:00.000000

"""
from alembic import op


revision = 'd4e5f6a7b8c9'
down_revision = 'c1d2e3f4a5b6'
branch_labels = None
depends_on = None


def upgrade():
    op.create_index(
        'ix_analytics_scans_branch_created',
        'analytics_scans',
        ['branch_id', 'created_at'],
        unique=False,
    )


def downgrade():
    op.drop_index('ix_analytics_scans_branch_created', table_name='analytics_scans')
