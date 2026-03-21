import React, { useState, useRef, useCallback } from 'react';
import { generateSlides } from '../api/gemini';
import { useGemini } from '../hooks/useGemini';
import { exportToPPTX, exportToPDF } from '../utils/exportSlides';
import './SlideCreator.css';

// ─────────────────────────────────────────────────────────────────────────────
// TEMPLATE POOL — 8 visually distinct templates inspired by slidemodel.com designs
// Each template defines: colors, typography, cover style, bullet style, stat style
// Templates are randomly selected per generation (seeded by topic)
// ─────────────────────────────────────────────────────────────────────────────
const TEMPLATE_POOL = [
  {
    id: 'research-paper',
    name: 'Research Paper',
    description: 'Deep navy with coral accents — academic and authoritative',
    bg: '#1a1a2e', surface: '#16213e', text: '#edf2f4', muted: 'rgba(237,242,244,0.5)',
    border: 'rgba(237,242,244,0.1)', radius: '3px', fontMod: 'normal',
    primary: '#e63946',
    coverVariant: 'centered', bulletVariant: 'numbered', statVariant: 'card-row',
    preferredTypes: ['cover', 'agenda', 'toc-spotlight', 'bullets', 'three-block', 'timeline-h', 'chart-slide', 'bullets', 'comparison-table', 'quote', 'thank-you'],
  },
  {
    id: 'academic-proposal',
    name: 'Academic Proposal',
    description: 'Warm cream with deep brown — scholarly and inviting',
    bg: '#F5F2EE', surface: '#FFFFFF', text: '#2C1810', muted: 'rgba(44,24,16,0.45)',
    border: 'rgba(44,24,16,0.08)', radius: '2px', fontMod: 'normal',
    primary: '#8B4513',
    coverVariant: 'split-left', bulletVariant: 'hex-grid', statVariant: 'percentage-circles',
    preferredTypes: ['cover', 'agenda', 'bullets', 'three-block', 'hex-grid', 'percentage-circles', 'bullets', 'icon-list', 'framework', 'thank-you'],
  },
  {
    id: 'science-project',
    name: 'Science Project',
    description: 'Blue-violet gradient with orange tree accents — experimental and energetic',
    bg: 'linear-gradient(135deg,#0d1b45 0%,#1a1a4e 50%,#2d1b69 100%)',
    surface: 'rgba(255,255,255,0.05)', text: '#FFFFFF', muted: 'rgba(255,255,255,0.55)',
    border: 'rgba(255,255,255,0.1)', radius: '6px', fontMod: 'normal',
    primary: '#FF9999',
    coverVariant: 'full-bleed', bulletVariant: 'tree-diagram', statVariant: 'vertical-cards',
    preferredTypes: ['cover', 'agenda', 'bullets', 'timeline-h', 'chart-slide', 'three-block', 'bullets', 'tree-diagram', 'thank-you'],
  },
  {
    id: 'training-session',
    name: 'Training Session',
    description: 'Vibrant multicolor bars — engaging and interactive',
    bg: '#F8F9FA', surface: '#FFFFFF', text: '#212529', muted: 'rgba(33,37,41,0.5)',
    border: 'rgba(0,0,0,0.08)', radius: '8px', fontMod: 'normal',
    primary: '#0066CC',
    coverVariant: 'split-right', bulletVariant: 'color-bars', statVariant: 'card-row',
    preferredTypes: ['cover', 'agenda', 'bullets', 'color-bars', 'bullets', 'icon-list', 'three-block', 'thank-you'],
  },
  {
    id: 'lecture-presentation',
    name: 'Lecture Presentation',
    description: 'Clean white with teal accents — clear and focused',
    bg: '#FFFFFF', surface: '#F0F9F9', text: '#1A1A1A', muted: 'rgba(0,0,0,0.45)',
    border: 'rgba(0,0,0,0.08)', radius: '4px', fontMod: 'normal',
    primary: '#00897B',
    coverVariant: 'centered', bulletVariant: 'icon-dot', statVariant: 'percentage-circles',
    preferredTypes: ['cover', 'agenda', 'bullets', 'icon-list', 'timeline-h', 'percentage-circles', 'quote', 'thank-you'],
  },
  {
    id: 'essay-presentation',
    name: 'Essay Presentation',
    description: 'Soft lavender with dark purple — elegant and readable',
    bg: '#F3F0FF', surface: '#FFFFFF', text: '#2D1B69', muted: 'rgba(45,27,105,0.5)',
    border: 'rgba(45,27,105,0.1)', radius: '6px', fontMod: 'normal',
    primary: '#6c3dcc',
    coverVariant: 'split-left', bulletVariant: 'dash-list', statVariant: 'card-row',
    preferredTypes: ['cover', 'toc-spotlight', 'bullets', 'bullets', 'three-block', 'quote', 'thank-you'],
  },
  {
    id: 'chapter-overview',
    name: 'Chapter Overview',
    description: 'Electric yellow on black — bold and memorable',
    bg: '#0a0a0a', surface: '#1a1a1a', text: '#FFFFFF', muted: 'rgba(255,255,255,0.5)',
    border: 'rgba(255,255,255,0.08)', radius: '0px', fontMod: 'uppercase',
    primary: '#FFD700',
    coverVariant: 'full-bleed', bulletVariant: 'chapter-num', statVariant: 'card-row',
    preferredTypes: ['cover', 'agenda', 'bullets', 'chapter-num', 'bullets', 'chart-slide', 'thank-you'],
  },
  {
    id: 'lab-report',
    name: 'Lab Report',
    description: 'Clinical teal with white — precise and scientific',
    bg: '#E8F4F8', surface: '#FFFFFF', text: '#0D3B4C', muted: 'rgba(13,59,76,0.5)',
    border: 'rgba(13,59,76,0.12)', radius: '4px', fontMod: 'normal',
    primary: '#0288D1',
    coverVariant: 'split-right', bulletVariant: 'numbered', statVariant: 'chart-slide',
    preferredTypes: ['cover', 'agenda', 'bullets', 'comparison-table', 'chart-slide', 'bullets', 'framework', 'thank-you'],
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

// ── AGENDA ─────────────────────────────────────────────────────────────────
const AgendaSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-agenda" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="ag-header">
      {slide.accent && <span className="ag-accent" style={{ color: theme.primary, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{slide.accent}</span>}
      <h2 className="ag-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="ag-rule" style={{ background: theme.primary }} />
    </div>
    <div className="ag-list">
      {(slide.items || slide.topics || []).map((item, i) => (
        <div key={i} className="ag-item" style={{ borderLeft: `3px solid ${theme.primary}55` }}>
          <span className="ag-num" style={{ color: theme.primary, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{String(i + 1).padStart(2, '0')}</span>
          <span className="ag-text" style={{ color: dt.text }}>{typeof item === 'string' ? item : item.text}</span>
        </div>
      ))}
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── TIMELINE H ─────────────────────────────────────────────────────────────
const TimelineHSlide = ({ slide, theme, dt, n, total }) => {
  const items = slide.items || slide.stages || [];
  return (
    <div className="sl sl-timeline-h" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
      <div className="tlh-header">
        {slide.accent && <span className="tlh-accent" style={{ color: theme.primary }}>{slide.accent}</span>}
        <h2 className="tlh-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
        <div className="tlh-rule" style={{ background: theme.primary }} />
      </div>
      <div className="tlh-track">
        <div className="tlh-line" style={{ background: theme.primary + '40' }} />
        <div className="tlh-nodes">
          {items.map((item, i) => (
            <div key={i} className="tlh-node">
              <div className="tlh-dot" style={{ background: theme.primary, border: `3px solid ${dt.bg.startsWith('linear') ? '#0d0d1a' : dt.bg}` }} />
              <div className="tlh-card" style={{ background: dt.surface, border: `1px solid ${theme.primary}30`, borderRadius: dt.radius }}>
                <span className="tlh-node-label" style={{ color: theme.primary, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{item.label || item.title}</span>
                <span className="tlh-node-desc" style={{ color: dt.muted }}>{item.description || item.desc || item.detail || ''}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
    </div>
  );
};

// ── THREE BLOCK ────────────────────────────────────────────────────────────
const ThreeBlockSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-three-block" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="tb-header">
      <h2 className="tb-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="tb-rule" style={{ background: theme.primary }} />
    </div>
    <div className="tb-blocks">
      {(slide.blocks || slide.items || []).map((block, i) => (
        <div key={i} className="tb-block" style={{ background: dt.surface, borderTop: `4px solid ${theme.primary}`, borderRadius: `0 0 ${dt.radius} ${dt.radius}` }}>
          <span className="tb-icon" style={{ color: theme.primary, fontSize: '1.5em' }}>{block.icon || (i === 0 ? '?' : i === 1 ? '!' : '*')}</span>
          <h3 className="tb-block-title" style={{ color: dt.text }}>{block.title}</h3>
          <p className="tb-block-body" style={{ color: dt.muted }}>{block.body || block.description}</p>
        </div>
      ))}
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── HEX GRID ───────────────────────────────────────────────────────────────
const HexGridSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-hex-grid" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="hg-header">
      <h2 className="hg-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="hg-rule" style={{ background: theme.primary }} />
    </div>
    <div className="hg-grid">
      {(slide.items || []).map((item, i) => (
        <div key={i} className="hg-cell" style={{ background: `${theme.primary}18`, border: `2px solid ${theme.primary}50`, clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}>
          <span className="hg-icon" style={{ color: theme.primary }}>{item.icon || '✦'}</span>
          <span className="hg-label" style={{ color: dt.text }}>{item.label || item.title}</span>
          {item.description && <span className="hg-desc" style={{ color: dt.muted }}>{item.description}</span>}
        </div>
      ))}
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── PERCENTAGE CIRCLES ─────────────────────────────────────────────────────
const PercentageCirclesSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-pct" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="pct-header">
      <h2 className="pct-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="pct-rule" style={{ background: theme.primary }} />
    </div>
    <div className="pct-circles">
      {(slide.stats || []).map((s, i) => (
        <div key={i} className="pct-item">
          <div className="pct-ring" style={{ borderColor: `${theme.primary}25`, borderTopColor: theme.primary }}>
            <span className="pct-val" style={{ color: theme.primary, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{s.value}</span>
          </div>
          <span className="pct-label" style={{ color: dt.text }}>{s.label}</span>
          {s.detail && <span className="pct-detail" style={{ color: dt.muted }}>{s.detail}</span>}
        </div>
      ))}
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── COMPARISON TABLE ──────────────────────────────────────────────────────
const ComparisonTableSlide = ({ slide, theme, dt, n, total }) => {
  const rows = slide.rows || slide.items || [];
  const leftLabel = slide.leftLabel || 'Approach A';
  const rightLabel = slide.rightLabel || 'Approach B';
  return (
    <div className="sl sl-comparison" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
      <div className="cp-header">
        <h2 className="cp-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
        <div className="cp-rule" style={{ background: theme.primary }} />
      </div>
      <div className="cp-table">
        <div className="cp-col-header cp-left" style={{ borderBottom: `3px solid ${theme.primary}` }}>
          <span style={{ color: theme.primary, fontWeight: 700 }}>{leftLabel}</span>
        </div>
        <div className="cp-col-header cp-right" style={{ borderBottom: `3px solid ${theme.primary}` }}>
          <span style={{ color: theme.primary, fontWeight: 700 }}>{rightLabel}</span>
        </div>
        {rows.map((row, i) => (
          <React.Fragment key={i}>
            <div className="cp-cell cp-left" style={{ background: `${theme.primary}08`, borderBottom: `1px solid ${theme.primary}20` }}>
              <span style={{ color: dt.text, fontSize: 'clamp(0.6rem, 1.1vw, 0.82rem)' }}>{row.left || row.optionA || row[0]}</span>
            </div>
            <div className="cp-cell cp-right" style={{ background: dt.surface, borderBottom: `1px solid ${theme.primary}20` }}>
              <span style={{ color: dt.text, fontSize: 'clamp(0.6rem, 1.1vw, 0.82rem)' }}>{row.right || row.optionB || row[1]}</span>
            </div>
          </React.Fragment>
        ))}
      </div>
      <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
    </div>
  );
};

// ── SECTION HEADER ─────────────────────────────────────────────────────────
const SectionHeaderSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-section-header" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="sh-deco" style={{ background: `${theme.primary}15`, borderTop: `1px solid ${theme.primary}30` }} />
    <div className="sh-content">
      {slide.number && <span className="sh-num" style={{ color: theme.primary, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{slide.number}</span>}
      <h2 className="sh-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="sh-rule" style={{ background: theme.primary }} />
      {slide.subtitle && <p className="sh-sub" style={{ color: dt.muted }}>{slide.subtitle}</p>}
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted='rgba(255,255,255,0.35)' />
  </div>
);

// ── ICON LIST ──────────────────────────────────────────────────────────────
const IconListSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-icon-list" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="il-header">
      {slide.accent && <span className="il-accent" style={{ color: theme.primary }}>{slide.accent}</span>}
      <h2 className="il-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="il-rule" style={{ background: theme.primary }} />
    </div>
    <div className="il-items">
      {(slide.items || slide.bullets || []).map((item, i) => (
        <div key={i} className="il-item" style={{ borderLeft: `3px solid ${theme.primary}`, background: dt.surface, borderRadius: `0 ${dt.radius} ${dt.radius} 0` }}>
          <span className="il-icon" style={{ color: theme.primary }}>{item.icon || '▸'}</span>
          <div className="il-text">
            <span className="il-item-title" style={{ color: dt.text }}>{item.title || item.label || item}</span>
            {item.description && <span className="il-item-desc" style={{ color: dt.muted }}>{item.description}</span>}
          </div>
        </div>
      ))}
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── THANK YOU ──────────────────────────────────────────────────────────────
const ThankYouSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-thank-you" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="ty-icon" style={{ color: theme.primary }}>{slide.icon || '✓'}</div>
    <h2 className="ty-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title || 'Thank You'}</h2>
    <div className="ty-rule" style={{ background: theme.primary }} />
    {slide.subtitle && <p className="ty-sub" style={{ color: dt.muted }}>{slide.subtitle}</p>}
    {slide.contact && <div className="ty-contact" style={{ color: dt.muted }}>{slide.contact}</div>}
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── TOC SPOTLIGHT ──────────────────────────────────────────────────────────
const TocSpotlightSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-toc" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="toc-header">
      <h2 className="toc-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="toc-rule" style={{ background: theme.primary }} />
    </div>
    <div className="toc-items">
      {(slide.items || []).map((item, i) => {
        const isActive = slide.activeIndex === undefined ? i === 0 : i === slide.activeIndex;
        return (
          <div key={i} className="toc-item" style={{ background: isActive ? `${theme.primary}18` : 'transparent', borderLeft: `4px solid ${isActive ? theme.primary : theme.primary + '30'}` }}>
            <span className="toc-num" style={{ color: isActive ? theme.primary : theme.primary + '50', fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{String(i + 1).padStart(2, '0')}</span>
            <span className="toc-text" style={{ color: isActive ? dt.text : dt.muted, fontWeight: isActive ? 700 : 400 }}>{typeof item === 'string' ? item : item.title || item.text}</span>
          </div>
        );
      })}
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── CHART SLIDE ────────────────────────────────────────────────────────────
const ChartSlide = ({ slide, theme, dt, n, total }) => {
  const data = slide.data || slide.stats || [];
  const maxVal = Math.max(...data.map(d => typeof d.value === 'number' ? d.value : parseFloat(d.value) || 100), 1);
  return (
    <div className="sl sl-chart" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
      <div className="ch-header">
        <h2 className="ch-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
        <div className="ch-rule" style={{ background: theme.primary }} />
        {slide.subtitle && <p className="ch-subtitle" style={{ color: dt.muted }}>{slide.subtitle}</p>}
      </div>
      <div className="ch-bars">
        {data.map((d, i) => {
          const val = typeof d.value === 'number' ? d.value : parseFloat(d.value) || 0;
          const pct = Math.min((val / maxVal) * 100, 100);
          return (
            <div key={i} className="ch-bar-row">
              <span className="ch-bar-label" style={{ color: dt.text }}>{d.label}</span>
              <div className="ch-bar-track" style={{ background: `${theme.primary}20`, borderRadius: dt.radius }}>
                <div className="ch-bar-fill" style={{ width: `${pct}%`, background: theme.primary, borderRadius: dt.radius }} />
              </div>
              <span className="ch-bar-val" style={{ color: theme.primary, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{d.value}</span>
            </div>
          );
        })}
      </div>
      <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
    </div>
  );
};

// ── FRAMEWORK ──────────────────────────────────────────────────────────────
const FrameworkSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-framework" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="fw-header">
      <h2 className="fw-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="fw-rule" style={{ background: theme.primary }} />
    </div>
    <div className="fw-layers">
      {(slide.layers || []).map((layer, i) => (
        <div key={i} className="fw-layer" style={{ background: dt.surface, border: `1px solid ${theme.primary}40`, borderRadius: dt.radius }}>
          <span className="fw-layer-title" style={{ color: theme.primary, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{layer.title}</span>
          <span className="fw-layer-desc" style={{ color: dt.muted }}>{layer.description || layer.desc}</span>
        </div>
      ))}
    </div>
    {slide.description && <p className="fw-body" style={{ color: dt.muted }}>{slide.description}</p>}
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── CHAPTER NUM ────────────────────────────────────────────────────────────
const ChapterNumSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-chapter-num" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="cn-left">
      <span className="cn-big-num" style={{ color: theme.primary, fontFamily: dt.fontMod === 'monospace' ? 'monospace' : 'inherit' }}>{slide.number || '01'}</span>
    </div>
    <div className="cn-right" style={{ background: dt.surface }}>
      <h2 className="cn-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="cn-rule" style={{ background: theme.primary }} />
      {slide.subtitle && <p className="cn-sub" style={{ color: dt.muted }}>{slide.subtitle}</p>}
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── TREE DIAGRAM ───────────────────────────────────────────────────────────
const TreeDiagramSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-tree" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="tr-header">
      <h2 className="tr-title" style={{ color: dt.text, textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="tr-rule" style={{ background: theme.primary }} />
    </div>
    <div className="tr-tree">
      <div className="tr-root" style={{ background: theme.primary, borderRadius: dt.radius }}>
        <span style={{ color: '#fff', fontWeight: 700, fontSize: 'clamp(0.65rem, 1.3vw, 0.95rem)' }}>{slide.root}</span>
      </div>
      <div className="tr-branches">
        {(slide.branches || []).map((branch, i) => (
          <div key={i} className="tr-branch">
            <div className="tr-connector" style={{ borderColor: theme.primary + '60' }} />
            <div className="tr-leaf" style={{ background: dt.surface, border: `1px solid ${theme.primary}40`, borderRadius: dt.radius }}>
              <span style={{ color: dt.text, fontSize: 'clamp(0.5rem, 0.95vw, 0.72rem)' }}>{branch}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── WHITEBOARD ─────────────────────────────────────────────────────────────
const WhiteboardSlide = ({ slide, theme, dt, n, total }) => (
  <div className="sl sl-whiteboard" style={{ background: dt.bg.startsWith('linear') ? dt.bg : dt.bg }}>
    <div className="wb-content" style={{ background: '#ffffff', borderRadius: `0 0 ${dt.radius} ${dt.radius}` }}>
      <h2 className="wb-title" style={{ color: '#1a1a1a', textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
      <div className="wb-notes">
        {(slide.notes || slide.bullets || []).map((note, i) => (
          <div key={i} className="wb-note" style={{ borderLeft: `3px solid ${theme.primary}` }}>
            <span style={{ color: '#333', fontSize: 'clamp(0.6rem, 1.1vw, 0.85rem)', lineHeight: 1.5 }}>{note}</span>
          </div>
        ))}
      </div>
    </div>
    <Footer n={n} total={total} accent={theme.primary} muted={dt.muted} />
  </div>
);

// ── COLOR BARS ─────────────────────────────────────────────────────────────
const ColorBarsSlide = ({ slide, theme, dt, n, total }) => {
  const items = slide.items || slide.topics || [];
  const colors = ['#0066CC', '#FF9900', '#99CC33', '#663399', '#CC3333'];
  return (
    <div className="sl sl-color-bars" style={{ background: '#F8F9FA' }}>
      <div className="cb-header">
        <h2 className="cb-title" style={{ color: '#212529', textTransform: dt.fontMod === 'uppercase' ? 'uppercase' : 'none' }}>{slide.title}</h2>
        <div className="cb-rule" style={{ background: '#0066CC' }} />
      </div>
      <div className="cb-bars">
        {items.map((item, i) => (
          <div key={i} className="cb-row" style={{ borderLeft: `5px solid ${colors[i % colors.length]}` }}>
            <span className="cb-num" style={{ color: colors[i % colors.length] }}>{String(i + 1).padStart(2, '0')}</span>
            <div className="cb-bar-fill" style={{ width: `${Math.max(30, 100 - i * 15)}%`, background: colors[i % colors.length] + '25' }}>
              <span className="cb-text" style={{ color: '#212529' }}>{typeof item === 'string' ? item : item.title || item.text}</span>
            </div>
          </div>
        ))}
      </div>
      <Footer n={n} total={total} accent="#0066CC" muted="rgba(33,37,41,0.5)" />
    </div>
  );
};

// ── DISPATCH ───────────────────────────────────────────────────────────────
const renderSlide = (slide, theme, dt, n, total) => {
  const props = { slide, theme, dt, n, total };
  switch (slide?.type) {
    case 'cover':              return <CoverSlide {...props} />;
    case 'bullets':            return <BulletsSlide {...props} />;
    case 'split':              return <SplitSlide {...props} />;
    case 'stat':               return <StatSlide {...props} />;
    case 'quote':              return <QuoteSlide {...props} />;
    case 'content':            return <BulletsSlide {...props} slide={{ ...slide, bullets: slide.content }} />;
    case 'agenda':             return <AgendaSlide {...props} />;
    case 'timeline-h':         return <TimelineHSlide {...props} />;
    case 'three-block':        return <ThreeBlockSlide {...props} />;
    case 'hex-grid':           return <HexGridSlide {...props} />;
    case 'percentage-circles': return <PercentageCirclesSlide {...props} />;
    case 'comparison-table':   return <ComparisonTableSlide {...props} />;
    case 'section-header':     return <SectionHeaderSlide {...props} />;
    case 'icon-list':          return <IconListSlide {...props} />;
    case 'thank-you':          return <ThankYouSlide {...props} />;
    case 'toc-spotlight':      return <TocSpotlightSlide {...props} />;
    case 'chart-slide':        return <ChartSlide {...props} />;
    case 'framework':          return <FrameworkSlide {...props} />;
    case 'chapter-num':        return <ChapterNumSlide {...props} />;
    case 'tree-diagram':       return <TreeDiagramSlide {...props} />;
    case 'whiteboard':         return <WhiteboardSlide {...props} />;
    case 'color-bars':         return <ColorBarsSlide {...props} />;
    default:                   return <BulletsSlide {...props} />;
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
      {type === 'agenda' && <>
        <div className="ep-field">
          <label>Agenda items (one per line)</label>
          <textarea rows={8} value={(slide.items || slide.topics || []).join('\n')}
            onChange={e => onChange('items', e.target.value.split('\n'))} />
        </div>
      </>}
      {type === 'toc-spotlight' && <>
        <div className="ep-field">
          <label>Topics (one per line)</label>
          <textarea rows={8} value={(slide.items || []).join('\n')}
            onChange={e => onChange('items', e.target.value.split('\n'))} />
        </div>
      </>}
      {type === 'timeline-h' && <>
        <div className="ep-field"><label>Accent</label><input value={slide.accent || ''} onChange={e => onChange('accent', e.target.value)} /></div>
        <div className="ep-field"><label>Stages (JSON)</label>
          <textarea rows={6} value={JSON.stringify(slide.items || slide.stages || [], null, 2)}
            onChange={e => { try { onChange('items', JSON.parse(e.target.value)); } catch {} }} />
        </div>
      </>}
      {type === 'three-block' && <>
        <div className="ep-field"><label>Blocks (JSON)</label>
          <textarea rows={8} value={JSON.stringify(slide.blocks || [], null, 2)}
            onChange={e => { try { onChange('blocks', JSON.parse(e.target.value)); } catch {} }} />
        </div>
      </>}
      {type === 'hex-grid' && <>
        <div className="ep-field"><label>Items (JSON)</label>
          <textarea rows={8} value={JSON.stringify(slide.items || [], null, 2)}
            onChange={e => { try { onChange('items', JSON.parse(e.target.value)); } catch {} }} />
        </div>
      </>}
      {type === 'percentage-circles' && <>
        <div className="ep-field"><label>Stats (JSON)</label>
          <textarea rows={6} value={JSON.stringify(slide.stats || [], null, 2)}
            onChange={e => { try { onChange('stats', JSON.parse(e.target.value)); } catch {} }} />
        </div>
      </>}
      {type === 'comparison-table' && <>
        <div className="ep-field"><label>Left Label</label><input value={slide.leftLabel || ''} onChange={e => onChange('leftLabel', e.target.value)} /></div>
        <div className="ep-field"><label>Right Label</label><input value={slide.rightLabel || ''} onChange={e => onChange('rightLabel', e.target.value)} /></div>
        <div className="ep-field"><label>Rows (JSON)</label>
          <textarea rows={8} value={JSON.stringify(slide.rows || [], null, 2)}
            onChange={e => { try { onChange('rows', JSON.parse(e.target.value)); } catch {} }} />
        </div>
      </>}
      {type === 'icon-list' && <>
        <div className="ep-field"><label>Items (JSON)</label>
          <textarea rows={8} value={JSON.stringify(slide.items || [], null, 2)}
            onChange={e => { try { onChange('items', JSON.parse(e.target.value)); } catch {} }} />
        </div>
      </>}
      {type === 'chart-slide' && <>
        <div className="ep-field"><label>Subtitle</label><input value={slide.subtitle || ''} onChange={e => onChange('subtitle', e.target.value)} /></div>
        <div className="ep-field"><label>Data (JSON)</label>
          <textarea rows={8} value={JSON.stringify(slide.data || slide.stats || [], null, 2)}
            onChange={e => { try { onChange('data', JSON.parse(e.target.value)); } catch {} }} />
        </div>
      </>}
      {type === 'framework' && <>
        <div className="ep-field"><label>Description</label><textarea rows={2} value={slide.description || ''} onChange={e => onChange('description', e.target.value)} /></div>
        <div className="ep-field"><label>Layers (JSON)</label>
          <textarea rows={8} value={JSON.stringify(slide.layers || [], null, 2)}
            onChange={e => { try { onChange('layers', JSON.parse(e.target.value)); } catch {} }} />
        </div>
      </>}
      {type === 'chapter-num' && <>
        <div className="ep-field"><label>Number</label><input value={slide.number || ''} onChange={e => onChange('number', e.target.value)} /></div>
        <div className="ep-field"><label>Subtitle</label><input value={slide.subtitle || ''} onChange={e => onChange('subtitle', e.target.value)} /></div>
      </>}
      {type === 'tree-diagram' && <>
        <div className="ep-field"><label>Root</label><input value={slide.root || ''} onChange={e => onChange('root', e.target.value)} /></div>
        <div className="ep-field"><label>Branches (JSON array)</label>
          <textarea rows={6} value={JSON.stringify(slide.branches || [], null, 2)}
            onChange={e => { try { onChange('branches', JSON.parse(e.target.value)); } catch {} }} />
        </div>
      </>}
      {type === 'whiteboard' && <>
        <div className="ep-field">
          <label>Notes (one per line)</label>
          <textarea rows={8} value={(slide.notes || slide.bullets || []).join('\n')}
            onChange={e => onChange('notes', e.target.value.split('\n'))} />
        </div>
      </>}
      {type === 'section-header' && <>
        <div className="ep-field"><label>Number</label><input value={slide.number || ''} onChange={e => onChange('number', e.target.value)} /></div>
        <div className="ep-field"><label>Subtitle</label><input value={slide.subtitle || ''} onChange={e => onChange('subtitle', e.target.value)} /></div>
      </>}
      {type === 'thank-you' && <>
        <div className="ep-field"><label>Icon</label><input value={slide.icon || ''} onChange={e => onChange('icon', e.target.value)} /></div>
        <div className="ep-field"><label>Subtitle</label><input value={slide.subtitle || ''} onChange={e => onChange('subtitle', e.target.value)} /></div>
        <div className="ep-field"><label>Contact</label><input value={slide.contact || ''} onChange={e => onChange('contact', e.target.value)} /></div>
      </>}
      {type === 'color-bars' && <>
        <div className="ep-field">
          <label>Topics (one per line)</label>
          <textarea rows={6} value={(slide.items || slide.topics || []).join('\n')}
            onChange={e => onChange('items', e.target.value.split('\n'))} />
        </div>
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
  const [dt, setDt] = useState(TEMPLATE_POOL[0]);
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
      setTheme({ primary: data.theme?.primary || TEMPLATE_POOL[0].primary });
      const seed = (topic.length * 7 + Math.random() * 100) | 0;
      const pickedTemplate = TEMPLATE_POOL[seed % TEMPLATE_POOL.length];
      setDt(pickedTemplate);
      setActiveIdx(0);
      setIsEditing(false);
    } catch {}
  };

  const handleEditChange = (field, value) => {
    const updated = [...slides];
    updated[activeIdx] = { ...updated[activeIdx], [field]: value };
    setSlides(updated);
  };

  const current = slides[activeIdx] || slides[0];

  // Ensure activeIdx is valid
  if (activeIdx >= slides.length && slides.length > 0) {
    setActiveIdx(0);
  }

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
                <span className="dt-name">Template: <strong>{dt.name}</strong></span>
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
              <p>8 unique templates — randomly selected per topic. Cover, agenda, timeline, charts, and more.</p>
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
