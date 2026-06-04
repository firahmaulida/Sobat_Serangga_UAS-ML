# 🐛 SobatSerangga

### Sistem Identifikasi Serangga Berbasis Deep Learning

> Aplikasi web full-stack untuk klasifikasi 118 spesies serangga secara otomatis menggunakan EfficientNet-B3 yang dilatih pada 112.683 gambar, dilengkapi penjelasan berbasis Gemini AI.

---

## 📋 Daftar Isi

- [Tentang Proyek](#tentang-proyek)
- [Arsitektur Sistem](#arsitektur-sistem)
- [Struktur Repositori](#struktur-repositori)
- [Model Machine Learning](#model-machine-learning)
- [Backend (FastAPI)](#backend-fastapi)
- [Frontend (Next.js)](#frontend-nextjs)
- [Cara Menjalankan](#cara-menjalankan)
- [Hasil Pelatihan](#hasil-pelatihan)
- [Dataset](#dataset)

---

## Tentang Proyek

SobatSerangga adalah aplikasi identifikasi serangga yang memungkinkan pengguna mengunggah foto serangga dan mendapatkan hasil klasifikasi spesies secara instan. Sistem menggabungkan model deep learning berbasis EfficientNet-B3 dengan layanan Gemini AI untuk memberikan informasi taksonomi yang kaya dan mudah dipahami.

**Kemampuan utama:**

- Mengklasifikasikan 118 spesies serangga dari foto
- Menampilkan probabilitas top-5 prediksi
- Menghasilkan penjelasan ilmiah via Gemini AI dengan mekanisme fallback berlapis
- Antarmuka web yang responsif dan intuitif

---

## Arsitektur Sistem

```
[Pengguna] → [Next.js Frontend]
                    ↓
             [FastAPI Backend]
            ↙              ↘
   [EfficientNet-B3]   [Gemini AI API]
   (TorchScript .pt)   (Fallback bertingkat)
```

**Stack teknologi:**

| Komponen          | Teknologi                 |
| ----------------- | ------------------------- |
| Model ML          | EfficientNet-B3 + PyTorch |
| Format Inferensi  | TorchScript (`.pt`)       |
| Backend API       | FastAPI (Python)          |
| Frontend          | Next.js (React)           |
| AI Penjelasan     | Google Gemini AI          |
| Platform Training | Kaggle (GPU T4 x2)        |

---

## Struktur Repositori

```
sobatserangga/
├── notebook/
│   └── uas-ml.ipynb              # Pipeline training lengkap
├── backend/
│   ├── main.py                   # FastAPI app & endpoint inferensi
│   ├── model/
│   │   └── insect_classifier.pt  # Model TorchScript (hasil training)
│   └── requirements.txt
├── frontend/
│   ├── pages/
│   ├── components/
│   └── package.json
└── README.md
```

---

## Model Machine Learning

### Dataset

| Subset    | Jumlah File | Valid (setelah validasi) |
| --------- | ----------- | ------------------------ |
| Training  | 90.115      | **90.109**               |
| Validasi  | 11.215      | **11.213**               |
| Test      | 11.363      | **11.361**               |
| **Total** | **112.693** | **112.683**              |

- **Jumlah kelas:** 118 spesies serangga
- **Sumber:** [Kaggle — Insect Dataset](https://www.kaggle.com/)
- Gambar rusak dideteksi otomatis saat inisialisasi dataset via `img.verify()` (Pillow)

### Arsitektur Model

```
EfficientNet-B3 (pre-trained ImageNet)
        ↓
  [Backbone dibekukan — Phase 1]
        ↓
  Linear(in_features → 512)
        ↓
      SiLU()
        ↓
  Dropout(p=0.4) → Dropout(p=0.3)
        ↓
  Linear(512 → 118)   ← output 118 kelas
```

### Konfigurasi Training

| Parameter               | Phase 1 (Frozen)  | Phase 2 (Fine-tuning) |
| ----------------------- | ----------------- | --------------------- |
| Epoch                   | 5                 | 12                    |
| Learning Rate           | `1e-3`            | `5e-5`                |
| Optimizer               | Adam              | Adam                  |
| Scheduler               | CosineAnnealingLR | CosineAnnealingLR     |
| Early Stopping patience | 3                 | 4                     |
| Backbone                | ❄️ Dibekukan      | 🔥 Dilatih penuh      |

**Parameter tetap:**

- `IMG_SIZE = 300`
- `BATCH_SIZE = 32`
- `NUM_WORKERS = 2`
- Label Smoothing: `0.1`
- Augmentasi: 7 transformasi (Resize → RandomCrop → Flip → ColorJitter → Rotation → Normalize)

### Pipeline Augmentasi (Training)

```python
transforms.Compose([
    transforms.Resize((IMG_SIZE + 20, IMG_SIZE + 20)),
    transforms.RandomCrop(IMG_SIZE),
    transforms.RandomHorizontalFlip(),
    transforms.ColorJitter(brightness=0.3, contrast=0.3, saturation=0.3),
    transforms.RandomRotation(15),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])
```

### Hasil Evaluasi

| Metrik                  | Nilai                |
| ----------------------- | -------------------- |
| **Train Accuracy**      | 84,37%               |
| **Validation Accuracy** | 82,45%               |
| **Test Accuracy**       | **82,42%**           |
| Train Loss (akhir)      | 1,3614               |
| Val Loss (terbaik)      | 1,4071               |
| Best Epoch              | Phase 2, Epoch ke-11 |

### Export Model

Model diekspor ke format TorchScript untuk inferensi produksi:

```python
IMG_SIZE = 300
TORCHSCRIPT_PATH = '/kaggle/working/insect_classifier.pt'

model_cpu      = model.cpu().eval()
example_input  = torch.rand(1, 3, IMG_SIZE, IMG_SIZE)
traced_model   = torch.jit.trace(model_cpu, example_input)
TORCHSCRIPT_PATH = '/kaggle/working/insect_classifier.pt'
torch.jit.save(traced_model, TORCHSCRIPT_PATH)
```

---

## Backend (FastAPI)

### Menjalankan Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Endpoint Utama

| Method | Endpoint   | Deskripsi                                      |
| ------ | ---------- | ---------------------------------------------- |
| `POST` | `/predict` | Upload gambar → hasil klasifikasi + penjelasan |
| `GET`  | `/health`  | Status server                                  |
| `GET`  | `/classes` | Daftar 118 kelas yang didukung                 |

### Contoh Request

```bash
curl -X POST "http://localhost:8000/predict" \
     -F "file=@foto_serangga.jpg"
```

### Contoh Response

```json
{
  "prediction": "Apis mellifera",
  "confidence": 0.923,
  "top5": [
    {"class": "Apis mellifera", "probability": 0.923},
    {"class": "Apis dorsata",   "probability": 0.041},
    ...
  ],
  "explanation": "Apis mellifera atau lebah madu Eropa adalah..."
}
```

---

## Frontend (Next.js)

### Menjalankan Frontend

```bash
cd frontend
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

### Fitur UI

- Upload gambar via drag-and-drop atau file picker
- Pratinjau gambar sebelum dikirim
- Tampilan hasil prediksi dengan confidence bar top-5
- Panel penjelasan ilmiah dari Gemini AI
- Responsif untuk desktop dan mobile

---

## Cara Menjalankan (Lengkap)

### Prasyarat

- Python ≥ 3.9
- Node.js ≥ 18
- File model `insect_classifier.pt` (dari hasil training notebook)

### 1. Clone repositori

```bash
git clone https://github.com/username/sobatserangga.git
cd sobatserangga
```

### 2. Jalankan backend

```bash
cd backend
pip install -r requirements.txt

# Letakkan file model di:
# backend/model/insect_classifier.pt

uvicorn main:app --reload
```

### 3. Jalankan frontend

```bash
cd frontend
npm install
npm run dev
```

### 4. Buka di browser

```
http://localhost:3000
```

---

## Dataset

Dataset bersumber dari Kaggle dan mencakup 118 kelas spesies serangga dari berbagai ordo. Validasi integritas gambar dilakukan otomatis saat loading menggunakan kelas `InsectDataset` — gambar yang rusak secara otomatis dilewati tanpa menghentikan proses training.

Distribusi kelas tidak seimbang (_class imbalance_); kelas dengan sampel terbanyak memiliki jauh lebih banyak gambar dibanding kelas dengan sampel sedikit. Hal ini menjadi salah satu area pengembangan ke depan.

---

## Lisensi

Proyek ini dibuat untuk keperluan tugas akhir mata kuliah Machine Learning.

---

<p align="center">Dibuat dengan ❤️ — SobatSerangga 2025</p>
