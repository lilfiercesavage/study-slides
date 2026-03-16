import React, { useState, useRef, useCallback } from 'react';
import { generateSlides } from '../api/gemini';
import { useGemini } from '../hooks/useGemini';
import { exportToPPTX, exportToPDF } from '../utils/exportSlides';
import './SlideCreator.css';

// ─────────────────────────────────────────────────────────────────────────────
// DESIGN SYSTEM — 8 radically different visual themes, picked randomly
// Each theme is a COMPLETE visual identity: colors, type style, card treatment
// ─────────────────────────────────────────────────────────────────────────────
const DESIGN_THEMES = [
  {
    id: 'bold-dark',
    bg: '#070709', surface: '#111118', text: '#FFFFFF', muted: 'rgba(255,255,255,0.55)',
    border: 'rgba(255,255,255,0.08)', radius: '0px', fontMod: 'uppercase',
    coverVariant: 'full-bleed', bulletVariant: 'numbered',
  },
  {
    id: 'editorial-light',
    bg: '#F5F2EE', surface: '#FFFFFF', text: '#1A1A1A', muted: 'rgba(0,0,0,0.45)',
    border: 'rgba(0,0,0,0.1)', radius: '2px', fontMod: 'normal',
    coverVariant: 'centered', bulletVariant: 'dash-list',
  },
  {
    id: 'navy-gold',
    bg: '#0A1628', surface: '#0F2040', text: '#F0E6C8', muted: 'rgba(240,230,200,0.5)',
    border: 'rgba(240,230,200,0.12)', radius: '4px', fontMod: 'normal',
    coverVariant: 'split-right', bulletVariant: 'icon-dot',
  },
  {
    id: 'vivid-gradient',
    bg: 'linear-gradient(135deg,#1a0533 0%,#0d1b45 100%)', surface: 'rgba(255,255,255,0.06)',
    text: '#FFFFFF', muted: 'rgba(255,255,255,0.5)',
    border: 'rgba(255,255,255,0.1)', radius: '12px', fontMod: 'normal',
    coverVariant: 'centered', bulletVariant: 'card-grid',
  },
  {
    id: 'warm-cream',
    bg: '#FDF6EC', surface: '#FFF8F0', text: '#2C1810', muted: 'rgba(44,24,16,0.45)',
    border: 'rgba(44,24,16,0.1)', radius: '8px', fontMod: 'normal',
    coverVariant: 'split-left', bulletVariant: 'dash-list',
  },
  {
    id: 'tech-neon',
    bg: '#050510', surface: '#0A0A20', text: '#E0E8FF', muted: 'rgba(224,232,255,0.45)',
    border: 'rgba(98,255,200,0.15)', radius: '4px', fontMod: 'monospace',
    coverVariant: 'full-bleed', bulletVariant: 'numbered',
  },
  {
    id: 'forest-organic',
    bg: '#0D1F0F', surface: '#142116', text: '#E8F5E9', muted: 'rgba(232,245,233,0.5)',
    border: 'rgba(232,245,233,0.1)', radius: '16px', fontMod: 'normal',
    coverVariant: 'split-right', bulletVariant: 'icon-dot',
  },
  {
    id: 'corporate-slate',
    bg: '#1C2333', surface: '#232B3E', text: '#E8ECF4', muted: 'rgba(232,236,244,0.5)',
    border: 'rgba(232,236,244,0.08)', radius: '6px', fontMod: 'normal',
    coverVariant: 'split-left', bulletVariant: 'card-grid',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Image loading — Pollinations AI with gradient fallback
// ─────────────────────────────────────────────────────────────────────────────
const aiImageUrl = (keyword, w = 1280, h = 720) =>
  `https://image.pollinations.ai/prompt/${encodeURIComponent(keyword + ' cinematic photography high quality')}?width=${w}&height=${h}&nologo=true`;

const BgImage = ({ keyword, accent, dark, className, style = {}, children }) => {
  const [loaded, setLoaded] = useState(false);
  const url = aiImageUrl(keyword || 'abstract');
  return (
    <div
      className={`bg-image-wrapper ${className || ''}`}
      style={{
        background: loaded
          ? `url('${url}') center/cover no-repeat`
          : `linear-gradient(135deg, ${dark || '#0d0d1a'} 0%, ${accent || '#333'}44 100%)`,
        ...style,
      }}
    >
      <img src={url} alt="" style={{ display: 'none' }} onLoad={() => setLoaded(true)} />
      {children}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// FILE READING
// ─────────────────────────────────────────────────────────────────────────────
const readFileAsText = (file) => new Promise((resolve) => {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'txt' || ext === 'md') {
    const r = new FileReader();
    r.onload = (e) => resolve(e.target.result);
    r.onerror = () => resolve('');
    r.readAsText(file);
  } else if (ext === 'docx') {
    const r = new FileReader();
    r.onload = async (e) => {
      try {
        const m = await import('mammoth');
        const res = await m.extractRawText({ arrayBuffer: e.target.result });
        resolve(res.value);
      } catch { resolve(''); }
    };
    r.onerror = () => resolve('');
    r.readAsArrayBuffer(file);
  } else { resolve(''); }
});

// ─────────────────────────────────────────────────────────────────────────────
// SLIDE RENDERERS — 5 types × multiple variant styles
// ─────────────────────────────────────────────────────────────────────────────

// Shared footer
const Footer = ({ n, total, accent, muted }) => (
  <div className="sf-footer">
    <span className="sf-brand" style={{ color: muted }}>Study Slides AI</span>
    <div className="sf-dots">
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className="sf-dot" style={{ background: i === n ? accent : muted }} />
      ))}
    </div>
    <span className="sf-num" style={{ color: muted }}>{n + 1} / {total}</span>
  </div>
);

// ── COVER ──────────────────────────────────────────────────────────────────
const CoverSlide = ({ slide, theme, dt, n, total }) => {
  const variant = dt.coverVariant;

  if (variant === 'split-left' || variant === 'split-right') {
    const imgLeft = variant === 'split-left';
    return (
      <div className="sl sl-cover-split" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
        {imgLeft && (
          <BgImage keyword={slide.imageKeyword} accent={theme.primary} dark={dt.bg} className="cover-split-img" />
        )}
        <div className="cover-split-text" style={{ background: dt.surface, borderRadius: dt.radius }}>
          {slide.tag && <span className="cv-tag" style={{ background: theme.primary, borderRadius: dt.radius, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{slide.tag}</span>}
          <h1 className="cv-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none', fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{slide.title}</h1>
          <div className="cv-rule" style={{ background: theme.primary }} />
          {slide.subtitle && <p className="cv-sub" style={{ color: dt.muted }}>{slide.subtitle}</p>}
        </div>
        {!imgLeft && (
          <BgImage keyword={slide.imageKeyword} accent={theme.primary} dark={dt.bg} className="cover-split-img" />
        )}
        <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
      </div>
    );
  }

  if (variant === 'centered') {
    const isLight = dt.id === 'editorial-light' || dt.id === 'warm-cream';
    return (
      <div className="sl sl-cover-centered" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
        <div className="cover-centered-content">
          {slide.tag && <span className="cv-tag centered-tag" style={{ background: theme.primary, borderRadius: dt.radius }}>{slide.tag}</span>}
          <h1 className="cv-title centered-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h1>
          <div className="cv-rule centered-rule" style={{ background: theme.primary }} />
          {slide.subtitle && <p className="cv-sub" style={{ color: dt.muted }}>{slide.subtitle}</p>}
        </div>
        <div className="centered-deco" style={{ background: `${theme.primary}18`, borderTop: `1px solid ${theme.primary}30` }} />
        <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
      </div>
    );
  }

  // full-bleed (default)
  return (
    <div className="sl sl-cover-fullbleed">
      <BgImage keyword={slide.imageKeyword} accent={theme.primary} dark={dt.bg} className="cover-fb-img">
        <div className="cover-fb-scrim" style={{ background: `linear-gradient(120deg, ${dt.bg}f5 30%, ${dt.bg}99 60%, transparent 100%)` }} />
      </BgImage>
      <div className="cover-fb-content">
        {slide.tag && <span className="cv-tag" style={{ background: theme.primary, borderRadius: dt.radius, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{slide.tag}</span>}
        <h1 className="cv-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none', fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{slide.title}</h1>
        <div className="cv-rule" style={{ background: theme.primary }} />
        {slide.subtitle && <p className="cv-sub" style={{ color: dt.muted }}>{slide.subtitle}</p>}
      </div>
      <Footer n={n} total={total} accent={theme.primary} muted='rgba(255,255,255,0.35)' />
    </div>
  );
};

// ── BULLETS ────────────────────────────────────────────────────────────────
const BulletsSlide = ({ slide, theme, dt, n, total }) => {
  const items = slide.bullets || slide.content || [];
  const variant = dt.bulletVariant;

  const header = (
    <div className="bl-header">
      {slide.accent && <span className="bl-accent" style={{ color: theme.primary, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{slide.accent}</span>}
      <h2 className="bl-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="bl-rule" style={{ background: theme.primary }} />
    </div>
  );

  if (variant === 'card-grid') {
    return (
      <div className="sl sl-bullets" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
        {header}
        <div className="bl-card-grid">
          {items.map((b, i) => (
            <div key={i} className="bl-card" style={{ background: dt.surface, border: `1px solid ${theme.primary}40`, borderRadius: dt.radius }}>
              <span className="bl-card-num" style={{ color: theme.primary }}>{String(i + 1).padStart(2, '0')}</span>
              <span className="bl-card-text" style={{ color: dt.text }}>{b}</span>
            </div>
          ))}
        </div>
        <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
      </div>
    );
  }

  if (variant === 'dash-list') {
    return (
      <div className="sl sl-bullets sl-light" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
        <div className="bl-side-accent" style={{ background: theme.primary }} />
        {header}
        <ul className="bl-dash-list">
          {items.map((b, i) => (
            <li key={i} className="bl-dash-row">
              <span className="bl-dash" style={{ background: theme.primary }} />
              <span style={{ color: dt.text }}>{b}</span>
            </li>
          ))}
        </ul>
        <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
      </div>
    );
  }

  if (variant === 'icon-dot') {
    return (
      <div className="sl sl-bullets" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
        {header}
        <ul className="bl-icon-list">
          {items.map((b, i) => (
            <li key={i} className="bl-icon-row">
              <span className="bl-icon-circle" style={{ background: `${theme.primary}22`, border: `2px solid ${theme.primary}`, borderRadius: '50%', color: theme.primary }}>✦</span>
              <span style={{ color: dt.text }}>{b}</span>
            </li>
          ))}
        </ul>
        <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
      </div>
    );
  }

  // numbered (default)
  return (
    <div className="sl sl-bullets" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
      <div className="bl-stripe" style={{ background: theme.primary }} />
      <div className="bl-body">
        {header}
        <ul className="bl-num-list">
          {items.map((b, i) => (
            <li key={i} className="bl-num-row">
              <span className="bl-num" style={{ color: theme.primary, border: `2px solid ${theme.primary}`, borderRadius: dt.radius || '4px', fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{String(i + 1).padStart(2, '0')}</span>
              <span style={{ color: dt.text }}>{b}</span>
            </li>
          ))}
        </ul>
      </div>
      <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
    </div>
  );
};

// ── SPLIT ──────────────────────────────────────────────────────────────────
const SplitSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-split" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <BgImage keyword={slide.imageKeyword} accent={theme.primary} dark={dt.bg} className="sp-image">
      {slide.imageCaption && (
        <div className="sp-caption" style={{ background: `${dt.bg}cc` }}>
          <span style={{ color: dt.muted, fontSize: '0.65em' }}>{slide.imageCaption}</span>
        </div>
      )}
    </BgImage>
    <div className="sp-text" style={{ background: dt.surface || dt.bg }}>
      <div className="sp-rule" style={{ background: theme.primary }} />
      <h2 className="sp-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none', fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{slide.title}</h2>
      <p className="sp-body" style={{ color: dt.muted }}>{slide.body}</p>
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── STAT ───────────────────────────────────────────────────────────────────
const StatSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-stat" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <h2 className="st-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
    <div className="st-rule" style={{ background: theme.primary }} />
    <div className="st-grid">
      {(slide.stats || []).map((s, i) => (
        <div key={i} className="st-card" style={{ background: dt.surface, border: `1px solid ${theme.primary}35`, borderRadius: dt.radius }}>
          <span className="st-val" style={{ color: theme.primary, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{s.value}</span>
          <span className="st-label" style={{ color: dt.text }}>{s.label}</span>
          {s.detail && <span className="st-detail" style={{ color: dt.muted }}>{s.detail}</span>}
        </div>
      ))}
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── QUOTE ──────────────────────────────────────────────────────────────────
const QuoteSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-quote" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="qt-mark" style={{ color: theme.primary, fontFamily: 'Georgia, serif' }}>"</div>
    <blockquote className="qt-text" style={{ color: dt.text, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{slide.quote}</blockquote>
    <div className="qt-rule" style={{ background: theme.primary }} />
    <cite className="qt-attr" style={{ color: dt.muted }}>{slide.attribution}</cite>
    {slide.context && <p className="qt-ctx" style={{ color: `${dt.muted}99` }}>{slide.context}</p>}
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── DISPATCH ───────────────────────────────────────────────────────────────
const renderSlide = (slide, theme, dt, n, total) => {
  const props = { slide, theme, dt, n, total };
  switch (slide?.type) {
    case 'cover':   return <CoverSlide {...props} />;
    case 'bullets': return <BulletsSlide {...props} />;
    case 'split':   return <SplitSlide {...props} />;
    case 'stat':    return <StatSlide {...props} />;
    case 'quote':   return <QuoteSlide {...props} />;
    case 'content': return <BulletsSlide {...props} slide={{ ...slide, bullets: slide.content }} />;
    default:        return <BulletsSlide {...props} />;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// EDIT PANEL
// ─────────────────────────────────────────────────────────────────────────────
const EditPanel = ({ slide, onChange }) => {
  if (!slide) return null;
  const { type } = slide;
  return (
    <div className="edit-panel">
      <div className="ep-field">
        <label>Title</label>
        <input value={slide.title || ''} onChange={e => onChange('title', e.target.value)} />
      </div>
      {type === 'cover' && <>
        <div className="ep-field"><label>Subtitle</label><input value={slide.subtitle || ''} onChange={e => onChange('subtitle', e.target.value)} /></div>
        <div className="ep-field"><label>Tag</label><input value={slide.tag || ''} onChange={e => onChange('tag', e.target.value)} /></div>
        <div className="ep-field"><label>Image keyword</label><input value={slide.imageKeyword || ''} onChange={e => onChange('imageKeyword', e.target.value)} /></div>
      </>}
      {(type === 'bullets' || type === 'content') && <>
        <div className="ep-field"><label>Accent phrase</label><input value={slide.accent || ''} onChange={e => onChange('accent', e.target.value)} /></div>
        <div className="ep-field">
          <label>Bullets (one per line)</label>
          <textarea rows={6} value={(slide.bullets || slide.content || []).join('\n')}
            onChange={e => onChange('bullets', e.target.value.split('\n'))} />
        </div>
      </>}
      {type === 'split' && <>
        <div className="ep-field"><label>Body text</label><textarea rows={4} value={slide.body || ''} onChange={e => onChange('body', e.target.value)} /></div>
        <div className="ep-field"><label>Image keyword</label><input value={slide.imageKeyword || ''} onChange={e => onChange('imageKeyword', e.target.value)} /></div>
      </>}
      {type === 'stat' && <>
        <div className="ep-field"><label>Stats JSON</label>
          <textarea rows={7} value={JSON.stringify(slide.stats || [], null, 2)}
            onChange={e => { try { onChange('stats', JSON.parse(e.target.value)); } catch {} }} />
        </div>
      </>}
      {type === 'quote' && <>
        <div className="ep-field"><label>Quote</label><textarea rows={4} value={slide.quote || ''} onChange={e => onChange('quote', e.target.value)} /></div>
        <div className="ep-field"><label>Attribution</label><input value={slide.attribution || ''} onChange={e => onChange('attribution', e.target.value)} /></div>
      </>}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
const SlideCreator = () => {
  const [topic, setTopic] = useState('');
  const [slideCount, setSlideCount] = useState(10);
  const [tone, setTone] = useState('Professional');
  const [slides, setSlides] = useState([]);
  const [theme, setTheme] = useState({ primary: '#6c63ff' });
  const [dt, setDt] = useState(DESIGN_THEMES[0]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [refFile, setRefFile] = useState(null);
  const [refText, setRefText] = useState('');
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef();
  const { execute: makeSlides, loading: isGenerating, error } = useGemini(generateSlides);

  // File upload
  const processFile = useCallback(async (file) => {
    setRefFile(file);
    setIsReadingFile(true);
    const text = await readFileAsText(file).catch(() => '');
    setRefText(text);
    setIsReadingFile(false);
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault(); setIsDragOver(false);
    const f = e.dataTransfer.files?.[0]; if (f) processFile(f);
  }, [processFile]);

  const onDragOver = (e) => { e.preventDefault(); setIsDragOver(true); };
  const onDragLeave = () => setIsDragOver(false);

  // Generate
  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!topic) return;
    setSlides([]);
    try {
      const data = await makeSlides(topic, slideCount, tone, refText);
      setSlides(data.slides);
      setTheme({ primary: data.theme.primary || '#6c63ff' });
      // Randomly pick design theme — seeded by topic length for consistency within session
      const seed = (topic.length * 7 + Math.random() * 100) | 0;
      setDt(DESIGN_THEMES[seed % DESIGN_THEMES.length]);
      setActiveIdx(0);
      setIsEditing(false);
    } catch {}
  };

  const handleEditChange = (field, value) => {
    const updated = [...slides];
    updated[activeIdx] = { ...updated[activeIdx], [field]: value };
    setSlides(updated);
  };

  const current = slides[activeIdx];

  return (
    <div className="page-container sc-page">
      <div className="sc-header">
        <h2>AI Slide Creator</h2>
        <p>Generate Pitch-quality presentations — every deck uniquely designed.</p>
      </div>

      <div className="sc-layout">
        {/* ── SIDEBAR ── */}
        <aside className="sc-sidebar">
          <div className="sc-card">
            <form onSubmit={handleGenerate}>
              <div className="sc-field">
                <label className="sc-label">TOPIC OR SUBJECT</label>
                <textarea value={topic} onChange={e => setTopic(e.target.value)}
                  placeholder="e.g. The history of money and global trade" rows={4} required />
              </div>
              <div className="sc-row">
                <div className="sc-field">
                  <label className="sc-label">SLIDES</label>
                  <select value={slideCount} onChange={e => setSlideCount(Number(e.target.value))}>
                    {[5, 8, 10, 15, 20].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div className="sc-field">
                  <label className="sc-label">TONE</label>
                  <select value={tone} onChange={e => setTone(e.target.value)}>
                    {['Professional','Academic','Casual','Persuasive','Inspiring'].map(t =>
                      <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              {/* Upload zone */}
              <div className="sc-field">
                <label className="sc-label">REFERENCE MATERIAL <span style={{ opacity: 0.4, fontWeight: 400, textTransform: 'none' }}>(optional)</span></label>
                <input ref={fileInputRef} type="file" accept=".txt,.md,.docx" onChange={e => e.target.files?.[0] && processFile(e.target.files[0])} style={{ display: 'none' }} />
                <div className={`upload-zone ${isDragOver ? 'dz-over' : ''} ${refFile ? 'dz-filled' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
                  {refFile ? (
                    <div className="uz-file">
                      <span>📄</span>
                      <div className="uz-info">
                        <div className="uz-name">{refFile.name}</div>
                        <div className="uz-status">{isReadingFile ? '⏳ Reading…' : `✅ ${refText.length.toLocaleString()} chars`}</div>
                      </div>
                      <button type="button" className="uz-remove"
                        onClick={ev => { ev.stopPropagation(); setRefFile(null); setRefText(''); }}>✕</button>
                    </div>
                  ) : (
                    <>
                      <div style={{ fontSize: '1.6rem', opacity: 0.5 }}>📎</div>
                      <span>Click or drag & drop</span>
                      <span className="uz-hint">TXT, MD, DOCX</span>
                    </>
                  )}
                </div>
              </div>

              <button type="submit" className="gen-btn" disabled={isGenerating}>
                {isGenerating ? <><span className="spin" />Generating…</> : '✨ Generate Slides'}
              </button>
            </form>
            {error && <p className="sc-error">{error}</p>}

            {/* Design info when slides exist */}
            {slides.length > 0 && (
              <div className="dt-badge" style={{ borderColor: theme.primary + '40' }}>
                <span className="dt-dot" style={{ background: theme.primary }} />
                <span className="dt-name">Design: <strong>{dt.id}</strong></span>
              </div>
            )}
          </div>
        </aside>

        {/* ── PREVIEW ── */}
        <main className="sc-preview">
          {slides.length === 0 ? (
            <div className="sc-empty">
              <div style={{ fontSize: '3rem', opacity: 0.3 }}>🎞️</div>
              <h3>Ready to create</h3>
              <p>Every generation picks a unique visual style. No two decks look alike.</p>
            </div>
          ) : (
            <>
              {/* Download bar — ALWAYS VISIBLE at top of preview */}
              <div className="dl-bar">
                <div className="dl-bar-left">
                  <button className="dl-edit-btn" onClick={() => setIsEditing(!isEditing)}>
                    {isEditing ? '✅ Done' : '✏️ Edit'}
                  </button>
                  <span className="dl-type" style={{ color: theme.primary }}>
                    {current?.type?.toUpperCase()} · {activeIdx + 1}/{slides.length}
                  </span>
                </div>
                <div className="dl-bar-right">
                  <span className="dl-label">⬇ Download:</span>
                  <button className="dl-pdf"
                    onClick={() => exportToPDF(slides, topic || 'Presentation', { primary: theme.primary, dark: dt.bg, light: dt.text, imageKeyword: topic })}>
                    PDF
                  </button>
                  <button className="dl-pptx" style={{ background: theme.primary }}
                    onClick={() => exportToPPTX(slides, topic || 'Presentation', { primary: theme.primary, dark: dt.bg, light: dt.text, imageKeyword: topic })}>
                    PPTX
                  </button>
                </div>
              </div>

              {/* Slide stage */}
              <div className="sc-stage">
                <div className="sc-frame">
                  {isEditing ? (
                    <EditPanel slide={current} onChange={handleEditChange} />
                  ) : (
                    renderSlide(current, theme, dt, activeIdx, slides.length)
                  )}
                </div>
                {activeIdx > 0 && (
                  <button className="sn-btn sn-prev" onClick={() => setActiveIdx(i => i - 1)}>‹</button>
                )}
                {activeIdx < slides.length - 1 && (
                  <button className="sn-btn sn-next" onClick={() => setActiveIdx(i => i + 1)}>›</button>
                )}
              </div>

              {/* Thumbnail strip */}
              <div className="thumb-rail">
                {slides.map((s, i) => (
                  <button key={i} className={`th ${i === activeIdx ? 'th-active' : ''}`}
                    style={i === activeIdx ? { borderColor: theme.primary } : {}}
                    onClick={() => { setActiveIdx(i); setIsEditing(false); }}>
                    <div className="th-inner" style={{ background: dt.bg.startsWith('linear') ? '#111' : dt.bg }}>
                      <div className="th-type" style={{ color: theme.primary }}>{s.type}</div>
                      <div className="th-t" style={{ color: dt.text }}>{s.title || s.quote?.substring(0, 30)}</div>
                    </div>
                    <span className="th-n">{i + 1}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default SlideCreator;
