from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    description = Column(String)

    staff = relationship("Staff", back_populates="department")
    procedures = relationship("Procedure", back_populates="department")


class Staff(Base):
    __tablename__ = "staff"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    role = Column(String)
    department_id = Column(Integer, ForeignKey("departments.id"))
    building = Column(String)
    floor = Column(String, nullable=True)
    room_number = Column(String)
    working_hours = Column(String)
    map_coordinates = Column(JSON, nullable=True)

    department = relationship("Department", back_populates="staff")
    procedure_steps = relationship("ProcedureStep", back_populates="staff")
    reports = relationship("IssueReport", back_populates="staff")


class Procedure(Base):
    __tablename__ = "procedures"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)
    category = Column(String, index=True)
    prerequisites = Column(JSON)
    department_id = Column(Integer, ForeignKey("departments.id"))
    season_tag = Column(String, nullable=True, index=True)
    is_pinned = Column(
        Boolean,
        default=False,
        server_default=text("false"),
        nullable=False,
    )

    department = relationship("Department", back_populates="procedures")
    steps = relationship(
        "ProcedureStep",
        back_populates="procedure",
        order_by="ProcedureStep.step_order",
    )
    reports = relationship("IssueReport", back_populates="procedure")
    bookmarks = relationship(
        "UserBookmark",
        back_populates="procedure",
        cascade="all, delete-orphan",
    )
    embedding = relationship(
        "ProcedureEmbedding",
        back_populates="procedure",
        uselist=False,
        cascade="all, delete-orphan",
    )


class ProcedureStep(Base):
    __tablename__ = "procedure_steps"

    id = Column(Integer, primary_key=True, index=True)
    procedure_id = Column(Integer, ForeignKey("procedures.id"), nullable=False)
    step_order = Column(Integer, nullable=False)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    staff_id = Column(Integer, ForeignKey("staff.id"), nullable=True)

    procedure = relationship("Procedure", back_populates="steps")
    staff = relationship("Staff", back_populates="procedure_steps")


class ProcedureEmbedding(Base):
    __tablename__ = "procedure_embeddings"

    id = Column(Integer, primary_key=True, index=True)
    procedure_id = Column(
        Integer,
        ForeignKey("procedures.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    searchable_text = Column(Text, nullable=False)
    content_hash = Column(String(64), nullable=False)
    embedding_model = Column(String, nullable=False)
    embedding_dimensions = Column(Integer, nullable=False)
    embedding_vector = Column(JSON, nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    procedure = relationship("Procedure", back_populates="embedding")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    university_id = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(
        String,
        default="student",
        server_default="student",
        nullable=False,
    )
    hashed_password = Column(String, nullable=False)
    is_default_password = Column(
        Boolean,
        default=True,
        server_default=text("true"),
        nullable=False,
    )
    is_active = Column(
        Boolean,
        default=True,
        server_default=text("true"),
        nullable=False,
    )
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    reports = relationship("IssueReport", back_populates="user")
    bookmarks = relationship(
        "UserBookmark",
        back_populates="user",
        cascade="all, delete-orphan",
    )


class IssueReport(Base):
    __tablename__ = "issue_reports"

    id = Column(Integer, primary_key=True, index=True)
    procedure_id = Column(Integer, ForeignKey("procedures.id"), nullable=True)
    staff_id = Column(Integer, ForeignKey("staff.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    report_type = Column(String, nullable=False)
    description = Column(String, nullable=True)
    status = Column(String, default="open", server_default="open", nullable=False)
    admin_reply = Column(String, nullable=True)
    replied_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    procedure = relationship("Procedure", back_populates="reports")
    staff = relationship("Staff", back_populates="reports")
    user = relationship("User", back_populates="reports")

    @property
    def procedure_title(self):
        return self.procedure.title if self.procedure else None

    @property
    def staff_name(self):
        return self.staff.name if self.staff else None

    @property
    def reporter_name(self):
        return self.user.full_name if self.user else None

    @property
    def reporter_university_id(self):
        return self.user.university_id if self.user else None

    @property
    def reporter_role(self):
        return self.user.role if self.user else None


class UserBookmark(Base):
    __tablename__ = "user_bookmarks"
    __table_args__ = (
        UniqueConstraint("user_id", "procedure_id", name="uq_user_procedure_bookmark"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    procedure_id = Column(
        Integer,
        ForeignKey("procedures.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    user = relationship("User", back_populates="bookmarks")
    procedure = relationship("Procedure", back_populates="bookmarks")
