"""add_cashier_pin_to_branches

Revision ID: c1d2e3f4a5b6
Revises: b9e3f1a2c4d5
Create Date: 2026-05-30 20:10:00.000000

"""
from alembic import op
import sqlalchemy as sa


revision = 'c1d2e3f4a5b6'
down_revision = 'b9e3f1a2c4d5'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('branches', sa.Column('cashier_pin', sa.String(64), nullable=True))


def downgrade():
    op.drop_column('branches', 'cashier_pin')
