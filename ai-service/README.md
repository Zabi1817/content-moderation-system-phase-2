# Intelligent Content Moderation AI Service (Python FastAPI)

This is the Python microservice responsible for classifying submitted text contents using trained scikit-learn models (TF-IDF vectorizer + classification model). It exposes a local HTTP API that the Node.js Express server calls synchronously.

## Prerequisites
- Python 3.9 or higher is recommended.
- Trained model files (in joblib/pickle `.pkl` format):
  - `best_model.pkl` (e.g., LogisticRegression, LinearSVC, etc.)
  - `tfidf.pkl` (TF-IDF Vectorizer)
  - `label_encoder.pkl` (Label encoder mapping predictions back to category strings if model predictions are numeric indices)

## Setup and Installation

### 1. Create a Virtual Environment
Navigate to the `ai-service` directory and initialize a Python virtual environment:

```bash
cd ai-service
python -m venv venv
```

Activate the virtual environment:
- **Windows (Command Prompt):**
  ```cmd
  venv\Scripts\activate.bat
  ```
- **Windows (PowerShell):**
  ```powershell
  .\venv\Scripts\Activate.ps1
  ```
- **macOS / Linux:**
  ```bash
  source venv/bin/activate
  ```

### 2. Install Dependencies
Ensure pip is upgraded, and install all required libraries:

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### 3. Setup Configuration
Create a `.env` file from the example template:

```bash
cp .env.example .env
```

### 4. Provide Trained Model Files
> [!IMPORTANT]
> The repository comes with empty placeholder `.pkl` files inside `app/models/` for development scaffolding. To run actual classifications, you **must copy** your own trained scikit-learn model files to the following exact paths:
> - `app/models/best_model.pkl`
> - `app/models/tfidf.pkl`
> - `app/models/label_encoder.pkl`

If no files are provided (or if they are the empty placeholders), the service will still launch, but `/health` will indicate `model_loaded: false` and the `/predict` endpoint will return a `503 Service Unavailable` status code.

## Running the Service

Start the FastAPI application in development mode (with auto-reload enabled):

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Or run it directly via python:

```bash
python app/main.py
```

## API Endpoints

### 1. Health Check
Checks if the microservice is operational and whether your trained machine learning model files loaded successfully.

- **Method**: `GET`
- **Path**: `/health`
- **Response**:
  ```json
  {
    "status": "ok",
    "model_loaded": true
  }
  ```

### 2. Moderation Prediction
Predicts the classification category of the input text content.

- **Method**: `POST`
- **Path**: `/predict`
- **Headers**: `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "text": "This is a sample post content to check."
  }
  ```
- **Success Response (200 OK)**:
  ```json
  {
    "prediction": "Safe",
    "confidence": 98.54,
    "class_probabilities": {
      "Safe": 98.54,
      "Offensive": 1.10,
      "Toxic": 0.20,
      "Hate Speech": 0.08,
      "Spam": 0.08
    }
  }
  ```
- **Error Response (503 Service Unavailable)**:
  Returned if models are not loaded.
  ```json
  {
    "detail": "Machine learning models are currently unavailable."
  }
  ```
