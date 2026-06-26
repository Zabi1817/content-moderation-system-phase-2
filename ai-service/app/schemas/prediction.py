from pydantic import BaseModel, Field
from typing import Dict

class PredictRequest(BaseModel):
    """
    Schema for the input text validation
    """
    text: str = Field(..., min_length=1, description="The content text to evaluate for moderation")

    class Config:
        schema_extra = {
            "example": {
                "text": "This is a test post that needs to be moderated by the model."
            }
        }

class PredictResponse(BaseModel):
    """
    Schema for the predicted classification details
    """
    prediction: str = Field(..., description="The predicted moderation category (e.g. Safe, Toxic)")
    confidence: float = Field(..., description="Percentage indicating prediction confidence")
    class_probabilities: Dict[str, float] = Field(..., description="Probability distribution across all target classes")

    class Config:
        schema_extra = {
            "example": {
                "prediction": "Safe",
                "confidence": 98.42,
                "class_probabilities": {
                    "Safe": 98.42,
                    "Offensive": 1.05,
                    "Toxic": 0.23,
                    "Hate Speech": 0.15,
                    "Spam": 0.15
                }
            }
        }
