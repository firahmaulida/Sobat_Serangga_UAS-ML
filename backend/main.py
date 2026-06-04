import logging
import os

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from ml_service import InsectClassifier
from gemini_service import GeminiExpert

load_dotenv()

app = FastAPI(
    title="Insect Identification API",
    description="Backend service untuk identifikasi serangga dan insight Gemini AI.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = os.getenv("MODEL_PATH", "artifacts/insect_classifier.pt")
LABELS_PATH = os.getenv("LABELS_PATH", "artifacts/labels.json")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

try:
    classifier = InsectClassifier(model_path=MODEL_PATH, labels_path=LABELS_PATH)
except Exception as exc:
    logging.error("Gagal memuat model klasifikasi: %s", exc)
    classifier = None

try:
    gemini_expert = GeminiExpert(api_key=GEMINI_API_KEY)
except Exception as exc:
    logging.error("Gagal menginisialisasi GeminiExpert: %s", exc)
    gemini_expert = None


@app.post("/analyze")
@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File harus berupa gambar")

    if classifier is None:
        raise HTTPException(status_code=500, detail="Model klasifikasi belum siap. Periksa konfigurasi backend.")

    try:
        prediction = classifier.predict(file.file)
        top_prediction = prediction["top_prediction"]
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    except Exception as exc:
        logging.exception("Error saat inferensi gambar:")
        raise HTTPException(status_code=500, detail="Terjadi kesalahan saat memproses gambar.")

    if gemini_expert is None:
        ai_insight = (
            f"**{top_prediction}** berhasil diidentifikasi, tetapi layanan Gemini AI belum tersedia saat ini. "
            "Silakan isi GEMINI_API_KEY di .env dan restart backend."
        )
    else:
        try:
            ai_insight = gemini_expert.get_insect_info(top_prediction)
        except Exception as exc:
            logging.warning("Gemini API limit atau error: %s", exc)
            ai_insight = (
                f"**{top_prediction}** berhasil diidentifikasi. Namun saat ini Gemini AI sedang terlalu sibuk atau tidak merespons. "
                "Silakan coba lagi beberapa saat kemudian untuk mendapatkan detail taksonomi, habitat, dan fun fact."
            )

    return {
        **prediction,
        "ai_insight": ai_insight,
    }
