"""paddle_subscription_schema

Migrates the businesses table from the Stripe-era schema to Paddle Billing.

Changes:
- subscriptionplan enum: removes 'business' tier (we ship 3 plans only).
- subscriptionstatus enum: replaces 'trial' with 'trialing'; adds 'incomplete'
  (default for new businesses pre-checkout) and 'paused' (Paddle lifecycle state).
- subscription_plan column: now nullable (NULL = no plan selected yet).
- billingcycle enum (NEW): monthly | annual.
- Renames stripe_customer_id → paddle_customer_id.
- Renames stripe_subscription_id → paddle_subscription_id.
- Adds paddle_price_id (drives plan + cycle derivation in webhook handlers).
- Adds lifecycle timestamps: trial_ends_at, current_period_end, last_payment_at.
- Adds cancel_at_period_end boolean.
- Adds indexes on paddle_customer_id and paddle_subscription_id for webhook
  lookup performance.

Existing data handling:
- Any 'trial' rows are migrated to 'trialing' before the enum is recreated.
- Any 'business' plan rows are coerced to 'pro' (defensively — should be none in dev).
- All existing businesses are reset to status='incomplete', plan=NULL after the
  schema change. Rationale: they have no Paddle subscription mapped yet, so
  they need to re-onboard through Paddle checkout. Safe because we have no
  paying customers — only dev/test rows.

Revision ID: e02129b6c664
Revises: d937d8711cf0
Create Date: 2026-05-26 22:14:15.967452
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'e02129b6c664'
down_revision = 'd937d8711cf0'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ─── 1. Drop dependency: temporarily move enum columns to text ──────────
    # Postgres won't let us alter or drop an enum type while columns reference it.
    # Cast to text, do the type swap, cast back.
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_status DROP DEFAULT")
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_plan DROP DEFAULT")
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_status TYPE text USING subscription_status::text")
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_plan TYPE text USING subscription_plan::text")

    # ─── 2. Drop NOT NULL on subscription_plan (new column is nullable) ─────
    # Must happen before the UPDATE in step 5 that sets plan=NULL.
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_plan DROP NOT NULL")

    # ─── 3. Rename enum values that changed names ───────────────────────────
    op.execute("UPDATE businesses SET subscription_status = 'trialing' WHERE subscription_status = 'trial'")
    op.execute("UPDATE businesses SET subscription_plan = 'pro' WHERE subscription_plan = 'business'")

    # ─── 4. Drop the old enum types ──────────────────────────────────────────
    op.execute("DROP TYPE IF EXISTS subscriptionstatus")
    op.execute("DROP TYPE IF EXISTS subscriptionplan")

    # ─── 5. Create the new enum types ────────────────────────────────────────
    op.execute(
        "CREATE TYPE subscriptionstatus AS ENUM "
        "('incomplete', 'trialing', 'active', 'past_due', 'paused', 'canceled')"
    )
    op.execute(
        "CREATE TYPE subscriptionplan AS ENUM "
        "('starter', 'growth', 'pro')"
    )
    op.execute(
        "CREATE TYPE billingcycle AS ENUM "
        "('monthly', 'annual')"
    )

    # ─── 6. Reset existing dev rows to incomplete ────────────────────────────
    # No live Paddle subscriptions exist; existing businesses must re-onboard.
    op.execute("UPDATE businesses SET subscription_status = 'incomplete', subscription_plan = NULL")

    # ─── 7. Cast columns back to enum types ──────────────────────────────────
    op.execute(
        "ALTER TABLE businesses "
        "ALTER COLUMN subscription_status TYPE subscriptionstatus "
        "USING subscription_status::subscriptionstatus"
    )
    op.execute(
        "ALTER TABLE businesses "
        "ALTER COLUMN subscription_status SET DEFAULT 'incomplete'"
    )
    op.execute(
        "ALTER TABLE businesses "
        "ALTER COLUMN subscription_plan TYPE subscriptionplan "
        "USING subscription_plan::subscriptionplan"
    )

    # ─── 8. Rename stripe_* → paddle_* ───────────────────────────────────────
    op.alter_column('businesses', 'stripe_customer_id', new_column_name='paddle_customer_id')
    op.alter_column('businesses', 'stripe_subscription_id', new_column_name='paddle_subscription_id')

    # ─── 9. Add new columns ──────────────────────────────────────────────────
    op.add_column(
        'businesses',
        sa.Column(
            'billing_cycle',
            sa.Enum('monthly', 'annual', name='billingcycle', create_type=False),
            nullable=True,
        ),
    )
    op.add_column('businesses', sa.Column('paddle_price_id', sa.String(), nullable=True))
    op.add_column('businesses', sa.Column('trial_ends_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('businesses', sa.Column('current_period_end', sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        'businesses',
        sa.Column(
            'cancel_at_period_end',
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.add_column('businesses', sa.Column('last_payment_at', sa.DateTime(timezone=True), nullable=True))

    # ─── 10. Indexes for webhook lookups ─────────────────────────────────────
    # Webhook handlers query by paddle_customer_id / paddle_subscription_id
    # to map events to Business rows. These columns are sparse but high-read.
    op.create_index('ix_businesses_paddle_customer_id', 'businesses', ['paddle_customer_id'])
    op.create_index('ix_businesses_paddle_subscription_id', 'businesses', ['paddle_subscription_id'])


def downgrade() -> None:
    """Reverses upgrade. After downgrade, the 'business' plan and 'trial' status
    are restored, but any rows that were trialing/incomplete/paused will collapse
    to 'trial' and the data will need re-onboarding under the old Stripe schema.
    """
    # ─── 1. Drop indexes ────────────────────────────────────────────────────
    op.drop_index('ix_businesses_paddle_subscription_id', table_name='businesses')
    op.drop_index('ix_businesses_paddle_customer_id', table_name='businesses')

    # ─── 2. Drop new columns (reverse of step 8) ────────────────────────────
    op.drop_column('businesses', 'last_payment_at')
    op.drop_column('businesses', 'cancel_at_period_end')
    op.drop_column('businesses', 'current_period_end')
    op.drop_column('businesses', 'trial_ends_at')
    op.drop_column('businesses', 'paddle_price_id')
    op.drop_column('businesses', 'billing_cycle')

    # ─── 3. Rename paddle_* → stripe_* ──────────────────────────────────────
    op.alter_column('businesses', 'paddle_subscription_id', new_column_name='stripe_subscription_id')
    op.alter_column('businesses', 'paddle_customer_id', new_column_name='stripe_customer_id')

    # ─── 4. Convert enum columns back to text for type swap ─────────────────
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_status DROP DEFAULT")
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_status TYPE text USING subscription_status::text")
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_plan TYPE text USING subscription_plan::text")

    # ─── 5. Coerce values that don't exist in old enums ─────────────────────
    op.execute(
        "UPDATE businesses SET subscription_status = 'trial' "
        "WHERE subscription_status IN ('trialing', 'incomplete', 'paused')"
    )
    op.execute("UPDATE businesses SET subscription_plan = 'starter' WHERE subscription_plan IS NULL")

    # ─── 6. Drop new enums, recreate old enums ──────────────────────────────
    op.execute("DROP TYPE IF EXISTS billingcycle")
    op.execute("DROP TYPE IF EXISTS subscriptionstatus")
    op.execute("DROP TYPE IF EXISTS subscriptionplan")

    op.execute(
        "CREATE TYPE subscriptionstatus AS ENUM "
        "('trial', 'active', 'canceled', 'past_due')"
    )
    op.execute(
        "CREATE TYPE subscriptionplan AS ENUM "
        "('starter', 'growth', 'pro', 'business')"
    )

    # ─── 7. Cast columns back, restore old defaults + NOT NULL ──────────────
    op.execute(
        "ALTER TABLE businesses "
        "ALTER COLUMN subscription_status TYPE subscriptionstatus "
        "USING subscription_status::subscriptionstatus"
    )
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_status SET DEFAULT 'trial'")
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_status SET NOT NULL")

    op.execute(
        "ALTER TABLE businesses "
        "ALTER COLUMN subscription_plan TYPE subscriptionplan "
        "USING subscription_plan::subscriptionplan"
    )
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_plan SET DEFAULT 'starter'")
    op.execute("ALTER TABLE businesses ALTER COLUMN subscription_plan SET NOT NULL")
