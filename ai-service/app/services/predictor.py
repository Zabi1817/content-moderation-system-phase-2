import os
import joblib
import numpy as np

# Load configuration from environment variables
CONFIDENCE_DECIMALS = int(os.getenv("CONFIDENCE_DECIMALS", "2"))
MODEL_DIR = os.getenv("MODEL_DIR", "app/models")

# Define global variables for model artifacts
best_model = None
tfidf = None
label_encoder = None
models_loaded = False

class ModelNotLoadedError(Exception):
    """
    Raised when prediction is requested but ML models are not fully loaded.
    """
    pass

def load_models():
    """
    Attempts to load best_model.pkl, tfidf.pkl, and label_encoder.pkl from MODEL_DIR.
    Sets models_loaded to True if all files load successfully, else prints exception and returns False.
    """
    global best_model, tfidf, label_encoder, models_loaded
    
    model_path = os.path.join(MODEL_DIR, "best_model.pkl")
    tfidf_path = os.path.join(MODEL_DIR, "tfidf.pkl")
    le_path = os.path.join(MODEL_DIR, "label_encoder.pkl")
    
    print(f"Loading ML models from directory: {MODEL_DIR}")
    
    try:
        # Check if the files exist
        if not (os.path.exists(model_path) and os.path.exists(tfidf_path) and os.path.exists(le_path)):
            print(f"Error: Model files do not exist under path '{MODEL_DIR}'. Ensure model binaries are present.")
            models_loaded = False
            return False

        # Load models
        best_model = joblib.load(model_path)
        tfidf = joblib.load(tfidf_path)
        label_encoder = joblib.load(le_path)
        
        models_loaded = True
        print("All machine learning models loaded successfully.")
        return True
    except Exception as e:
        print(f"Failed to load machine learning model binaries on startup: {str(e)}")
        models_loaded = False
        return False

def predict(text: str) -> dict:
    """
    Moderates text input using the loaded scikit-learn models.
    """
    global best_model, tfidf, label_encoder, models_loaded
    
    if not models_loaded or best_model is None or tfidf is None:
        raise ModelNotLoadedError("Machine learning models are currently unavailable.")

    # 1. Transform text via TF-IDF vectorizer
    X_tfidf = tfidf.transform([text])

    print("=" * 80)
    print("INPUT:", text)
    print("NON-ZERO FEATURES:", X_tfidf.nnz)
    print("FEATURE SHAPE:", X_tfidf.shape)

    y_pred = best_model.predict(X_tfidf)[0]
    y_probs = best_model.predict_proba(X_tfidf)[0]

    print("MODEL CLASSES:", best_model.classes_)
    print("RAW PROBABILITIES:", y_probs)
    print("PREDICTION:", y_pred)
    print("=" * 80)

    classes = best_model.classes_

    # 4. Decodes prediction labels if the model returns numeric indexes instead of categories
    is_numeric_classes = isinstance(classes[0], (int, np.integer, float, np.floating))
    
    if is_numeric_classes:
        if label_encoder is None:
            raise ModelNotLoadedError("Numeric prediction output requires a label_encoder binary, which is missing.")
        prediction = str(label_encoder.inverse_transform([y_pred])[0])
    else:
        prediction = str(y_pred)

    # 5. Calculate class probabilities percentages map
    class_probabilities = {}
    for idx, c in enumerate(classes):
        if is_numeric_classes:
            class_name = str(label_encoder.inverse_transform([c])[0])
        else:
            class_name = str(c)
        # Convert score to percentage format, e.g. 0.8543 -> 85.43
        percentage = round(float(y_probs[idx]) * 100, CONFIDENCE_DECIMALS)
        class_probabilities[class_name] = percentage

    # 6. Extract confidence percentage of the selected category
    predicted_idx = list(classes).index(y_pred)
    confidence = round(float(y_probs[predicted_idx]) * 100, CONFIDENCE_DECIMALS)

    return {
        "prediction": prediction,
        "confidence": confidence,
        "class_probabilities": class_probabilities
    }
