"""add_profile_fields

Revision ID: a1b2c3d4e5f6
Revises: 16c0b050b5f2
Create Date: 2026-04-20 15:57:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = 'a1b2c3d4e5f6'
down_revision = '16c0b050b5f2'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('user_profiles', sa.Column('full_name', sa.String(), nullable=True))
    op.add_column('user_profiles', sa.Column('height_cm', sa.Float(), nullable=True))
    op.add_column('user_profiles', sa.Column('weight_kg', sa.Float(), nullable=True))
    op.add_column('user_profiles', sa.Column('allergies', sa.String(), nullable=True))
    op.add_column('user_profiles', sa.Column('medical_conditions', sa.String(), nullable=True))
    op.add_column('user_profiles', sa.Column('is_profile_complete', sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade() -> None:
    op.drop_column('user_profiles', 'is_profile_complete')
    op.drop_column('user_profiles', 'medical_conditions')
    op.drop_column('user_profiles', 'allergies')
    op.drop_column('user_profiles', 'weight_kg')
    op.drop_column('user_profiles', 'height_cm')
    op.drop_column('user_profiles', 'full_name')
