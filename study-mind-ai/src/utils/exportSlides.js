import pptxgen from 'pptxgenjs';
import jsPDF from 'jspdf';

// ─── helpers ──────────────────────────────────────────────────────────────────
const h = (color) => (color || '6c63ff').replace('#', '');
const hexToRgb = (hex) => {
  const c = (hex || '#6c63ff').replace('#', '');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
};

// Bullet items for pptxgenjs
const makeBullets = (items) => items.map(b => ({
  text: b,
  options: { bullet: { type: 'bullet', indent: 15 }, breakLine: true },
}));

// ─── PPTX EXPORT ───────────────────────────────────────────────────────────────
export const exportToPPTX = async (slides, topic, theme = {}) => {
  if (!slides?.length) { alert('No slides to export.'); return; }

  const primary = h(theme.primary || '6c63ff');
  const darkBg  = h(theme.dark    || '0d0d1a');
  const textC   = h(theme.light   || 'ffffff');

  const pres = new pptxgen();
  pres.layout = 'LAYOUT_16x9';
  pres.author = 'Study Slides AI';
  pres.title  = topic;

  slides.forEach((slide, i) => {
    const s = pres.addSlide();
    const type = slide.type;

    // ── COVER ───────────────────────────────────────────────────────────────
    if (type === 'cover') {
      s.background = { color: darkBg };
      // left accent stripe
      s.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 0.3, h: 5.63, fill: { color: primary }, line: { type: 'none' } });
      // tag pill
      if (slide.tag) {
        s.addShape(pres.ShapeType.rect, { x: 0.5, y: 0.6, w: 2.4, h: 0.35, fill: { color: primary }, line: { type: 'none' } });
        s.addText(slide.tag, { x: 0.5, y: 0.6, w: 2.4, h: 0.35, fontSize: 9, color: 'FFFFFF', bold: true, align: 'center', valign: 'middle' });
      }
      // title
      s.addText(slide.title || '', { x: 0.5, y: 1.2, w: 9.0, h: 2.8, bold: true, fontSize: 46, color: textC, fontFace: 'Calibri', align: 'left', valign: 'top', wrap: true });
      // rule
      s.addShape(pres.ShapeType.rect, { x: 0.5, y: 4.0, w: 0.8, h: 0.08, fill: { color: primary }, line: { type: 'none' } });
      // subtitle
      if (slide.subtitle) {
        s.addText(slide.subtitle, { x: 0.5, y: 4.2, w: 8.8, h: 0.9, fontSize: 20, color: textC, fontFace: 'Calibri', align: 'left', valign: 'top', wrap: true });
      }

    // ── BULLETS ─────────────────────────────────────────────────────────────
    } else if (type === 'bullets' || type === 'content') {
      s.background = { color: darkBg };
      s.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 0.15, h: 5.63, fill: { color: primary }, line: { type: 'none' } });
      if (slide.accent) {
        s.addText(slide.accent, { x: 0.35, y: 0.3, w: 9.0, h: 0.3, fontSize: 9, color: primary, bold: true, fontFace: 'Calibri' });
      }
      s.addText(slide.title || '', { x: 0.35, y: 0.65, w: 9.0, h: 0.9, bold: true, fontSize: 28, color: textC, fontFace: 'Calibri', wrap: true });
      // rule
      s.addShape(pres.ShapeType.rect, { x: 0.35, y: 1.6, w: 0.5, h: 0.07, fill: { color: primary }, line: { type: 'none' } });
      const items = slide.bullets || slide.content || [];
      items.forEach((b, bi) => {
        const y = 1.85 + bi * 0.78;
        if (y > 5.1) return;
        // number badge
        s.addShape(pres.ShapeType.rect, { x: 0.35, y, w: 0.38, h: 0.38, fill: { color: 'FFFFFF', transparency: 90 }, line: { color: primary, w: 1 } });
        s.addText(String(bi + 1).padStart(2, '0'), { x: 0.35, y, w: 0.38, h: 0.38, fontSize: 9, color: primary, bold: true, align: 'center', valign: 'middle' });
        const lines = String(b);
        s.addText(lines, { x: 0.9, y: y + 0.02, w: 8.8, h: 0.7, fontSize: 16, color: textC, fontFace: 'Calibri', wrap: true, valign: 'top' });
      });

    // ── SPLIT ───────────────────────────────────────────────────────────────
    } else if (type === 'split') {
      s.background = { color: darkBg };
      // right half placeholder (gray box simulating image)
      s.addShape(pres.ShapeType.rect, { x: 5.0, y: 0, w: 5.0, h: 5.63, fill: { color: '1a1a2e' }, line: { type: 'none' } });
      s.addText('📷', { x: 5.0, y: 2.3, w: 5.0, h: 1.0, fontSize: 40, align: 'center' });
      s.addShape(pres.ShapeType.rect, { x: 0.35, y: 1.0, w: 0.5, h: 0.07, fill: { color: primary }, line: { type: 'none' } });
      s.addText(slide.title || '', { x: 0.35, y: 1.2, w: 4.4, h: 1.5, bold: true, fontSize: 26, color: textC, fontFace: 'Calibri', wrap: true });
      if (slide.body) {
        s.addText(slide.body, { x: 0.35, y: 2.9, w: 4.4, h: 2.0, fontSize: 15, color: `${textC}CC`, fontFace: 'Calibri', wrap: true, valign: 'top' });
      }

    // ── STAT ────────────────────────────────────────────────────────────────
    } else if (type === 'stat') {
      s.background = { color: darkBg };
      s.addText(slide.title || '', { x: 0.3, y: 0.25, w: 9.4, h: 0.7, bold: true, fontSize: 24, color: textC, fontFace: 'Calibri', align: 'center' });
      s.addShape(pres.ShapeType.rect, { x: 4.5, y: 1.05, w: 1.0, h: 0.07, fill: { color: primary }, line: { type: 'none' } });
      const stats = slide.stats || [];
      const colW = 10 / (stats.length || 1);
      stats.forEach((st, si) => {
        const x = si * colW + 0.3;
        s.addShape(pres.ShapeType.rect, { x, y: 1.4, w: colW - 0.4, h: 3.6, fill: { color: '111118' }, line: { color: primary, w: 0.5, transparency: 60 } });
        s.addText(st.value || '', { x, y: 1.6, w: colW - 0.4, h: 1.6, fontSize: 40, color: primary, bold: true, fontFace: 'Calibri', align: 'center', valign: 'middle' });
        s.addText(st.label || '', { x, y: 3.2, w: colW - 0.4, h: 0.5, fontSize: 13, color: textC, bold: true, fontFace: 'Calibri', align: 'center' });
        if (st.detail) {
          s.addText(st.detail, { x, y: 3.75, w: colW - 0.4, h: 0.8, fontSize: 11, color: `${textC}CC`, fontFace: 'Calibri', align: 'center', wrap: true });
        }
      });

    // ── QUOTE ───────────────────────────────────────────────────────────────
    } else if (type === 'quote') {
      s.background = { color: darkBg };
      s.addText('"', { x: 0.3, y: 0.1, w: 2, h: 1.6, fontSize: 100, color: primary, bold: true, fontFace: 'Georgia' });
      const qText = slide.quote || '';
      s.addText(qText, { x: 0.8, y: 1.2, w: 8.4, h: 2.6, fontSize: 22, color: textC, italic: true, fontFace: 'Calibri', wrap: true, align: 'center' });
      s.addShape(pres.ShapeType.rect, { x: 4.0, y: 3.9, w: 2.0, h: 0.07, fill: { color: primary }, line: { type: 'none' } });
      if (slide.attribution) {
        s.addText(slide.attribution, { x: 0.5, y: 4.1, w: 9.0, h: 0.5, fontSize: 14, color: textC, fontFace: 'Calibri', align: 'center' });
      }

    // ── THANK YOU ──────────────────────────────────────────────────────────
    } else if (type === 'thank-you') {
      s.background = { color: darkBg };
      s.addText('✓', { x: 0, y: 1.0, w: 10, h: 1.5, fontSize: 80, color: primary, align: 'center' });
      s.addText(slide.title || 'Thank You', { x: 0.5, y: 2.6, w: 9, h: 1.2, bold: true, fontSize: 40, color: textC, fontFace: 'Calibri', align: 'center', wrap: true });
      s.addShape(pres.ShapeType.rect, { x: 4.0, y: 3.8, w: 2.0, h: 0.07, fill: { color: primary }, line: { type: 'none' } });
      if (slide.subtitle) { s.addText(slide.subtitle, { x: 0.5, y: 4.0, w: 9, h: 0.6, fontSize: 16, color: textC, fontFace: 'Calibri', align: 'center', transparency: 40 }); }
      if (slide.contact) { s.addText(slide.contact, { x: 0.5, y: 4.6, w: 9, h: 0.5, fontSize: 12, color: textC, fontFace: 'Calibri', align: 'center', transparency: 60 }); }

    // ── GENERIC FALLBACK ───────────────────────────────────────────────────
    } else {
      s.background = { color: darkBg };
      s.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 0.15, h: 5.63, fill: { color: primary }, line: { type: 'none' } });
      s.addText(slide.title || '', { x: 0.35, y: 0.4, w: 9.0, h: 1.0, bold: true, fontSize: 28, color: textC, fontFace: 'Calibri', wrap: true });
      s.addShape(pres.ShapeType.rect, { x: 0.35, y: 1.4, w: 0.5, h: 0.07, fill: { color: primary }, line: { type: 'none' } });
      const items = slide.items || slide.bullets || slide.topics || [];
      items.slice(0, 8).forEach((b, bi) => {
        const y = 1.7 + bi * 0.48;
        if (y > 5.0) return;
        const text = typeof b === 'string' ? b : (b.title || b.label || b.text || '');
        s.addText(`${bi + 1}. ${text}`, { x: 0.35, y, w: 9.2, h: 0.45, fontSize: 14, color: textC, fontFace: 'Calibri', wrap: true });
      });
    }

    // slide number badge (every slide)
    s.addText(`${i + 1}`, { x: 9.4, y: 5.2, w: 0.5, h: 0.35, fontSize: 9, color: textC, align: 'right', transparency: 50 });
  });

  try {
    const filename = `${(topic || 'Presentation').replace(/[^a-z0-9]/gi, '_')}_Slides.pptx`;
    await pres.writeFile({ fileName: filename });
  } catch (err) {
    console.error('PPTX export error:', err);
    alert('PPTX export failed: ' + err.message);
  }
};

// ─── PDF EXPORT ────────────────────────────────────────────────────────────────
export const exportToPDF = (slides, topic, theme = {}) => {
  if (!slides?.length) { alert('No slides to export.'); return; }

  const [pr, pg, pb] = hexToRgb(theme.primary || '#6c63ff');
  const [dr, dg, db] = hexToRgb(theme.dark    || '#0d0d1a');
  const [tr, tg, tb] = hexToRgb(theme.light   || '#ffffff');
  const W = 297, H = 167;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [W, H] });
  doc.setFont('helvetica');

  slides.forEach((slide, i) => {
    if (i > 0) doc.addPage();
    const type = slide.type;
    // dark background for all
    doc.setFillColor(dr, dg, db); doc.rect(0, 0, W, H, 'F');

    // ── COVER ─────────────────────────────────────────────────────────────
    if (type === 'cover') {
      // left stripe
      doc.setFillColor(pr, pg, pb); doc.rect(0, 0, 8, H, 'F');
      // tag
      if (slide.tag) {
        doc.setFillColor(pr, pg, pb); doc.roundedRect(14, 14, 60, 8, 2, 2, 'F');
        doc.setFontSize(8); doc.setFont('helvetica', 'bold'); doc.setTextColor(255,255,255);
        doc.text(slide.tag.toUpperCase(), 44, 19.5, { align: 'center' });
      }
      // title
      doc.setFont('helvetica', 'bold'); doc.setFontSize(40);
      doc.setTextColor(tr, tg, tb);
      const tl = doc.splitTextToSize(slide.title || '', 180);
      doc.text(tl, 14, 40);
      // rule
      doc.setFillColor(pr, pg, pb); doc.rect(14, 40 + tl.length * 18, 20, 2, 'F');
      // subtitle
      if (slide.subtitle) {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(16);
        doc.setTextColor(tr, tg, tb);
        const sl = doc.splitTextToSize(slide.subtitle, 180);
        doc.text(sl, 14, 46 + tl.length * 18);
      }

    // ── BULLETS ───────────────────────────────────────────────────────────
    } else if (type === 'bullets' || type === 'content') {
      doc.setFillColor(pr, pg, pb); doc.rect(0, 0, 4, H, 'F');
      if (slide.accent) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8);
        doc.setTextColor(pr, pg, pb);
        doc.text(slide.accent.toUpperCase(), 9, 14);
      }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
      doc.setTextColor(tr, tg, tb);
      doc.text(slide.title || '', 9, 26, { maxWidth: 277 });
      doc.setFillColor(pr, pg, pb); doc.rect(9, 30, 16, 1.5, 'F');

      const items = slide.bullets || slide.content || [];
      let y = 40;
      items.forEach((b, bi) => {
        if (y > 150) return;
        // badge
        doc.setFillColor(pr, pg, pb); doc.setDrawColor(pr, pg, pb);
        doc.roundedRect(9, y - 4.5, 10, 6, 1, 1, 'D');
        doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(pr, pg, pb);
        doc.text(String(bi + 1).padStart(2, '0'), 14, y, { align: 'center' });
        doc.setFont('helvetica', 'normal'); doc.setFontSize(13.5); doc.setTextColor(tr, tg, tb);
        const lines = doc.splitTextToSize(String(b), 255);
        doc.text(lines, 23, y);
        y += lines.length * 7.5 + 5;
      });

    // ── SPLIT ─────────────────────────────────────────────────────────────
    } else if (type === 'split') {
      // right placeholder
      doc.setFillColor(20, 20, 40); doc.rect(148, 0, 149, H, 'F');
      doc.setFontSize(30); doc.setTextColor(80, 80, 120);
      doc.text('📷', W / 2 + 30, H / 2 + 5, { align: 'center' });
      // rule
      doc.setFillColor(pr, pg, pb); doc.rect(10, 35, 16, 1.5, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(tr, tg, tb);
      const t = doc.splitTextToSize(slide.title || '', 130);
      doc.text(t, 10, 45);
      if (slide.body) {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(12);
        doc.setTextColor(tr, tg, tb); doc.setGState(doc.GState({ opacity: 0.75 }));
        const bl = doc.splitTextToSize(slide.body, 130);
        doc.text(bl, 10, 50 + t.length * 11);
        doc.setGState(doc.GState({ opacity: 1 }));
      }

    // ── STAT ──────────────────────────────────────────────────────────────
    } else if (type === 'stat') {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(tr, tg, tb);
      doc.text(slide.title || '', W / 2, 20, { align: 'center' });
      doc.setFillColor(pr, pg, pb); doc.rect(W/2 - 14, 24, 28, 1.5, 'F');
      const stats = slide.stats || [];
      const colW = (W - 20) / (stats.length || 1);
      stats.forEach((st, si) => {
        const x = 10 + si * colW;
        doc.setFillColor(15, 15, 30); doc.rect(x, 32, colW - 6, 110, 'F');
        doc.setFillColor(pr, pg, pb); doc.setGState(doc.GState({ opacity: 0.25 }));
        doc.rect(x, 32, colW - 6, 110, 'F');
        doc.setGState(doc.GState({ opacity: 1 }));
        doc.setTextColor(pr, pg, pb); doc.setFont('helvetica', 'bold'); doc.setFontSize(36);
        doc.text(st.value || '', x + (colW - 6) / 2, 75, { align: 'center' });
        doc.setTextColor(tr, tg, tb); doc.setFontSize(12);
        doc.text(st.label || '', x + (colW - 6) / 2, 95, { align: 'center' });
        if (st.detail) {
          doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
          doc.setTextColor(tr, tg, tb); doc.setGState(doc.GState({ opacity: 0.6 }));
          const dl = doc.splitTextToSize(st.detail, colW - 12);
          doc.text(dl, x + (colW - 6) / 2, 108, { align: 'center' });
          doc.setGState(doc.GState({ opacity: 1 }));
        }
      });

    // ── QUOTE ─────────────────────────────────────────────────────────────
    } else if (type === 'quote') {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(80); doc.setTextColor(pr, pg, pb);
      doc.text('"', 10, 55);
      doc.setFont('helvetica', 'bolditalic'); doc.setFontSize(20); doc.setTextColor(tr, tg, tb);
      const ql = doc.splitTextToSize(slide.quote || '', 240);
      doc.text(ql, W / 2, 55, { align: 'center', maxWidth: 240 });
      doc.setFillColor(pr, pg, pb); doc.rect(W/2 - 14, 62 + ql.length * 11, 28, 1.5, 'F');
      if (slide.attribution) {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(12); doc.setTextColor(tr, tg, tb);
        doc.setGState(doc.GState({ opacity: 0.7 }));
        doc.text(slide.attribution, W / 2, 70 + ql.length * 11, { align: 'center' });
        doc.setGState(doc.GState({ opacity: 1 }));
      }
    } else {
      doc.setFillColor(pr, pg, pb); doc.rect(0, 0, 4, H, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(tr, tg, tb);
      doc.text(slide.title || '', 9, 26, { maxWidth: 270 });
      doc.setFillColor(pr, pg, pb); doc.rect(9, 30, 16, 1.5, 'F');
      const items = slide.items || slide.bullets || slide.topics || [];
      let y = 42;
      items.slice(0, 10).forEach((b, bi) => {
        const text = typeof b === 'string' ? b : (b.title || b.label || b.text || '');
        doc.setFont('helvetica', 'normal'); doc.setFontSize(13);
        doc.setTextColor(tr, tg, tb); doc.setGState(doc.GState({ opacity: 0.85 }));
        const lines = doc.splitTextToSize(`${bi + 1}. ${text}`, 260);
        doc.text(lines, 9, y); y += lines.length * 7 + 4;
      });
    }

    // slide number
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.setTextColor(tr, tg, tb); doc.setGState(doc.GState({ opacity: 0.35 }));
    doc.text(`${i + 1} / ${slides.length}`, W - 8, H - 6, { align: 'right' });
    doc.setGState(doc.GState({ opacity: 1 }));
  });

  const filename = `${(topic || 'Presentation').replace(/[^a-z0-9]/gi, '_')}_Slides.pdf`;
  doc.save(filename);
};
