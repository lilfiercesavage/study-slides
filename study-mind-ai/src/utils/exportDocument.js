import jsPDF from 'jspdf';

// ─── Markdown → jsPDF renderer ────────────────────────────────────────────────
const renderMarkdownToPDF = (doc, text, startY, margin, maxWidth) => {
  let y = startY;
  const lines = text.split('\n');
  for (const line of lines) {
    if (y > 280) { doc.addPage(); y = 15; }
    if (line.startsWith('# ')) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(17);
      const w = doc.splitTextToSize(line.replace(/^# /, ''), maxWidth);
      doc.text(w, margin, y); y += w.length * 9 + 5;
    } else if (line.startsWith('## ')) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
      const w = doc.splitTextToSize(line.replace(/^## /, ''), maxWidth);
      doc.text(w, margin, y); y += w.length * 8 + 4;
    } else if (line.startsWith('### ')) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
      const w = doc.splitTextToSize(line.replace(/^### /, ''), maxWidth);
      doc.text(w, margin, y); y += w.length * 7 + 3;
    } else {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
      const cleaned = line.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1');
      if (!cleaned.trim()) { y += 4; } else {
        const w = doc.splitTextToSize(cleaned, maxWidth);
        doc.text(w, margin, y); y += w.length * 6.5 + 1.5;
      }
    }
  }
  return y;
};

export const exportTextToPDF = (text, title, filename) => {
  const doc = new jsPDF();
  const margin = 15, maxWidth = 180;
  doc.setFontSize(22); doc.setFont('helvetica', 'bold');
  const tl = doc.splitTextToSize(title, maxWidth);
  doc.text(tl, margin, 20);
  renderMarkdownToPDF(doc, text, 20 + tl.length * 10 + 6, margin, maxWidth);
  doc.save(`${filename || 'Document'}.pdf`);
};

// ─── Markdown → RTF (proper Word-readable format) ─────────────────────────────
// RTF is natively supported by MS Word, no schema tricks needed
const mdToRtf = (text, title) => {
  const escape = (s) => s
    .replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}')
    .replace(/[^\x00-\x7F]/g, (c) => `\\u${c.charCodeAt(0)}?`);

  const lines = text.split('\n');
  let rtfBody = `{\\pard\\sb480\\sa120\\b\\fs44 ${escape(title)}\\par}\n`;

  for (const line of lines) {
    if (line.startsWith('# ')) {
      rtfBody += `{\\pard\\sb360\\sa120\\b\\fs36 ${escape(line.replace(/^# /, ''))}\\par}\n`;
    } else if (line.startsWith('## ')) {
      rtfBody += `{\\pard\\sb280\\sa100\\b\\fs28 ${escape(line.replace(/^## /, ''))}\\par}\n`;
    } else if (line.startsWith('### ')) {
      rtfBody += `{\\pard\\sb200\\sa80\\b\\fs24 ${escape(line.replace(/^### /, ''))}\\par}\n`;
    } else if (!line.trim()) {
      rtfBody += `{\\pard\\sa80 \\par}\n`;
    } else {
      // Handle **bold** inline
      const parts = line.split(/(\*\*.*?\*\*)/g);
      let rowRtf = '{\\pard\\sa100\\fs22 ';
      for (const p of parts) {
        if (p.startsWith('**') && p.endsWith('**')) {
          rowRtf += `\\b ${escape(p.slice(2, -2))}\\b0 `;
        } else {
          rowRtf += escape(p);
        }
      }
      rowRtf += '\\par}\n';
      rtfBody += rowRtf;
    }
  }

  return `{\\rtf1\\ansi\\deff0\n` +
    `{\\fonttbl{\\f0 Calibri;}{\\f1 Arial;}}\n` +
    `{\\colortbl ;\\red0\\green0\\blue0;}\n` +
    `\\widowctrl\\hyphauto\\ftnbj\n` +
    `\\margl1800\\margr1800\\margt1440\\margb1440\n` +
    rtfBody +
    `}`;
};

export const exportToDOCX = (text, title, filename) => {
  const rtf = mdToRtf(text, title);
  // .rtf files open natively in MS Word with full formatting
  const blob = new Blob([rtf], { type: 'application/rtf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename || 'Document'}.rtf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
