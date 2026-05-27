"""ordering_system_schema

Revision ID: 2cc50c94b5ac
Revises: e02129b6c664
Create Date: 2026-05-27 16:47:45.980690

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '2cc50c94b5ac'
down_revision = 'e02129b6c664'
branch_labels = None
depends_on = None


def upgrade():
    # Branch ordering fields
    op.add_column('branches', sa.Column('ordering_enabled', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('branches', sa.Column('order_expiry_minutes', sa.Integer(), nullable=False, server_default='15'))
    op.add_column('branches', sa.Column('kitchen_pin', sa.String(length=4), nullable=True))

    # Rename enum value: pending -> pending_verification
    op.execute("ALTER TYPE orderstatus RENAME VALUE 'pending' TO 'pending_verification'")

    # Order new fields — short_code gets a temp default for existing rows
    op.add_column('orders', sa.Column('short_code', sa.String(length=10), nullable=False, server_default='LEGACY'))
    op.add_column('orders', sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True))
    op.alter_column('orders', 'table_number',
               existing_type=sa.VARCHAR(length=20),
               type_=sa.String(length=50),
               existing_nullable=True)
    op.create_index(op.f('ix_orders_expires_at'), 'orders', ['expires_at'], unique=False)
    op.create_index(op.f('ix_orders_short_code'), 'orders', ['short_code'], unique=False)

    # Remove server default after backfill (short_code should be app-generated going forward)
    op.alter_column('orders', 'short_code', server_default=None)


def downgrade():
    op.drop_index(op.f('ix_orders_short_code'), table_name='orders')
    op.drop_index(op.f('ix_orders_expires_at'), table_name='orders')
    op.alter_column('orders', 'table_number',
               existing_type=sa.String(length=50),
               type_=sa.VARCHAR(length=20),
               existing_nullable=True)
    op.drop_column('orders', 'expires_at')
    op.drop_column('orders', 'short_code')
    op.execute("ALTER TYPE orderstatus RENAME VALUE 'pending_verification' TO 'pending'")
    op.drop_column('branches', 'kitchen_pin')
    op.drop_column('branches', 'order_expiry_minutes')
    op.drop_column('branches', 'ordering_enabled')
