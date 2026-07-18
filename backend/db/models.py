"""
backend/db/models.py
SQLAlchemy ORM models — all tables including Phase 6 persistence additions.
"""
from datetime import datetime, date
from sqlalchemy import (
    Column, Integer, Text, Boolean, Float, Date, DateTime,
    ForeignKey, JSON, Index
)
from sqlalchemy.orm import relationship, DeclarativeBase


class Base(DeclarativeBase):
    pass


# ─── Core Tables ──────────────────────────────────────────────────────────────

class Role(Base):
    __tablename__ = "roles"
    role_id = Column(Integer, primary_key=True, autoincrement=True)
    role_name = Column(Text, unique=True, nullable=False)
    agent_config_key = Column(Text, nullable=False)
    is_admin = Column(Boolean, default=False)
    users = relationship("User", back_populates="role")
    def __repr__(self): return f"<Role {self.role_name!r}>"


class User(Base):
    __tablename__ = "users"
    user_id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(Text, unique=True, nullable=False)
    password_hash = Column(Text, nullable=False)
    role_id = Column(Integer, ForeignKey("roles.role_id"))
    role = relationship("Role", back_populates="users")
    def __repr__(self): return f"<User {self.username!r}>"


class Well(Base):
    __tablename__ = "wells"
    well_id = Column(Text, primary_key=True)
    field_name = Column(Text)
    well_type = Column(Text)
    spud_date = Column(Date)
    latitude = Column(Float)
    longitude = Column(Float)
    notes = Column(Text)
    production_history = relationship("ProductionHistory", back_populates="well")
    documents = relationship("Document", back_populates="well")
    lessons_learned = relationship("LessonsLearned", back_populates="well")
    def __repr__(self): return f"<Well {self.well_id!r}>"


class ProductionHistory(Base):
    __tablename__ = "production_history"
    id = Column(Integer, primary_key=True, autoincrement=True)
    well_id = Column(Text, ForeignKey("wells.well_id"))
    date = Column(Date, nullable=False)
    oil_rate_bbl_day = Column(Float)
    water_cut_pct = Column(Float)
    gas_rate_mscf_day = Column(Float)
    bottomhole_pressure_psi = Column(Float)
    well = relationship("Well", back_populates="production_history")
    def __repr__(self): return f"<ProductionHistory well={self.well_id!r} date={self.date}>"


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
    well = relationship("Well", back_populates="documents")
    lessons_learned = relationship("LessonsLearned", back_populates="document")
    def __repr__(self): return f"<Document {self.doc_id!r} v{self.version}>"


class DroneFinding(Base):
    __tablename__ = "drone_findings"
    finding_id = Column(Integer, primary_key=True, autoincrement=True)
    well_or_asset_id = Column(Text)
    finding_type = Column(Text)
    confidence = Column(Float)
    image_ref = Column(Text)
    detected_at = Column(DateTime, default=datetime.utcnow)
    def __repr__(self): return f"<DroneFinding {self.finding_type!r} conf={self.confidence}>"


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
    def __repr__(self): return f"<AgentConfig {self.config_key!r}>"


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
    document = relationship("Document", back_populates="lessons_learned")
    well = relationship("Well", back_populates="lessons_learned")
    def __repr__(self): return f"<LessonsLearned {self.lesson_id} role={self.role_name!r}>"


# ─── Phase 6: Persistence Tables ──────────────────────────────────────────────

class Investigation(Base):
    """Persisted record of every completed Investigation Mode run."""
    __tablename__ = "investigations"
    investigation_id = Column(Integer, primary_key=True, autoincrement=True)
    role_name = Column(Text, nullable=False)
    username = Column(Text, nullable=False)
    well_id = Column(Text)
    question = Column(Text, nullable=False)
    answer_text = Column(Text)
    verdict = Column(Text)          # CONFIRMED / PLAUSIBLE / UNCERTAIN / CONTRADICTED
    confidence_score = Column(Float)
    model_used = Column(Text)
    steps_json = Column(JSON)       # full SSE step trace
    created_at = Column(DateTime, default=datetime.utcnow)
    __table_args__ = (Index("ix_investigations_username", "username"),)
    def __repr__(self): return f"<Investigation #{self.investigation_id} {self.verdict!r}>"


class ChatMessage(Base):
    """Persisted /ask chat history per user."""
    __tablename__ = "chat_messages"
    message_id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(Text, nullable=False)
    role_name = Column(Text, nullable=False)
    well_id = Column(Text)
    question = Column(Text, nullable=False)
    answer_text = Column(Text)
    verdict = Column(Text)
    model_used = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    __table_args__ = (Index("ix_chat_messages_username", "username"),)
    def __repr__(self): return f"<ChatMessage #{self.message_id} {self.username!r}>"


class AuditLog(Base):
    """Minimal compliance audit trail — logins, investigation triggers, ask queries."""
    __tablename__ = "audit_logs"
    log_id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(Text, nullable=False)
    action = Column(Text, nullable=False)  # LOGIN | INVESTIGATION_TRIGGER | ASK_QUERY | LOGOUT
    detail = Column(Text)                  # well_id, question snippet, IP, etc.
    created_at = Column(DateTime, default=datetime.utcnow)
    __table_args__ = (Index("ix_audit_logs_username", "username"),)
    def __repr__(self): return f"<AuditLog #{self.log_id} {self.action!r} {self.username!r}>"


class RefreshToken(Base):
    """Refresh token store for session renewal (30-day rolling window)."""
    __tablename__ = "refresh_tokens"
    token_id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(Text, nullable=False)
    token_hash = Column(Text, nullable=False, unique=True)
    expires_at = Column(DateTime, nullable=False)
    revoked = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    __table_args__ = (Index("ix_refresh_tokens_username", "username"),)
    def __repr__(self): return f"<RefreshToken #{self.token_id} {self.username!r} revoked={self.revoked}>"

class VaultFolder(Base):
    """User-created folders for Knowledge Vault."""
    __tablename__ = "vault_folders"
    folder_id = Column(Integer, primary_key=True, autoincrement=True)
    folder_name = Column(Text, nullable=False)
    parent_path = Column(Text, default="/")
    owner = Column(Text, nullable=False)
    icon_color = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    __table_args__ = (Index("ix_vault_folders_owner", "owner"),)
    def __repr__(self): return f"<VaultFolder {self.folder_name!r}>"
