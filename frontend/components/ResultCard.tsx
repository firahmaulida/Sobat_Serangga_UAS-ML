'use client';
import ReactMarkdown from 'react-markdown';
import { useState, useEffect } from 'react';

interface ResultProps {
  result: {
    top_prediction: string;
    predictions: { class: string; prob: number }[];
    ai_insight: string;
  };
  imagePreview?: string | null;
}

export default function ResultCard({ result, imagePreview }: ResultProps) {
  const [barsVisible, setBarsVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setBarsVisible(true), 80);
    return () => clearTimeout(t);
  }, [result]);

  const topProb = result.predictions[0]?.prob ?? 0;
  const confLabel = topProb >= 0.85 ? 'Sangat Tinggi' : topProb >= 0.65 ? 'Tinggi' : topProb >= 0.45 ? 'Sedang' : 'Rendah';
  const confColor = topProb >= 0.85 ? '#059669' : topProb >= 0.65 ? 'var(--accent)' : '#dc2626';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} className="fade-up">
      {/* Stat boxes */}
      <div className="result-grid">
        <div className="stat-box">
          <div className="stat-label">Spesies Terdeteksi</div>
          <div className="stat-value" style={{ fontSize: 22, textTransform: 'capitalize' }}>
            {result.top_prediction.replace(/_/g, ' ')}
          </div>
          <div className="stat-badge">{confLabel}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Tingkat Keyakinan</div>
          <div className="stat-value" style={{ color: confColor }}>
            {(topProb * 100).toFixed(1)}%
          </div>
          <div className="stat-sub">dari total prediksi</div>
        </div>
      </div>

      {/* Probability bars */}
      <div className="prob-card">
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 14 }}>
          Distribusi Probabilitas
        </div>
        {result.predictions.map((p, i) => (
          <div key={i} className="bar-row">
            <div className="bar-meta">
              <span className={`bar-name ${i > 0 ? 'dim' : ''}`}>{p.class.replace(/_/g, ' ')}</span>
              <span className="bar-pct">{(p.prob * 100).toFixed(1)}%</span>
            </div>
            <div className="bar-bg">
              <div className="bar-fill" style={{ width: barsVisible ? `${p.prob * 100}%` : '0%', opacity: i === 0 ? 1 : 0.55 }} />
            </div>
          </div>
        ))}
      </div>

      {/* AI Insight */}
      <div className="insight-card">
        <div className="insight-header">
          <div className="insight-icon">
            <svg width="18" height="18" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
            </svg>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-syne)', fontSize: 16, fontWeight: 700, color: 'var(--text1)' }}>
              Informasi Spesies
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>Powered by Gemini AI</div>
          </div>
        </div>
        <div className="prose prose-amber max-w-none" style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.75 }}>
          <ReactMarkdown>{result.ai_insight}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
