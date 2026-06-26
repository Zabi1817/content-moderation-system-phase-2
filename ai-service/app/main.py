import os
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Load environment variables at startup
load_dotenv()

from app.schemas.prediction import PredictRequest, PredictResponse
from app.services import predictor
from app.services.predictor import ModelNotLoadedError

app = FastAPI(
    title="Intelligent Content Moderation AI Service",
    description="Python FastAPI service performing machine learning text predictions using scikit-learn.",
    version="1.0.0"
)

# CORS middleware to support communication between Node.js and FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins in development, restrict in production configuration
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    """
    Triggers model load sequence when FastAPI server starts.
    """
    predictor.load_models()

@app.get("/health")
def health_check():
    """
    Health check endpoint returning system status and model readiness.
    """
    return {
        "status": "ok",
        "model_loaded": predictor.models_loaded
    }

@app.post("/predict", response_model=PredictResponse)
def get_prediction(request: PredictRequest):
    """
    Executes machine learning prediction on submitted text content.
    Returns prediction classification, confidence, and class probabilities.
    """
    try:
        print(f"[TEMP LOG] FastAPI /predict received request.text: '{request.text}'")
        prediction_result = predictor.predict(request.text)
        print(f"[TEMP LOG] FastAPI prediction result: {prediction_result}")
        return prediction_result
    except ModelNotLoadedError as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference processing error: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn
    
    port = int(os.getenv("AI_SERVICE_PORT", 8000))
    print(f"Starting FastAPI AI Service on 0.0.0.0:{port}...")
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=True)
