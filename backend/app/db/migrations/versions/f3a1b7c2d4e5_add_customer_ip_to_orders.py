"""add_customer_ip_to_orders

Revision ID: f3a1b7c2d4e5
Revises: 2cc50c94b5ac
Create Date: 2026-05-27 20:10:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'f3a1b7c2d4e5'
down_revision = '2cc50c94b5ac'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('orders', sa.Column('customer_ip', sa.String(45), nullable=True))
    op.create_index('ix_orders_customer_ip', 'orders', ['customer_ip'])
    op.add_column('orders', sa.Column('idempotency_key', sa.String(64), nullable=True))
    op.create_index('ix_orders_idempotency_key', 'orders', ['idempotency_key'])


def downgrade():
    op.drop_index('ix_orders_idempotency_key', table_name='orders')
    op.drop_column('orders', 'idempotency_key')
    op.drop_index('ix_orders_customer_ip', table_name='orders')
    op.drop_column('orders', 'customer_ip')
