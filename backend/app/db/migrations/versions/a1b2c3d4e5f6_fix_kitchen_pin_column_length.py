"""fix_kitchen_pin_column_length

Revision ID: a1b2c3d4e5f6
Revises: f3a1b7c2d4e5
Create Date: 2026-05-27 22:17:00.000000

"""
from alembic import op
import sqlalchemy as sa


revision = 'a1b2c3d4e5f6'
down_revision = 'f3a1b7c2d4e5'
branch_labels = None
depends_on = None


def upgrade():
    op.alter_column('branches', 'kitchen_pin', type_=sa.String(64), existing_type=sa.String(4))


def downgrade():
    op.alter_column('branches', 'kitchen_pin', type_=sa.String(4), existing_type=sa.String(64))
