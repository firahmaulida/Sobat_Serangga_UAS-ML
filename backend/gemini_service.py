import logging
import os
from google import genai
from google.genai import types


class GeminiExpert:
    def __init__(self, api_key: str):
        if not api_key:
            raise ValueError("GEMINI_API_KEY tidak ditemukan. Tetapkan API key di .env atau environment variable.")

        self.client = genai.Client(api_key=api_key)
        self.model_id = "gemini-2.5-flash"

    def get_insect_info(self, insect_name: str) -> str:
        prompt = (
            f"""
Berdasarkan hasil identifikasi gambar, serangga ini adalah **{insect_name}**.

Tolong berikan informasi detail dalam format Markdown dengan susunan berikut:
- Nama Ilmiah:
- Nama Umum:
- Genus:
- Famili:
- Habitat:
- Fun Fact:

Jangan berikan penjelasan teknis tentang model AI. Jawaban harus langsung, singkat, dan mudah dibaca.
"""
        )

        config = types.GenerateContentConfig(
            temperature=0.4,
            top_p=0.95,
        )

        response = None
        last_error = None
        for attempt in range(2):
            try:
                response = self.client.models.generate_content(
                    model=self.model_id,
                    contents=prompt,
                    config=config,
                )
                break
            except Exception as exc:
                last_error = exc
                logging.warning("Gemini API gagal pada percobaan %s: %s", attempt + 1, exc)

        if response is None:
            logging.exception("Gemini API error terakhir")
            raise RuntimeError(
                f"Gemini API error: {last_error}"
            ) from last_error

        if getattr(response, "text", None):
            return response.text.strip()

        if getattr(response, "candidates", None):
            candidate = response.candidates[0]
            if getattr(candidate, "content", None) and getattr(candidate.content, "text", None):
                return candidate.content.text.strip()
            parts = getattr(candidate.content, "parts", None)
            if parts:
                return "".join(getattr(part, "text", "") or "" for part in parts).strip()

        return (
            f"Informasi tentang {insect_name} berhasil diminta, tetapi jawaban dari Gemini belum tersedia." 
        )
