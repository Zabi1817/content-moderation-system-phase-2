# Intelligent Content Moderation System

The **Intelligent Content Moderation System** is an enterprise-grade, real-time content vetting and administrative moderation platform. It integrates a Node.js Express API Gateway/Backend with a Python FastAPI Machine Learning microservice. The platform automates content filtering via a trained classification model (verdict categories: Safe, Offensive, Toxic, Hate Speech, Spam), calculates multi-factored severity scores and risk levels, matches submissions against customizable active keyword lists, triggers automated alerts, and compiles dashboard trends. Human moderators and administrators can review flagged content (approve, reject, or escalate), analyze violator metrics, and download formatted Excel-compatible CSV summary reports. The system also supports localized database notifications and automatic, failure-isolated SMTP email delivery.

---

## 1. System Architecture

```
                            +-----------------------------------------------+
                            |                    Client                     |
                            +-----------------------+-----------------------+
                                                    |
                                                    | POST /api/content/submit
                                                    v
                            +-----------------------+-----------------------+
                            |                  Express.js                   |
                            |                 (Port 5000)                   |
                            +----+------------------+------------------+----+
                                 |                  |                  |
                       Writes DB |                  | POST /predict    | SMTP
                       records   |                  | (Timeout 10s)    | (Optional)
                                 v                  v                  v
                            +----+----+    +--------+--------+    +----+----+
                            | MongoDB |    | FastAPI AI Svc  |    |  Email  |
                            | (Atlas) |    |  (Port 8000)    |    | Service |
                            +---------+    +-----------------+    +---------+
```

---

## 2. Complete Features List

### Phase 1: Real-Time Moderation Foundation
- **JWT-Based Authentication**: Secure registration and login flows with role enforcement (moderators/admins) and request rate limiting.
- **Microservices-Based Checking**: Synchronous communication between the Express API Gateway and the Python FastAPI AI service with failure-fallback logic (saved as `pending` when the AI service is offline).
- **Machine Learning Analysis**: Real-time category prediction (Safe, Offensive, Toxic, Hate Speech, Spam) and confidence probability mapping using trained SVM models.
- **Auto-Flagging Decision Rules**: Automatic redirection of flagged content to the administrative queue if the prediction is Toxic/Hate Speech with confidence >= 70%.

### Phase 2: Administrative Review, Analytics & Notifications
- **Advanced Severity Scoring**: Dynamic scoring (0-100) based on AI confidence, prediction weight, match scores from active blacklisted keyword lists, and historical repeat-offender weights.
- **Risk Level Profiling**: Mapping of severity scores into risk levels (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) with automatic flagging for `HIGH`/`CRITICAL` content.
- **Administrative Auditing Queue**: Dedicated endpoints for human reviewers to retrieve flagged content, view manual history, and `approve`, `reject`, or `escalate` submissions.
- **Audit Logging & Violation Tracking**: Auto-increments user violation counters, updates account risk scores, and logs all reviewer notes in `ReviewLog` entries.
- **Analytics Dashboards**: Performs performant aggregate statistics, chronological trend buckets (daily, weekly, monthly) with calculation of detection rates, category distributions, and top violators.
- **CSV Summary Reports**: Compiles administrative reports filtering by custom date ranges, calculating moderation accuracy and average review times, downloadable directly as sectioned CSV attachments.
- **Notification & Email Alert System**: Triggers database notifications and optional SMTP email alerts for high-risk content alerts, escalated reviews, and moderator action decisions.

---

## 3. Prerequisites
- **Node.js**: v18.0.0 or higher
- **Python**: v3.9 or higher
- **MongoDB**: A running local MongoDB instance (`mongodb://localhost:27017`) or a MongoDB Atlas connection string.
- **SMTP Server (Optional)**: Needed if email notification functionality (`EMAIL_ENABLED=true`) is activated.

---

## 4. Installation Steps

### Clone the repository
Ensure you are in the workspace root directory: `content-moderation-system/`.

### Node.js Express Backend
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create environment configuration:
   ```bash
   cp .env.example .env
   ```
   Open the `.env` file and set your custom variables (like `MONGO_URI` and `JWT_SECRET`).

### Python FastAPI AI Service
1. Navigate to the `ai-service` folder:
   ```bash
   cd ai-service
   ```
2. Set up virtual environment:
   ```bash
   python -m venv venv
   ```
3. Activate the environment:
   - **Windows (PowerShell)**:
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   - **Windows (Command Prompt)**:
     ```cmd
     venv\Scripts\activate.bat
     ```
   - **macOS / Linux**:
     ```bash
     source venv/bin/activate
     ```
4. Install requirements:
   ```bash
   pip install -r requirements.txt
   ```
5. Create environment configuration:
   ```bash
   cp .env.example .env
   ```

---

## 5. Copying Trained ML Models

> [!IMPORTANT]
> The repository includes text-based placeholder model files inside `ai-service/app/models/`. You must replace these placeholders with your trained scikit-learn models serialized using `joblib` before starting the FastAPI prediction engine:
>
> 1. Copy your trained scikit-learn Classifier model to: `ai-service/app/models/best_model.pkl`
> 2. Copy your fitted TF-IDF Vectorizer model to: `ai-service/app/models/tfidf.pkl`
> 3. Copy your fitted LabelEncoder model to: `ai-service/app/models/label_encoder.pkl`

---

## 6. Running the Application

### Terminal 1: Run the Express Backend
From the root workspace directory, run:
```bash
npm run dev
```
The server will boot on port `5000` (or `PORT` specified in `.env`).

### Terminal 2: Run the FastAPI AI Service
Navigate to the `ai-service` folder, activate the virtual environment, and run:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
The service will start on port `8000` (or `AI_SERVICE_PORT` specified in `.env`).

---

## 7. Environment Variables Reference

### Root `.env` (Node.js Express Backend)
| Variable | Description | Required / Optional | Default |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Environment run context | Optional | `development` |
| `PORT` | Local port number the Express server listens on | Optional | `5000` |
| `MONGO_URI` | MongoDB Connection URI | **Required** | `mongodb://localhost:27017/content_moderation_db` |
| `JWT_SECRET` | Secret token string used to sign JWT signatures | **Required** | `replace_with_a_long_random_secret` |
| `JWT_EXPIRES_IN` | Duration before issued JWTs expire | Optional | `1d` |
| `AI_SERVICE_URL` | Base URL of the FastAPI moderation microservice | **Required** | `http://localhost:8000` |
| `AI_SERVICE_TIMEOUT_MS` | API request timeout limit for prediction queries | Optional | `10000` |
| `RATE_LIMIT_WINDOW_MS` | Duration window for incoming rate limits | Optional | `900000` (15 mins) |
| `RATE_LIMIT_MAX_REQUESTS`| Allowed requests per IP within the window duration | Optional | `100` |
| `EMAIL_ENABLED` | Toggle optional SMTP email notification delivery | Optional | `false` |
| `EMAIL_HOST` | Host address of SMTP email service provider | Required if enabled| `smtp.mailtrap.io` |
| `EMAIL_PORT` | Port number of SMTP email service provider | Optional | `2525` (or `587`) |
| `EMAIL_USER` | Authenticated username for the SMTP service | Required if enabled| `your_smtp_username` |
| `EMAIL_PASSWORD` | Authenticated password for the SMTP service | Required if enabled| `your_smtp_password` |
| `EMAIL_FROM` | Origin sender email display address | Optional | `noreply@moderation.com` |

### `ai-service/.env` (FastAPI AI Service)
| Variable | Description | Required / Optional | Default |
| :--- | :--- | :--- | :--- |
| `AI_SERVICE_PORT` | Port number python runs on | Optional | `8000` |
| `MODEL_DIR` | Relative location folder of the serialized ML files | Optional | `app/models` |
| `CONFIDENCE_DECIMALS` | Rounded float decimal digits returned | Optional | `2` |

---

## 8. API Endpoint Reference Table

| Method | Path | Auth Required | Role Allowed | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | | | | |
| `POST` | `/api/auth/register` | No | All | Self-registers a new moderator user |
| `POST` | `/api/auth/login` | No | All | Logs in a user, returns JWT authorization token |
| **Content** | | | | |
| `POST` | `/api/content/submit` | Yes | Admin, Moderator | Submits text content for AI verification and metrics logging |
| `GET` | `/api/content` | Yes | Admin, Moderator | Lists paginated content submissions, filtered by status |
| `GET` | `/api/content/:id` | Yes | Admin, Moderator | Retrieves details of a specific content submission |
| `PATCH`| `/api/content/:id/status`| Yes | Admin Only | Manually overrides content status & logs audit review |
| **Moderation Review** | | | | |
| `GET` | `/api/moderation/results`| Yes | Admin, Moderator | Retrieves paginated and filtered ML predictions |
| `GET` | `/api/moderation/flagged`| Yes | Admin, Moderator | Lists paginated content containing a status of `flagged` |
| `GET` | `/api/moderation/history`| Yes | Admin, Moderator | Lists paginated manual review logs (`reviewedBy !== null`) |
| `PATCH`| `/api/moderation/:id/approve`| Yes | Admin, Moderator | Approves flagged content, resolving the flagged state |
| `PATCH`| `/api/moderation/:id/reject`| Yes | Admin, Moderator | Rejects flagged content, resolving the flagged state |
| `PATCH`| `/api/moderation/:id/escalate`| Yes | Admin, Moderator | Escalates flagged content, prompting an escalated flag |
| **Analytics** | | | | |
| `GET` | `/api/analytics/dashboard`| Yes | Admin, Moderator | Retrieves counts summary, avg confidence, common prediction |
| `GET` | `/api/analytics/trends` | Yes | Admin, Moderator | Retrieves time-bucketed counts & detection rate trends |
| `GET` | `/api/analytics/categories`| Yes | Admin, Moderator | Retrieves prediction category distribution percentages |
| `GET` | `/api/analytics/users` | Yes | Admin, Moderator | Retrieves top violators, repeat offenders, and active users |
| **Reports** | | | | |
| `GET` | `/api/reports/summary` | Yes | Admin Only | Compiles report in JSON format or triggers CSV download |
| **Notifications** | | | | |
| `GET` | `/api/notifications` | Yes | All Roles | Lists paginated notifications of the logged-in user |
| `PATCH`| `/api/notifications/read-all`| Yes | All Roles | Bulk marks all unread notifications of the user as read |
| `PATCH`| `/api/notifications/:id/read`| Yes | All Roles | Marks a single notification belonging to the user as read |

---

## 9. Review Workflow

1. **Submission**: An authenticated client submits a text payload to the `/api/content/submit` endpoint.
2. **AI Vetting**: The Express backend sends the payload to the FastAPI service. The service executes classification predictions (Safe, Offensive, Toxic, Hate Speech, Spam) and confidence scores.
3. **Keyword Check**: The backend evaluates matches against active blacklisted terms in the database, yielding a `keywordScore`.
4. **Calculated Severity**: The system aggregates AI confidence, prediction weight coefficients, keyword match hits, and submitter historical repeat-offender scores to calculate a unified `severityScore` (0-100) and `riskLevel` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
5. **Decision Logic**:
   - Submissions with predictions of Hate Speech/Toxic (confidence >= 70%) or with a risk level of `HIGH`/`CRITICAL` are auto-flagged (status `flagged`).
   - Safe predictions without elevated risk are auto-approved (status `approved`).
   - Other borderline predictions are logged as `pending`.
6. **Automated Alerting**: If content is auto-flagged with `HIGH`/`CRITICAL` risk, the system automatically creates a `HIGH_RISK_DETECTION` database notification for all administrators and triggers an optional alert email.
7. **Human Audit**: A moderator or administrator reviews the audit queue. They call:
   - `/api/moderation/:id/approve` (reverts status to `approved`, resolves flags, and notifies the submitter).
   - `/api/moderation/:id/reject` (marks status as `rejected`, logs reasons, resolves flags, and notifies the submitter).
   - `/api/moderation/:id/escalate` (marks status as `escalated`, flags the content for senior administrative look, increments user violation counts, and creates an `ESCALATED_REVIEW` notification for administrators).

---

## 10. Analytics & Reporting

### Analytics Endpoints
- `/api/analytics/dashboard`: Returns counts of content states (approved, rejected, escalated, pending, flagged), the overall average AI confidence percentage, and the most common prediction category.
- `/api/analytics/trends`: Returns time-bucketed counts and detection rate trends. The grouping interval can be toggled using query parameter `period` (`daily`, `weekly`, or `monthly`) with lookback filtering via `days` (default 30).
- `/api/analytics/categories`: Returns counts and percentages for all 5 prediction categories (Safe, Offensive, Toxic, Hate Speech, Spam), ensuring zero-count classes are preserved in the response.
- `/api/analytics/users`: Returns listings of `topViolators` (ranked by violation counts), `repeatOffenders` (users with >= 2 violations), and `mostActiveUsers` (ranked by submission counts).

### Exporting Reports
Administrators can request reports via the `/api/reports/summary` endpoint.
- **JSON format (default)**: `GET /api/reports/summary?format=json` returning structured metrics.
- **CSV download**: `GET /api/reports/summary?format=csv`. The backend returns a raw file response with `Content-Type: text/csv` and a file name headers attachment trigger. It flattens metrics, violation frequencies, high-risk user listings, and active escalations into a structured, double-newline-separated CSV sheet.
- **Date Filtering**: Use query parameters `startDate` and `endDate` (e.g. `?startDate=2026-06-01&endDate=2026-06-30`) to limit content stats compilation to specific ranges.

---

## 11. Importing and Using Postman Collection
1. Find the Postman collection file inside the project directory: [postman/ContentModerationSystem.postman_collection.json](file:///c:/Users/mdzab/OneDrive/Desktop/content-moderation-system/postman/ContentModerationSystem.postman_collection.json).
2. Open Postman, click **Import**, select this JSON file, and import it into your workspace.
3. The collection is configured with default variables:
   - `{{baseUrl}}`: `http://localhost:5000/api`
   - `{{authToken}}`: Extracted automatically on successful login.
4. Run the **Login** request first to populate `{{authToken}}` in your collection context.
5. Explore the organized request directories: `Auth`, `Content`, `Moderation Review`, `Analytics`, `Reports`, and `Notifications`.

---

## 12. API Swagger Documentation
Once the Express server starts, access the Swagger UI directly in your browser:
* **Swagger UI URL**: [http://localhost:5000/api-docs](http://localhost:5000/api-docs)

It provides interactive execution, request validation schemes, and structured JSON outputs for all route configurations.

---

## 13. Deployment Setup
For step-by-step setup guides on deploying the Node.js Express API and FastAPI microservice to cloud hosting providers like Render, Railway, or AWS, refer to the [DEPLOYMENT.md](file:///c:/Users/mdzab/OneDrive/Desktop/content-moderation-system/DEPLOYMENT.md) documentation file.

---

## 14. Known Limitations
- **Model Loading Dependency**: The machine learning classifications (prediction class mapping, confidence thresholds) depend entirely on the presence of user-trained serialized `.pkl` models under the models folder. If dummy placeholders remain in place, predict request operations will fail with a `530 Service Unavailable` warning.
- **Configurable Weights and Keywords**: The thresholds for auto-flagging and advanced severity scoring weights are defined as configurable business logic variables. The initial blacklisted words seeded during backend startup are basic examples and should be expanded with custom lists to meet production-level filtering requirements.
- **SMTP Dependency Safety**: The email delivery feature fails gracefully. If `EMAIL_ENABLED=false` or variables are missing, notifications are logged into the database, and operations continue without breaking client requests or throwing SMTP exceptions.
