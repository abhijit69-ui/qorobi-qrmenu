"""add_push_subscriptions

Revision ID: b9e3f1a2c4d5
Revises: f3a1b7c2d4e5
Create Date: 2026-05-30 09:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


revision = 'b9e3f1a2c4d5'
down_revision = 'a1b2c3d4e5f6'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'push_subscriptions',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('owner_id', sa.UUID(), nullable=False),
        sa.Column('branch_id', sa.UUID(), nullable=False),
        sa.Column('endpoint', sa.String(2048), nullable=False),
        sa.Column('p256dh', sa.String(256), nullable=False),
        sa.Column('auth', sa.String(64), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['owner_id'], ['owners.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('owner_id', 'endpoint', name='uq_push_owner_endpoint'),
    )
    op.create_index('ix_push_subscriptions_owner_id', 'push_subscriptions', ['owner_id'])
    op.create_index('ix_push_subscriptions_branch_id', 'push_subscriptions', ['branch_id'])


def downgrade():
    op.drop_index('ix_push_subscriptions_branch_id', table_name='push_subscriptions')
    op.drop_index('ix_push_subscriptions_owner_id', table_name='push_subscriptions')
    op.drop_table('push_subscriptions')
