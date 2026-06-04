"use client";

import { useState, useCallback, useEffect } from "react";
import ResultCard from "@/components/ResultCard";

type Page = "identifikasi" | "panduan";

interface HistoryEntry {
  id: string;
  timestamp: Date;
  preview: string;
  result: {
    top_prediction: string;
    predictions: { class: string; prob: number }[];
    ai_insight: string;
  };
}

export default function Home() {
  const [activePage, setActivePage] = useState<Page>("identifikasi");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [dragOver, setDragOver] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("sobat-dark");
    if (saved === "true") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleDark = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("sobat-dark", String(next));
    document.documentElement.classList.toggle("dark", next);
  };

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) handleFile(e.target.files[0]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
  };

  const analyzeImage = async () => {
    if (!image) return;
    setLoading(true);
    setResult(null);
    const formData = new FormData();
    formData.append("file", image);
    try {
      const response = await fetch("http://localhost:8000/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.detail || "Terjadi kesalahan pada server");
      setResult(data);
      if (preview) {
        setHistory((prev) =>
          [
            {
              id: Date.now().toString(),
              timestamp: new Date(),
              preview,
              result: data,
            },
            ...prev,
          ].slice(0, 8),
        );
      }
    } catch (error: any) {
      alert(error.message || "Gagal menghubungi server.");
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = (entry: HistoryEntry) => {
    setPreview(entry.preview);
    setResult(entry.result);
    setActivePage("identifikasi");
  };

  const reset = () => {
    setImage(null);
    setPreview(null);
    setResult(null);
  };
  const fmt = (d: Date) =>
    d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

  // ── Nav items config ──
  const navItems: { id: Page; label: string; icon: React.ReactNode }[] = [
    {
      id: "identifikasi",
      label: "Identifikasi",
      icon: (
        <svg
          className="nav-icon"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      ),
    },
    {
      id: "panduan",
      label: "Panduan",
      icon: (
        <svg
          className="nav-icon"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="layout">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="logo-area">
          <div className="logo-bug">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <ellipse
                cx="12"
                cy="14"
                rx="5"
                ry="6"
                fill="white"
                fillOpacity="0.9"
              />
              <circle cx="12" cy="8" r="3.5" fill="white" fillOpacity="0.9" />
              <line
                x1="7"
                y1="11"
                x2="3"
                y2="8"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <line
                x1="7"
                y1="13.5"
                x2="2"
                y2="13.5"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <line
                x1="17"
                y1="11"
                x2="21"
                y2="8"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <line
                x1="17"
                y1="13.5"
                x2="22"
                y2="13.5"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="logo-text">
            Sobat<span>Serangga</span>
          </div>
          <div className="logo-tagline">
            Identifikasi serangga
            <br />
            berbasis AI &amp; Machine Learning
          </div>
        </div>

        <div className="nav-label">Menu</div>
        {navItems.map((item) => (
          <div
            key={item.id}
            className={`nav-item ${activePage === item.id ? "active" : ""}`}
            onClick={() => setActivePage(item.id)}
          >
            {item.icon}
            {item.label}
          </div>
        ))}

        {history.length > 0 && (
          <>
            <div className="nav-label">Riwayat</div>
            {history.map((entry) => (
              <div
                key={entry.id}
                className="hist-entry"
                onClick={() => loadHistory(entry)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={entry.preview} alt="" className="hist-thumb-sm" />
                <div style={{ minWidth: 0 }}>
                  <div className="hist-name-sm">
                    {entry.result.top_prediction.replace(/_/g, " ")}
                  </div>
                  <div className="hist-time-sm">
                    {fmt(entry.timestamp)} ·{" "}
                    {(entry.result.predictions[0]?.prob * 100).toFixed(0)}%
                  </div>
                </div>
              </div>
            ))}
          </>
        )}

        <div className="sidebar-bottom">
          <button className="dark-toggle" onClick={toggleDark}>
            <svg
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              {darkMode ? (
                <>
                  <circle cx="12" cy="12" r="5" />
                  <path
                    strokeLinecap="round"
                    d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
                  />
                </>
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                />
              )}
            </svg>
            {darkMode ? "Mode Terang" : "Mode Gelap"}
            <div className={`toggle-pill ${darkMode ? "on" : ""}`}>
              <div className="toggle-dot" />
            </div>
          </button>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main className="main-content">
        {/* ═══════════════ HALAMAN IDENTIFIKASI ═══════════════ */}
        {activePage === "identifikasi" && (
          <>
            <div className="page-header">
              <div>
                <div className="page-title">Identifikasi Serangga</div>
                <div className="page-subtitle">
                  Upload foto serangga, biarkan AI bekerja
                </div>
              </div>
              {history.length > 0 && (
                <div className="stats-pill">
                  <svg
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                  {history.length} analisis
                </div>
              )}
            </div>

            <div className="upload-card">
              <label
                className={`upload-zone ${dragOver ? "drag" : ""}`}
                style={preview ? { height: "260px" } : {}}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
              >
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={preview}
                    alt="Preview"
                    style={{
                      height: "100%",
                      width: "100%",
                      objectFit: "contain",
                      padding: "8px",
                      borderRadius: "10px",
                    }}
                  />
                ) : (
                  <>
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 14,
                        background: "var(--acbg2)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <svg
                        width="24"
                        height="24"
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth="1.8"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <p
                        style={{
                          fontSize: 14,
                          fontWeight: 600,
                          color: "var(--text1)",
                        }}
                      >
                        Seret foto ke sini, atau{" "}
                        <span style={{ color: "var(--accent)" }}>
                          klik untuk pilih
                        </span>
                      </p>
                      <p
                        style={{
                          fontSize: 11,
                          color: "var(--muted)",
                          marginTop: 4,
                        }}
                      >
                        PNG, JPG, JPEG · Maksimal 5MB
                      </p>
                    </div>
                  </>
                )}
                <input
                  type="file"
                  style={{ display: "none" }}
                  accept="image/*"
                  onChange={handleImageChange}
                />
              </label>

              <div className="upload-actions">
                {preview && (
                  <button className="btn-ghost" onClick={reset}>
                    <svg
                      width="13"
                      height="13"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                    Hapus
                  </button>
                )}
                <button
                  className="btn-primary"
                  onClick={analyzeImage}
                  disabled={!image || loading}
                >
                  {loading ? (
                    <>
                      <svg
                        style={{ animation: "spin 1s linear infinite" }}
                        width="15"
                        height="15"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="rgba(255,255,255,0.3)"
                          strokeWidth="4"
                        />
                        <path
                          fill="white"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                      Sedang Menganalisis...
                    </>
                  ) : (
                    <>
                      <svg
                        width="15"
                        height="15"
                        fill="none"
                        stroke="white"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                      </svg>
                      Mulai Identifikasi
                    </>
                  )}
                </button>
              </div>
            </div>

            {loading && (
              <div
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
                className="fade-up"
              >
                <div className="result-grid">
                  <div className="stat-box">
                    <div
                      className="skeleton"
                      style={{ height: 14, width: "60%", marginBottom: 10 }}
                    />
                    <div
                      className="skeleton"
                      style={{ height: 32, width: "80%" }}
                    />
                  </div>
                  <div className="stat-box">
                    <div
                      className="skeleton"
                      style={{ height: 14, width: "60%", marginBottom: 10 }}
                    />
                    <div
                      className="skeleton"
                      style={{ height: 32, width: "80%" }}
                    />
                  </div>
                </div>
                <div className="prob-card">
                  <div
                    className="skeleton"
                    style={{ height: 12, width: "30%", marginBottom: 14 }}
                  />
                  {[90, 60, 30].map((w, i) => (
                    <div key={i} style={{ marginBottom: 10 }}>
                      <div
                        className="skeleton"
                        style={{ height: 10, width: `${w}%`, marginBottom: 6 }}
                      />
                      <div className="skeleton" style={{ height: 8 }} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result && !loading && (
              <ResultCard result={result} imagePreview={preview} />
            )}

            {!result && !loading && (
              <div style={{ textAlign: "center", padding: "40px 20px" }}>
                <svg
                  width="48"
                  height="48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  viewBox="0 0 24 24"
                  style={{
                    margin: "0 auto 12px",
                    opacity: 0.25,
                    color: "var(--muted)",
                  }}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <p
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "var(--text2)",
                  }}
                >
                  Belum ada foto dipilih
                </p>
                <p
                  style={{ fontSize: 12, marginTop: 4, color: "var(--muted)" }}
                >
                  Upload foto serangga untuk memulai identifikasi
                </p>
              </div>
            )}
          </>
        )}

        {/* ═══════════════ HALAMAN PANDUAN ═══════════════ */}
        {activePage === "panduan" && (
          <>
            <div className="page-header">
              <div>
                <div className="page-title">Panduan Penggunaan</div>
                <div className="page-subtitle">
                  Cara menggunakan SobatSerangga dengan benar
                </div>
              </div>
            </div>

            {/* Langkah-langkah */}
            <div
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
              className="fade-up"
            >
              {/* Steps */}
              {[
                {
                  step: "01",
                  title: "Siapkan Foto Serangga",
                  desc: "Ambil foto serangga dengan pencahayaan yang cukup. Pastikan serangga terlihat jelas dan tidak buram. Foto close-up akan memberikan hasil identifikasi yang lebih akurat.",
                  tips: [
                    "Gunakan pencahayaan alami (sinar matahari)",
                    "Pastikan kamera fokus pada serangga",
                    "Hindari latar belakang yang terlalu ramai",
                  ],
                },
                {
                  step: "02",
                  title: "Upload Foto",
                  desc: "Klik area upload atau seret foto langsung ke kotak upload. Format yang didukung adalah PNG, JPG, dan JPEG dengan ukuran maksimal 5MB.",
                  tips: [
                    'Klik tombol "Mulai Identifikasi" setelah foto terpilih',
                    "Bisa juga drag & drop foto langsung ke area upload",
                  ],
                },
                {
                  step: "03",
                  title: "Tunggu Proses Analisis",
                  desc: "AI akan memproses gambar menggunakan model Machine Learning yang telah dilatih. Proses ini biasanya memakan waktu beberapa detik.",
                  tips: [
                    "Jangan tutup halaman saat proses berlangsung",
                    "Koneksi internet diperlukan untuk AI Insights",
                  ],
                },
                {
                  step: "04",
                  title: "Baca Hasil Identifikasi",
                  desc: "Hasil akan menampilkan nama spesies terdeteksi, tingkat keyakinan model, distribusi probabilitas, serta informasi lengkap dari Gemini AI meliputi taksonomi, habitat, dan fun facts.",
                  tips: [
                    "Semakin tinggi persentase, semakin akurat hasilnya",
                    "Informasi AI mungkin perlu beberapa detik lebih lama",
                  ],
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="insight-card"
                  style={{ display: "flex", gap: 18 }}
                >
                  <div style={{ flexShrink: 0 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: "var(--acbg2)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: "var(--font-syne)",
                        fontSize: 16,
                        fontWeight: 800,
                        color: "var(--accent)",
                      }}
                    >
                      {item.step}
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontFamily: "var(--font-syne)",
                        fontSize: 15,
                        fontWeight: 700,
                        color: "var(--text1)",
                        marginBottom: 6,
                      }}
                    >
                      {item.title}
                    </div>
                    <p
                      style={{
                        fontSize: 13,
                        color: "var(--text2)",
                        lineHeight: 1.7,
                        marginBottom: 10,
                      }}
                    >
                      {item.desc}
                    </p>
                    <ul
                      style={{
                        listStyle: "none",
                        padding: 0,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      {item.tips.map((tip, j) => (
                        <li
                          key={j}
                          style={{
                            fontSize: 12,
                            color: "var(--muted)",
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 8,
                          }}
                        >
                          <span
                            style={{
                              color: "var(--accent)",
                              fontWeight: 700,
                              marginTop: 1,
                            }}
                          >
                            ·
                          </span>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}

              {/* Tips foto terbaik */}
              <div
                className="insight-card"
                style={{
                  background: "var(--acbg)",
                  borderColor: "var(--border2)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 12,
                  }}
                >
                  <svg
                    width="18"
                    height="18"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                    />
                  </svg>
                  <span
                    style={{
                      fontFamily: "var(--font-syne)",
                      fontSize: 14,
                      fontWeight: 700,
                      color: "var(--accent)",
                    }}
                  >
                    Tips: Format Foto Terbaik
                  </span>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 10,
                  }}
                >
                  {[
                    { label: "Resolusi", val: "Min. 300×300 px" },
                    { label: "Format", val: "JPG, PNG, JPEG" },
                    { label: "Ukuran file", val: "Maks. 5 MB" },
                    { label: "Pencahayaan", val: "Terang & merata" },
                  ].map((info, i) => (
                    <div
                      key={i}
                      style={{
                        background: "var(--card)",
                        borderRadius: 8,
                        padding: "10px 12px",
                        border: "1px solid var(--border)",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 10,
                          color: "var(--muted)",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                          marginBottom: 3,
                        }}
                      >
                        {info.label}
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "var(--text1)",
                        }}
                      >
                        {info.val}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </main>
    </div>
  );
}
