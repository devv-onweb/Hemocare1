from pathlib import Path
import threading
import joblib
import pandas as pd
from django.conf import settings

BLOOD_MODEL = None
SYMPTOM_MODEL = None
_LOAD_ATTEMPTED = False
_LOAD_LOCK = threading.Lock()

BLOOD_FEATURES = ['Age', 'Weight_kg', 'Hemoglobin_g_dL', 'Total_Donations']


def _ensure_loaded():
    """Lazy, thread-safe loader for persisted scikit-learn models."""
    global BLOOD_MODEL, SYMPTOM_MODEL, _LOAD_ATTEMPTED
    if _LOAD_ATTEMPTED:
        return
    with _LOAD_LOCK:
        if _LOAD_ATTEMPTED:
            return
        base_path = Path(settings.BASE_DIR) / 'ml_models'
        blood_path = base_path / 'blood_eligibility_model.pkl'
        symptom_path = base_path / 'symptom_intent_model.pkl'

        try:
            BLOOD_MODEL = joblib.load(blood_path)
            print("[ml_engine] loaded blood_eligibility_model.pkl")
        except Exception as exc:
            BLOOD_MODEL = None
            print(f"[ml_engine] FAILED to load blood_eligibility_model.pkl: {exc}")

        try:
            SYMPTOM_MODEL = joblib.load(symptom_path)
            print("[ml_engine] loaded symptom_intent_model.pkl")
        except Exception as exc:
            SYMPTOM_MODEL = None
            print(f"[ml_engine] FAILED to load symptom_intent_model.pkl: {exc}")

        _LOAD_ATTEMPTED = True


def load_models():
    """Public wrapper to trigger lazy loading of ML models."""
    _ensure_loaded()


def predict_blood_eligibility(age, weight, hemoglobin, total_donations):
    """Predict donor eligibility ('Yes'/'No') and confidence score."""
    _ensure_loaded()
    if BLOOD_MODEL is None:
        return (None, None)

    features = pd.DataFrame(
        [[age, weight, hemoglobin, total_donations]],
        columns=BLOOD_FEATURES,
    )
    prediction = BLOOD_MODEL.predict(features)[0]
    try:
        confidence = BLOOD_MODEL.predict_proba(features).max()
    except Exception:
        confidence = None

    return (prediction, float(confidence) if confidence is not None else None)


def predict_symptom_intent(text):
    """Predict medical condition category and confidence from symptom text."""
    _ensure_loaded()
    if SYMPTOM_MODEL is None or not text:
        return (None, None)

    prediction = SYMPTOM_MODEL.predict([text])[0]
    try:
        confidence = SYMPTOM_MODEL.predict_proba([text]).max()
    except Exception:
        confidence = None

    return (prediction, float(confidence) if confidence is not None else None)
