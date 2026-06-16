"""add_deal_fields_to_menu_items

Revision ID: b2d4f6a8c0e2
Revises: a1c2d3e4f5a6
Create Date: 2026-06-16 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


revision = 'b2d4f6a8c0e2'
down_revision = 'a1c2d3e4f5a6'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('menu_items', sa.Column('deal_price', sa.Numeric(10, 2), nullable=True))
    op.add_column('menu_items', sa.Column('deal_label', sa.String(), nullable=True))
    op.add_column('menu_items', sa.Column('deal_active', sa.Boolean(), nullable=False, server_default='false'))


def downgrade():
    op.drop_column('menu_items', 'deal_active')
    op.drop_column('menu_items', 'deal_label')
    op.drop_column('menu_items', 'deal_price')
