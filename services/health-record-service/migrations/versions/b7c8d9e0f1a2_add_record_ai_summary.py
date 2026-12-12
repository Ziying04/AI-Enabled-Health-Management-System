"""add_record_ai_summary

Revision ID: b7c8d9e0f1a2
Revises: ef1be027d9ad
Create Date: 2026-04-20 16:52:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = 'b7c8d9e0f1a2'
down_revision = 'ef1be027d9ad'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('health_records', sa.Column('ai_summary', sa.Text(), nullable=True))
    op.add_column('health_records', sa.Column('processing_status', sa.String(), nullable=False, server_default='idle'))


def downgrade() -> None:
    op.drop_column('health_records', 'processing_status')
    op.drop_column('health_records', 'ai_summary')
