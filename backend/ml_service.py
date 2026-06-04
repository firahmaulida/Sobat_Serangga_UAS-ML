import json
import os
from pathlib import Path

import torch
import torchvision.transforms as transforms
from PIL import Image, UnidentifiedImageError
from torchvision.models import efficientnet_b3


class InsectClassifier:
    def __init__(self, model_path: str | None = None, labels_path: str | None = None):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model_path = Path(model_path or os.getenv("MODEL_PATH", "artifacts/best_model.pth"))
        self.labels_path = Path(labels_path or os.getenv("LABELS_PATH", "artifacts/labels.json"))

        self.class_names = self._load_class_names()
        self.model = self._build_model()
        self.model.eval()
        self.model.to(self.device)

        self.transform = transforms.Compose([
            transforms.Resize((300, 300)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ])

    def _load_class_names(self) -> list[str]:
        if self.labels_path.exists():
            labels_file = self.labels_path
        else:
            fallback = Path("artifacts/ex.json")
            if fallback.exists():
                labels_file = fallback
            else:
                raise FileNotFoundError(
                    "Tidak menemukan file label. Pastikan 'artifacts/labels.json' atau 'artifacts/ex.json' tersedia."
                )

        with open(labels_file, "r", encoding="utf-8") as f:
            data = json.load(f)

        if isinstance(data, dict) and "class_names" in data:
            class_names = data["class_names"]
        elif isinstance(data, list):
            class_names = data
        else:
            raise ValueError(
                f"Format file label tidak dikenali: {labels_file}. Harus berupa list atau dict dengan key 'class_names'."
            )

        if not class_names:
            raise ValueError("Daftar label kosong. Pastikan file label berisi nama kelas.")

        return class_names

    def _build_model(self) -> torch.nn.Module:
        model = efficientnet_b3(weights=None)
        num_ftrs = model.classifier[1].in_features
        model.classifier[1] = torch.nn.Linear(num_ftrs, len(self.class_names))
        return self._load_weights(model)

    def _load_weights(self, model: torch.nn.Module) -> torch.nn.Module:
        candidate_paths = [self.model_path, Path("artifacts/insect_classifier.pt"), Path("artifacts/model_torchscript.pt")]
        model_file = next((path for path in candidate_paths if path.exists()), None)

        if model_file is None:
            raise FileNotFoundError(
                "File model tidak ditemukan. Pastikan model .pth atau .pt ada di folder artifacts/."
            )

        try:
            checkpoint = torch.load(model_file, map_location=self.device, weights_only=False)
        except TypeError:
            checkpoint = torch.load(model_file, map_location=self.device)

        if isinstance(checkpoint, dict):
            if "state_dict" in checkpoint and isinstance(checkpoint["state_dict"], dict):
                state_dict = checkpoint["state_dict"]
            elif "model_state_dict" in checkpoint and isinstance(checkpoint["model_state_dict"], dict):
                state_dict = checkpoint["model_state_dict"]
            else:
                state_dict = checkpoint
            model.load_state_dict(state_dict)
            return model

        if isinstance(checkpoint, torch.nn.Module):
            return checkpoint.to(self.device)

        # TorchScript archive may still be loadable as a ScriptModule
        try:
            scripted_model = torch.jit.load(model_file, map_location=self.device)
            return scripted_model
        except Exception:
            pass

        raise ValueError(
            f"Format checkpoint tidak dikenal untuk file model: {model_file}."
        )

    def predict(self, image_file, topk: int = 3) -> dict:
        try:
            image = Image.open(image_file).convert("RGB")
        except UnidentifiedImageError as exc:
            raise ValueError("File yang diunggah bukan gambar valid.") from exc

        image_tensor = self.transform(image).unsqueeze(0).to(self.device)

        with torch.no_grad():
            outputs = self.model(image_tensor)
            probabilities = torch.softmax(outputs, dim=1)[0]
            top_probs, top_indices = torch.topk(probabilities, min(topk, probabilities.size(0)))

        predictions = [
            {
                "class": self.class_names[int(idx)],
                "prob": float(top_probs[i].item()),
            }
            for i, idx in enumerate(top_indices)
        ]

        return {
            "top_prediction": predictions[0]["class"],
            "predictions": predictions,
        }
