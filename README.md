# Intelligent Content Moderation System — Phase 1 Backend

This is the complete, production-ready Phase 1 backend for the **Intelligent Content Moderation System**. It consists of a Node.js Express API Gateway and a nested Python FastAPI AI service.

---

## 1. Project Overview & Architecture

The system provides real-time content checking using machine learning model analysis. When a user submits content, the Express.js server calls the FastAPI service, aggregates the ML results, applies status checks, saves data to MongoDB, and returns a unified response to the client.

```
                           +----------------------------------------+
                           |                Client                  |
                           +-------------------+--------------------+
                                               |
                                               | POST /api/content/submit
                                               v
                           +-------------------+--------------------+
                           |             Express.js                 |
                           |            (Port 5000)                 |
                           +--------+-----------------------+-------+
                                    |                       |
                                    | Writes DB             | POST /predict
                                    | records               | (Timeout 10s)
                                    v                       v
                           +--------+----------+   +--------+-------+
                           |     MongoDB       |   | FastAPI AI Svc |
                           |  (Mongoose)       |   |  (Port 8000)   |
                           +-------------------+   +----------------+
```

---

## 2. Prerequisites
- **Node.js**: v18.0.0 or higher
- **Python**: v3.9 or higher
- **MongoDB**: A running local MongoDB instance (`mongodb://localhost:27017`) or a MongoDB Atlas URI connection string.

---

## 3. Installation Steps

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
   Open the `.env` file and set the custom variables (like `MONGO_URI` and `JWT_SECRET`).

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

## 4. Copying Trained ML Models

> [!IMPORTANT]
> The repository includes text-based placeholder model files inside `ai-service/app/models/`. You must replace these placeholders with your trained scikit-learn models serialized using `joblib` before starting the FastAPI prediction engine:
>
> 1. Copy your trained scikit-learn Classifier model to: `ai-service/app/models/best_model.pkl`
> 2. Copy your fitted TF-IDF Vectorizer model to: `ai-service/app/models/tfidf.pkl`
> 3. Copy your fitted LabelEncoder model to: `ai-service/app/models/label_encoder.pkl`

---

## 5. Running the Application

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

## 6. Environment Variables Reference

### Root `.env` (Node.js Express)
| Variable | Description | Default |
| :--- | :--- | :--- |
| `NODE_ENV` | Run context (development or production) | `development` |
| `PORT` | Local port number the Express server listens on | `5000` |
| `MONGO_URI` | MongoDB Connection URI | `mongodb://localhost:27017/content_moderation_db` |
| `JWT_SECRET` | Secret token string used to sign JWT signatures | `replace_with_a_long_random_secret` |
| `JWT_EXPIRES_IN` | Duration before issued JWTs expire | `1d` |
| `AI_SERVICE_URL` | Base URL of the FastAPI moderation microservice | `http://localhost:8000` |
| `AI_SERVICE_TIMEOUT_MS` | API request timeout limit for prediction queries | `10000` |
| `RATE_LIMIT_WINDOW_MS` | Duration window for incoming rate limits | `900000` (15 mins) |
| `RATE_LIMIT_MAX_REQUESTS` | Allowed requests per IP within the window duration | `100` |

### `ai-service/.env` (FastAPI)
| Variable | Description | Default |
| :--- | :--- | :--- |
| `AI_SERVICE_PORT` | Port number python runs on | `8000` |
| `MODEL_DIR` | Relative location folder of the serialized ML files | `app/models` |
| `CONFIDENCE_DECIMALS` | Rounded float decimal digits returned | `2` |

---

## 7. API Endpoint Reference Table

| Method | Path | Auth Required | Role Allowed | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | No | All | Self-registers a new moderator user |
| `POST` | `/api/auth/login` | No | All | Logs in a user, returns authorization token |
| `POST` | `/api/content/submit` | Yes | Admin, Moderator | Submits text content for AI check and logs result |
| `GET` | `/api/content` | Yes | Admin, Moderator | Lists paginated content submissions, filtered by status |
| `GET` | `/api/content/:id` | Yes | Admin, Moderator | Retrieves details of a specific content submission |
| `PATCH`| `/api/content/:id/status`| Yes | Admin Only | Manually overrides content status & logs notes |
| `GET` | `/api/moderation/results`| Yes | Admin, Moderator | Retrieves paginated and filtered ML predictions |

---

## 8. Importing and Using Postman Collection
1. Find the Postman collection file inside the project directory: [postman/ContentModerationSystem.postman_collection.json](file:///c:/Users/mdzab/OneDrive/Desktop/content-moderation-system/postman/ContentModerationSystem.postman_collection.json)
2. Open Postman, click **Import**, select this JSON file, and import it into your workspace.
3. The collection is configured with default variables:
   - `{{baseUrl}}`: `http://localhost:5000/api`
   - `{{authToken}}`: Extracted automatically on successful login.
4. Run the **Login** request first to populate `{{authToken}}` in your collection context.

---

## 9. API Swagger Documentation
Once the Express server starts, access the Swagger UI directly in your browser:
* **Swagger UI URL**: [http://localhost:5000/api-docs](http://localhost:5000/api-docs)

It provides interactive execution, request validation schemes, and structured JSON outputs for all route configurations.

---

## 10. Known Limitations
- **Model Loading Dependancy**: The machine learning classifications (prediction class mapping, confidence thresholds) depend entirely on the presence of user-trained serialized `.pkl` models under the models folder. If dummy placeholders remain in place, predict request operations will fail with a `503 Service Unavailable` warning.
- **Configurable Auto-Flagging**: The thresholds for auto-flagging (confidence >= 70% for Hate Speech / Toxic categories) are hardcoded business rules inside `contentController.js`. If you wish to adapt or optimize these criteria, you must modify the decision logic block inside the controller.
