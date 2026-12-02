# Multimodal Parkinson's Disease Detection System

**Timeline:** June 2026  
**Author:** Avijeet Sahoo ([GitHub](https://github.com/AvijeetSahoo-04))  
**Tech Stack:** Python, FastAPI, TensorFlow / Keras (MobileNetV2 CNN), Scikit-Learn (Random Forest), Librosa, OpenCV, MongoDB, React.js (Vite), Recharts, Axios

A full-stack clinical screening platform that combines **acoustic voice biomarker analysis** and **spiral/wave handwriting image classification** through a weighted multimodal fusion engine to detect early motor indicators of Parkinson's disease, complete with role-based patient/doctor authentication, longitudinal screening analytics, and **MongoDB** persistence.

---

## System Architecture

```text
┌──────────────────────────────┐      ┌──────────────────────────────────┐
│     Voice Recording (.wav)   │      │ Handwriting Drawing (Spiral/Wave)│
└──────────────┬───────────────┘      └────────────────┬─────────────────┘
               │                                       │
               ▼                                       ▼
┌──────────────────────────────┐      ┌──────────────────────────────────┐
│ Acoustic Feature Extraction  │      │ Image Preprocessing & MobileNetV2│
│ (`utils/voice_features.py`)  │      │ (`utils/preprocess.py`)          │
└──────────────┬───────────────┘      └────────────────┬─────────────────┘
               │                                       │
               ▼                                       ▼
  [Random Forest Classifier]              [Fine-Tuned CNN Classifier]
      (`voice_model.pkl`)               (`handwriting_model_final.h5`)
               │                                       │
               └───────────────────┬───────────────────┘
                                   ▼
         [Weighted Multimodal Fusion (`0.4 * Voice + 0.6 * Handwriting`)]
                                   │
                                   ▼
            [FastAPI REST Backend (`backend/app.py`)] ──► MongoDB (`parkinson_db`)
                                   │
                                   ▼
         [React + Vite Dashboard (`frontend/`)] ──► Screening Result & Charts
```

---

## Key Features

* **Dual-Modality Clinical Screening (`/predict`):** Evaluates both biomedical vocal features (jitter, shimmer, HNR, RPDE, DFA, PPE) using a scaled **Random Forest** classifier and micrographia/tremor patterns in spiral/wave drawings using a **MobileNetV2 CNN**.
* **Weighted Multimodal Fusion (`utils/fusion.py`, `Final_Fusion_predict.py`):** Combines independent modality probabilities (`0.4 * voice_prob + 0.6 * handwriting_prob`) to generate a unified diagnostic classification and confidence score.
* **Role-Based Patient & Doctor Portal (`/api/register`, `/api/login`):** Implements secure `bcrypt` password hashing, validation rules, and separate patient/doctor workflows backed by **MongoDB** (`backend/setup_db.py`).
* **Longitudinal Test Tracking & Analytics (`/api/tests/{patient_id}`):** Persists screening history per patient in MongoDB and visualizes diagnostic trends in the React dashboard using **Recharts**.
* **Full-Stack React + FastAPI Architecture:** Vite dev server proxies `/api` and `/predict` requests directly to FastAPI (`http://127.0.0.1:8000`) with built-in OpenAPI/Swagger documentation at `/docs`.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/register` | Registers a new patient account with validated `bcrypt`-hashed credentials |
| `POST` | `/api/login` | Authenticates patient or doctor accounts and returns session profile metadata |
| `GET` | `/api/patients` | Retrieves registered patient records (excluding sensitive password hashes) |
| `GET` | `/api/patient/{patient_id}` | Fetches profile details for a specific patient |
| `GET` | `/api/tests/{patient_id}` | Returns chronological screening history for a given patient |
| `POST` | `/predict` | Accepts multipart handwriting image + voice `.wav` file, runs multimodal fusion inference, and logs results to MongoDB |

---

## My Contributions

* Engineered the **FastAPI backend service (`backend/app.py`)** including multipart audio/image ingestion, multimodal inference orchestration, CORS middleware, and REST API endpoints.
* Implemented **authentication and MongoDB persistence (`backend/setup_db.py`)** using Pydantic request validation, `bcrypt` password hashing, and structured collections (`patients`, `doctors`, `tests`).
* Integrated the **multimodal fusion inference pipeline (`Final_Fusion_predict.py`)** combining acoustic Random Forest predictions (`train_model_voice.py`) with MobileNetV2 handwriting CNN predictions (`train_model.py`).
* Built and connected the **React + Vite clinical dashboard (`frontend/`)** with Axios API integration, Recharts data visualization, and portable relative paths across all training and inference modules.

---

## Repository Structure

```text
Multimodal-Parkinsons-Detection/
├── backend/
│   ├── app.py                     # FastAPI server, auth routes & multimodal /predict endpoint
│   └── setup_db.py                # MongoDB collection initializer & sample doctor seeder
├── frontend/
│   ├── src/                       # React components, pages & dashboard views
│   ├── index.html                 # Vite HTML entry point
│   ├── package.json               # React, Recharts, Lucide & Axios dependencies
│   └── vite.config.js             # Vite dev server & FastAPI proxy config
├── utils/
│   ├── preprocess.py              # Handwriting image preprocessing pipeline
│   ├── voice_features.py          # Acoustic biomarker feature extraction
│   └── fusion.py                  # Multimodal score thresholding & classification logic
├── models/
│   ├── handwriting_model_final.h5 # Trained MobileNetV2 handwriting CNN weights
│   ├── voice_model.pkl            # Trained Random Forest acoustic classifier
│   ├── voice_scaler.pkl           # Fitted StandardScaler for acoustic features
│   └── fusion_model.h5            # Neural multimodal fusion weights
├── data/
│   ├── Parkinson_voice_data/      # UCI Parkinson's acoustic dataset (`parkinsons.data`)
│   ├── HandPD/                    # Spiral & Meander HandPD feature CSVs
│   └── samples/                   # Sample test inputs for quick verification
├── uploads/                       # Runtime upload directory (.gitkeep tracked)
├── screenshots/                   # Frontend UI, prediction output & Swagger captures
├── train_model.py                 # MobileNetV2 handwriting CNN training script
├── train_model_voice.py           # Random Forest acoustic model training script
├── train_fusion_model.py          # Neural fusion layer training script
├── Final_Fusion_predict.py        # Standalone multimodal fusion evaluation script
├── requirements.txt               # Python dependencies
├── .env.example                   # Environment variable template
├── .gitignore
└── README.md
```

---

## Local Setup & Execution

### 1. Clone the Repository
```bash
git clone https://github.com/AvijeetSahoo-04/Multimodal-Parkinsons-Detection.git
cd Multimodal-Parkinsons-Detection
```

### 2. Backend Setup (FastAPI + MongoDB)
```powershell
# Windows PowerShell
python -m venv venv
.env\Scripts\Activate.ps1

pip install -r requirements.txt
cp .env.example .env
python backend/setup_db.py
```
*(Ensure MongoDB is running locally on `mongodb://localhost:27017/` or set `MONGO_URI` in `.env`.)*

Start the FastAPI backend server:
```bash
uvicorn backend.app:app --reload
```
The API and interactive Swagger documentation will be available at `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup (React + Vite)
Open a second terminal inside `frontend/`:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser to access the screening dashboard.

---

## Disclaimer

This software is developed strictly for academic research and educational screening purposes and is not a certified medical diagnostic device.
