from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
import os

load_dotenv()


def create_app():
    app = Flask(__name__)

    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL")
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "dev-secret-change-in-prod")

    CORS(app, origins=os.getenv("FRONTEND_URL", "http://localhost:3000"))

    from extensions import db, jwt
    db.init_app(app)
    jwt.init_app(app)

    from routes.auth import auth_bp
    from routes.missions import missions_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(missions_bp, url_prefix="/api/missions")

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    with app.app_context():
        try:
            db.create_all()
        except Exception as e:
            print(f"[WARNING] DB init skipped: {e}")

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, port=5000)
