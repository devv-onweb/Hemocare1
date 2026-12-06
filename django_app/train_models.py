"""Standalone training script for Hemocare Machine Learning models.

Trains:
1. Model A: Blood Donor Eligibility Classifier (RandomForestClassifier)
2. Model B: Symptom Intent Classifier (TF-IDF + LogisticRegression Pipeline)

Run from D:\\Dev_apps\\DEV_D\\hemocare\\django_app\\:
    python train_models.py
"""

from pathlib import Path
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

BASE_DIR = Path(__file__).resolve().parent
DATASETS_DIR = BASE_DIR / "datasets"
ML_MODELS_DIR = BASE_DIR / "ml_models"


def train_blood_eligibility_model() -> Path:
    """Train and persist RandomForest model for blood donor eligibility."""
    print("=" * 70)
    print("MODEL A: BLOOD DONOR ELIGIBILITY CLASSIFIER")
    print("=" * 70)

    csv_path = DATASETS_DIR / "blood_donation.csv"
    df = pd.read_csv(csv_path)
    print("Columns:", df.columns.tolist())
    print("Shape:", df.shape)

    features = ["Age", "Weight_kg", "Hemoglobin_g_dL", "Total_Donations"]
    target = "Eligible_for_Donation"

    df_clean = df.dropna(subset=features + [target]).copy()
    print("Cleaned shape after dropna:", df_clean.shape)
    print("Target unique values:", df_clean[target].unique().tolist())

    X = df_clean[features]
    y = df_clean[target]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"Model A Accuracy: {acc:.4f} ({acc * 100:.2f}%)")
    print("Model A Classification Report:")
    print(classification_report(y_test, y_pred, zero_division=0))

    out_path = ML_MODELS_DIR / "blood_eligibility_model.pkl"
    joblib.dump(model, out_path)
    print(f"Saved Model A to: {out_path}")
    return out_path


def train_symptom_intent_model() -> Path:
    """Train and persist TF-IDF + LogisticRegression pipeline for symptom intent."""
    print("=" * 70)
    print("MODEL B: SYMPTOM INTENT CLASSIFIER")
    print("=" * 70)

    csv_path = DATASETS_DIR / "symptom2disease.csv"
    df = pd.read_csv(csv_path)
    print(df.shape, df.columns.tolist())

    df = df.dropna(subset=["label", "text"])
    df["label"] = df["label"].astype(str).str.strip()
    df["text"] = df["text"].astype(str).str.strip()
    df = df.drop_duplicates(subset=["text", "label"])

    print("classes:", df["label"].nunique(), "rows after dedupe:", len(df))

    X_train, X_test, y_train, y_test = train_test_split(
        df["text"], df["label"], test_size=0.2, random_state=42, stratify=df["label"]
    )

    pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(max_features=5000, ngram_range=(1, 2), sublinear_tf=True)),
        ("clf", LogisticRegression(max_iter=2000, random_state=42, C=10.0)),
    ])
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print("accuracy:", acc)
    print(classification_report(y_test, y_pred, zero_division=0))
    print("confusion_matrix:")
    print(confusion_matrix(y_test, y_pred))

    out_path = ML_MODELS_DIR / "symptom_intent_model.pkl"
    joblib.dump(pipeline, out_path)
    print(f"Saved Model B to: {out_path}")
    return out_path


def main() -> None:
    if not DATASETS_DIR.is_dir():
        raise FileNotFoundError(f"Datasets folder not found: {DATASETS_DIR}")
    if not ML_MODELS_DIR.is_dir():
        raise FileNotFoundError(f"ml_models folder not found: {ML_MODELS_DIR}")

    train_blood_eligibility_model()
    train_symptom_intent_model()
    print("=" * 70)
    print("ALL ML MODELS TRAINED AND SAVED SUCCESSFULLY.")
    print("=" * 70)


if __name__ == "__main__":
    main()
