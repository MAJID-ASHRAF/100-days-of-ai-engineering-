from extensions import db
from datetime import datetime
import enum


class RoleEnum(str, enum.Enum):
    founder = "founder"
    tester = "tester"


class MissionStatusEnum(str, enum.Enum):
    draft = "draft"
    active = "active"
    closed = "closed"


class ApplicationStatusEnum(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.Enum(RoleEnum), nullable=False)
    industry = db.Column(db.String(100))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    missions = db.relationship(
        "TestMission", backref="founder", lazy=True, foreign_keys="TestMission.founder_id"
    )
    applications = db.relationship(
        "Application", backref="tester", lazy=True, foreign_keys="Application.tester_id"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "role": self.role.value,
            "industry": self.industry,
            "created_at": self.created_at.isoformat(),
        }


class TestMission(db.Model):
    __tablename__ = "test_missions"

    id = db.Column(db.Integer, primary_key=True)
    founder_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text)
    bounty_per_tester = db.Column(db.Numeric(10, 2), nullable=False)
    total_slots = db.Column(db.Integer, nullable=False)
    status = db.Column(db.Enum(MissionStatusEnum), default=MissionStatusEnum.draft)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    applications = db.relationship("Application", backref="mission", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "founder_id": self.founder_id,
            "title": self.title,
            "description": self.description,
            "bounty_per_tester": str(self.bounty_per_tester),
            "total_slots": self.total_slots,
            "status": self.status.value,
            "created_at": self.created_at.isoformat(),
        }


class Application(db.Model):
    __tablename__ = "applications"

    id = db.Column(db.Integer, primary_key=True)
    mission_id = db.Column(db.Integer, db.ForeignKey("test_missions.id"), nullable=False)
    tester_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    status = db.Column(db.Enum(ApplicationStatusEnum), default=ApplicationStatusEnum.pending)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "mission_id": self.mission_id,
            "tester_id": self.tester_id,
            "status": self.status.value,
            "created_at": self.created_at.isoformat(),
        }
