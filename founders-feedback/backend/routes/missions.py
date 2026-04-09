from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import TestMission

missions_bp = Blueprint("missions", __name__)


@missions_bp.get("/")
@jwt_required()
def list_missions():
    missions = TestMission.query.filter_by(status="active").all()
    return jsonify({"missions": [m.to_dict() for m in missions]})
