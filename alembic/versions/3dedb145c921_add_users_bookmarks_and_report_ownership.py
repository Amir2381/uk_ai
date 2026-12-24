from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = '3dedb145c921'
down_revision: Union[str, Sequence[str], None] = 'f6a056de040e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('users',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('university_id', sa.String(), nullable=False),
    sa.Column('username', sa.String(), nullable=False),
    sa.Column('full_name', sa.String(), nullable=False),
    sa.Column('role', sa.String(), server_default='student', nullable=False),
    sa.Column('hashed_password', sa.String(), nullable=False),
    sa.Column('is_default_password', sa.Boolean(), server_default=sa.text('true'), nullable=False),
    sa.Column('is_active', sa.Boolean(), server_default=sa.text('true'), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_users_id'), 'users', ['id'], unique=False)
    op.create_index(op.f('ix_users_university_id'), 'users', ['university_id'], unique=True)
    op.create_index(op.f('ix_users_username'), 'users', ['username'], unique=True)
    op.create_table('user_bookmarks',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('procedure_id', sa.Integer(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['procedure_id'], ['procedures.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('user_id', 'procedure_id', name='uq_user_procedure_bookmark')
    )
    op.create_index(op.f('ix_user_bookmarks_id'), 'user_bookmarks', ['id'], unique=False)
    op.create_index(op.f('ix_user_bookmarks_procedure_id'), 'user_bookmarks', ['procedure_id'], unique=False)
    op.create_index(op.f('ix_user_bookmarks_user_id'), 'user_bookmarks', ['user_id'], unique=False)
    op.add_column('issue_reports', sa.Column('user_id', sa.Integer(), nullable=True))
    op.add_column('issue_reports', sa.Column('admin_reply', sa.String(), nullable=True))
    op.add_column('issue_reports', sa.Column('replied_at', sa.DateTime(timezone=True), nullable=True))
    op.create_index(op.f('ix_issue_reports_user_id'), 'issue_reports', ['user_id'], unique=False)
    op.create_foreign_key(
        'issue_reports_user_id_fkey',
        'issue_reports',
        'users',
        ['user_id'],
        ['id'],
    )


def downgrade() -> None:
    op.drop_constraint('issue_reports_user_id_fkey', 'issue_reports', type_='foreignkey')
    op.drop_index(op.f('ix_issue_reports_user_id'), table_name='issue_reports')
    op.drop_column('issue_reports', 'replied_at')
    op.drop_column('issue_reports', 'admin_reply')
    op.drop_column('issue_reports', 'user_id')
    op.drop_index(op.f('ix_user_bookmarks_user_id'), table_name='user_bookmarks')
    op.drop_index(op.f('ix_user_bookmarks_procedure_id'), table_name='user_bookmarks')
    op.drop_index(op.f('ix_user_bookmarks_id'), table_name='user_bookmarks')
    op.drop_table('user_bookmarks')
    op.drop_index(op.f('ix_users_username'), table_name='users')
    op.drop_index(op.f('ix_users_university_id'), table_name='users')
    op.drop_index(op.f('ix_users_id'), table_name='users')
    op.drop_table('users')