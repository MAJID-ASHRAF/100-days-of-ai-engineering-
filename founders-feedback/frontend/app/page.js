export default function Home() {
  return (
    <main className="min-h-screen bg-gray-950 text-gray-100 py-16 px-4">
      <article className="max-w-2xl mx-auto space-y-10">

        {/* Header */}
        <header className="space-y-3">
          <p className="text-sm text-indigo-400 font-mono">Day 2 — April 9, 2026</p>
          <h1 className="text-3xl font-bold text-white">The Flask backend — how it works</h1>
          <div className="text-sm text-gray-500 space-y-1">
            <p><span className="text-gray-400">What I built:</span> Setup Flask app</p>
          </div>
        </header>

        <hr className="border-gray-800" />

        {/* Section 1 */}
        <Section title="1. The problem Flask solves">
          <p>Flask is a micro web framework. Its job is simple:</p>
          <Code code="HTTP Request comes in → your Python function runs → HTTP Response goes back out" />
          <p>That's it. Everything else (database, auth, CORS) is a plugin you attach.</p>
        </Section>

        {/* Section 2 */}
        <Section title="2. extensions.py — why it exists">
          <Code code={`db = SQLAlchemy()
jwt = JWTManager()`} />
          <p>
            These are created <strong className="text-white">without an app</strong>. They're empty shells.
          </p>
          <p>
            The problem they solve: if <mono>app.py</mono> creates <mono>db</mono>, and <mono>models.py</mono> imports <mono>db</mono> from <mono>app.py</mono>, and <mono>app.py</mono> imports models — you get a circular import and Python crashes.
          </p>
          <p>
            <strong className="text-white">Solution:</strong> create <mono>db</mono> and <mono>jwt</mono> in a neutral file that nobody else imports from. Then attach them to the app later.
          </p>
        </Section>

        {/* Section 3 */}
        <Section title="3. app.py — the factory pattern">
          <Code code={`def create_app():
    app = Flask(__name__)
    ...
    return app`} />
          <p>
            Instead of <mono>app = Flask(__name__)</mono> at the top level, we wrap it in a function. This is called the <strong className="text-white">Application Factory pattern</strong>.
          </p>
          <p>Why? So you can call <mono>create_app()</mono> multiple times with different configs — once for production, once for testing.</p>
          <p className="text-white font-medium pt-2">Step by step inside the factory:</p>
          <Code code={`# 1. Tell Flask where Postgres is
app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL")

# 2. Tell JWT what secret to sign tokens with
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")

# 3. Allow the React frontend to call this API
CORS(app, origins="http://localhost:3000")

# 4. Connect the empty db/jwt shells to this real app
db.init_app(app)
jwt.init_app(app)

# 5. Register route groups (explained below)
app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(missions_bp, url_prefix="/api/missions")

# 6. Create all DB tables if they don't exist
with app.app_context():
    db.create_all()`} />
          <p>
            <mono>app_context()</mono> is important — SQLAlchemy needs to know <em>which</em> app it's working with. The <mono>with</mono> block activates that context temporarily.
          </p>
        </Section>

        {/* Section 4 */}
        <Section title="4. models.py — Python classes = database tables">
          <p>SQLAlchemy maps Python classes to Postgres tables. You never write SQL manually.</p>
          <Code code={`class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.Enum(RoleEnum), nullable=False)`} />
          <p><mono>db.Column(...)</mono> = one column in the table. The arguments are the constraints:</p>
          <ul className="list-disc list-inside text-gray-300 space-y-1 pl-2">
            <li><mono>primary_key=True</mono> → auto-incrementing ID</li>
            <li><mono>unique=True</mono> → Postgres enforces no duplicates</li>
            <li><mono>nullable=False</mono> → Postgres rejects NULL</li>
          </ul>
          <p className="text-white font-medium pt-2">Enums:</p>
          <Code code={`class RoleEnum(str, enum.Enum):
    founder = "founder"
    tester = "tester"`} />
          <p>Postgres will reject any value not in this list. It's a database-level constraint, not just app-level.</p>
          <p className="text-white font-medium pt-2">Relationships:</p>
          <Code code={`# On User:
missions = db.relationship("TestMission", backref="founder", ...)

# On TestMission:
founder_id = db.Column(db.Integer, db.ForeignKey("users.id"))`} />
          <p>
            <mono>ForeignKey</mono> is the actual DB constraint. <mono>relationship</mono> is the Python shortcut that lets you do <mono>user.missions</mono> instead of writing a JOIN query.
          </p>
          <p>
            <mono>backref="founder"</mono> means on a <mono>TestMission</mono> object, you can do <mono>mission.founder</mono> to get back the <mono>User</mono>. It creates the reverse link for free.
          </p>
        </Section>

        {/* Section 5 */}
        <Section title="5. routes/auth.py — Blueprints">
          <p>A <strong className="text-white">Blueprint</strong> is a group of routes you can register on an app. Think of it like a mini-app.</p>
          <Code code={`auth_bp = Blueprint("auth", __name__)

@auth_bp.post("/register")   # POST /api/auth/register  (prefix added in app.py)
def register():
    ...`} />
          <p>
            The <mono>/api/auth</mono> prefix comes from <mono>app.register_blueprint(auth_bp, url_prefix="/api/auth")</mono> in app.py. The blueprint only knows <mono>/register</mono> — the prefix is applied when you mount it.
          </p>
          <p className="text-white font-medium pt-2">Register flow, line by line:</p>
          <Code code={`data = request.get_json()          # parse JSON body from the HTTP request

# Validate required fields are present
for field in ("email", "password", "role"):
    if not data.get(field):
        return jsonify({"error": ...}), 400   # 400 = bad request

# Check email not already taken
if User.query.filter_by(email=data["email"]).first():
    return jsonify({"error": "email already registered"}), 409  # 409 = conflict

# Create the user — NEVER store raw passwords
user = User(
    password_hash=generate_password_hash(data["password"]),  # bcrypt hash
    ...
)
db.session.add(user)    # stage the INSERT
db.session.commit()     # actually write to Postgres

# Issue a JWT token
token = create_access_token(identity=str(user.id))
return jsonify({"token": token, "user": user.to_dict()}), 201  # 201 = created`} />
          <p className="text-white font-medium pt-2">Login flow is the reverse:</p>
          <Code code={`user = User.query.filter_by(email=email).first()
if not user or not check_password_hash(user.password_hash, password):
    return jsonify({"error": "invalid credentials"}), 401  # 401 = unauthorized`} />
          <p>
            <mono>check_password_hash</mono> hashes the incoming password and compares it to the stored hash. The raw password is never stored or compared directly.
          </p>
        </Section>

        {/* Section 6 */}
        <Section title="6. routes/missions.py — Protected routes">
          <Code code={`@missions_bp.get("/")
@jwt_required()           # ← this decorator does the work
def list_missions():
    ...`} />
          <p>
            <mono>@jwt_required()</mono> intercepts the request before your function runs. It expects:
          </p>
          <Code code="Authorization: Bearer <token>" />
          <p>in the request headers. If the token is missing, expired, or invalid — Flask returns 401 automatically and your function never runs.</p>
          <p>Inside a protected route you can do:</p>
          <Code code="user_id = get_jwt_identity()  # returns the string you passed to create_access_token()" />
        </Section>

        {/* Request lifecycle */}
        <Section title="The full request lifecycle">
          <Code code={`POST /api/auth/login
        ↓
Flask receives it
        ↓
CORS middleware checks: is Origin: http://localhost:3000 allowed? Yes → continue
        ↓
Blueprint router matches /api/auth → /login → login() function
        ↓
login() reads JSON body, queries Postgres via SQLAlchemy, checks password hash
        ↓
create_access_token() signs a JWT with your secret key
        ↓
jsonify() serializes dict → JSON string
        ↓
Flask sends HTTP 200 response with JSON body`} />
        </Section>

        {/* Key concepts table */}
        <Section title="Key concepts to remember">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left border-b border-gray-800">
                  <th className="pb-2 pr-8 text-gray-500 font-medium">Concept</th>
                  <th className="pb-2 text-gray-500 font-medium">What it is</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50">
                {[
                  ["db = SQLAlchemy()", "Empty shell, attached to app later"],
                  ["db.Model", "Turns a Python class into a DB table"],
                  ["db.session.add/commit", "Stage + write to Postgres"],
                  ["Blueprint", "Group of routes, mounted with a prefix"],
                  ["@jwt_required()", "Decorator that blocks unauthenticated requests"],
                  ["generate_password_hash", "One-way bcrypt hash — never store raw passwords"],
                  ["app_context()", "Required scope for any DB operation"],
                ].map(([concept, desc]) => (
                  <tr key={concept}>
                    <td className="py-2.5 pr-8">
                      <code className="text-indigo-300 text-xs">{concept}</code>
                    </td>
                    <td className="py-2.5 text-gray-400 text-sm">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <footer className="pt-4 border-t border-gray-800 text-sm text-gray-600 font-mono text-center">
          Day 2 · Founders Feedback · 100 Days / Clearfly
        </footer>

      </article>
    </main>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <div className="space-y-3 text-gray-300 leading-relaxed">{children}</div>
    </section>
  );
}

function Code({ code }) {
  return (
    <pre className="bg-gray-900 border border-gray-800 rounded-lg p-4 overflow-x-auto text-sm">
      <code className="text-gray-300 font-mono leading-relaxed whitespace-pre">{code}</code>
    </pre>
  );
}

function mono({ children }) {
  return <code className="text-indigo-300 text-sm bg-gray-900 px-1.5 py-0.5 rounded">{children}</code>;
}
