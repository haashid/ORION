"""
backend/db/models.py
SQLAlchemy ORM models matching TDD §3 schema exactly.
"""
from datetime import datetime, date
from sqlalchemy import (
    Column, Integer, Text, Boolean, Float, Date, DateTime,
    ForeignKey, String, JSON
)
from sqlalchemy.orm import relationship, DeclarativeBase


class Base(DeclarativeBase):
    pass


class Role(Base):
    __tablename__ = "roles"

    role_id = Column(Integer, primary_key=True, autoincrement=True)
    role_name = Column(Text, unique=True, nullable=False)
    agent_config_key = Column(Text, nullable=False)
    is_admin = Column(Boolean, default=False)

    # relationships
    users = relationship("User", back_populates="role")

    def __repr__(self):
        return f"<Role(role_id={self.role_id}, role_name={self.role_name!r}, is_admin={self.is_admin})>"


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(Text, unique=True, nullable=False)
    password_hash = Column(Text, nullable=False)
    role_id = Column(Integer, ForeignKey("roles.role_id"))

    # relationships
    role = relationship("Role", back_populates="users")

    def __repr__(self):
        return f"<User(user_id={self.user_id}, username={self.username!r})>"


class Well(Base):
    __tablename__ = "wells"

    well_id = Column(Text, primary_key=True)
    field_name = Column(Text)
    well_type = Column(Text)
    spud_date = Column(Date)
    latitude = Column(Float)
    longitude = Column(Float)
    notes = Column(Text)

    # relationships
    production_history = relationship("ProductionHistory", back_populates="well")
    documents = relationship("Document", back_populates="well")
    lessons_learned = relationship("LessonsLearned", back_populates="well")

    def __repr__(self):
        return f"<Well(well_id={self.well_id!r}, field_name={self.field_name!r})>"


class ProductionHistory(Base):
    __tablename__ = "production_history"

    id = Column(Integer, primary_key=True, autoincrement=True)
    well_id = Column(Text, ForeignKey("wells.well_id"))
    date = Column(Date, nullable=False)
    oil_rate_bbl_day = Column(Float)
    water_cut_pct = Column(Float)
    gas_rate_mscf_day = Column(Float)
    bottomhole_pressure_psi = Column(Float)

    # relationships
    well = relationship("Well", back_populates="production_history")

    def __repr__(self):
        return (
            f"<ProductionHistory(id={self.id}, well_id={self.well_id!r}, "
            f"date={self.date}, oil_rate={self.oil_rate_bbl_day})>"
        )


class Document(Base):
    __tablename__ = "documents"

    doc_id = Column(Text, primary_key=True)
    department = Column(Text, nullable=False)
    project = Column(Text)
    well_id = Column(Text, ForeignKey("wells.well_id"))
    doc_type = Column(Text, nullable=False)
    folder_path = Column(Text, nullable=False)
    version = Column(Integer, default=1)
    status = Column(Text, default="draft")
    doc_date = Column(Date)
    source_path = Column(Text)
    uploaded_by = Column(Text)

    # relationships
    well = relationship("Well", back_populates="documents")
    lessons_learned = relationship("LessonsLearned", back_populates="document")

    def __repr__(self):
        return (
            f"<Document(doc_id={self.doc_id!r}, department={self.department!r}, "
            f"doc_type={self.doc_type!r}, version={self.version})>"
        )


class DroneFinding(Base):
    __tablename__ = "drone_findings"

    finding_id = Column(Integer, primary_key=True, autoincrement=True)
    well_or_asset_id = Column(Text)
    finding_type = Column(Text)
    confidence = Column(Float)
    image_ref = Column(Text)
    detected_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return (
            f"<DroneFinding(finding_id={self.finding_id}, "
            f"finding_type={self.finding_type!r}, confidence={self.confidence})>"
        )


class AgentConfig(Base):
    __tablename__ = "agent_configs"

    config_key = Column(Text, primary_key=True)
    agent_name = Column(Text)
    temperature = Column(Float, default=0.0)
    accessible_data = Column(JSON)
    restricted_data = Column(JSON)
    available_tools = Column(JSON)
    interaction_modes = Column(JSON)
    response_style = Column(Text)

    def __repr__(self):
        return f"<AgentConfig(config_key={self.config_key!r}, agent_name={self.agent_name!r})>"


class LessonsLearned(Base):
    __tablename__ = "lessons_learned"

    lesson_id = Column(Integer, primary_key=True, autoincrement=True)
    doc_id = Column(Text, ForeignKey("documents.doc_id"))
    role_name = Column(Text)
    well_id = Column(Text, ForeignKey("wells.well_id"))
    summary = Column(Text)
    root_cause = Column(Text)
    recommendation = Column(Text)
    confidence_score = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)

    # relationships
    document = relationship("Document", back_populates="lessons_learned")
    well = relationship("Well", back_populates="lessons_learned")

    def __repr__(self):
        return (
            f"<LessonsLearned(lesson_id={self.lesson_id}, "
            f"role_name={self.role_name!r}, well_id={self.well_id!r})>"
        )
