import { GoogleGenerativeAI } from '@google/generative-ai';

const geminiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
const groqKey = process.env.VITE_GROQ_API_KEY || process.env.GROQ_API_KEY;

console.log('[DEBUG] Gemini key present:', !!geminiKey);
console.log('[DEBUG] Groq key present:', !!groqKey);

let genAI = null;
if (geminiKey && geminiKey.startsWith('AIza')) {
  genAI = new GoogleGenerativeAI(geminiKey);
}

const tryGemini = async (systemPrompt, messages, requireJson) => {
  if (!genAI) return null;
  const modelOpts = { model: 'gemini-2.0-flash' };
  if (systemPrompt) modelOpts.systemInstruction = systemPrompt;
  if (requireJson) modelOpts.generationConfig = { responseMimeType: 'application/json' };

  const model = genAI.getGenerativeModel(modelOpts);
  const formatted = messages.map(m => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.content }],
  }));
  const chat = model.startChat({ history: formatted.slice(0, -1) });
  const result = await chat.sendMessage(formatted[formatted.length - 1].parts[0].text);
  return result.response.text();
};

const tryGroq = async (systemPrompt, messages, requireJson) => {
  if (!groqKey || groqKey.includes('your_')) return null;

  const groqMessages = [];
  if (systemPrompt) groqMessages.push({ role: 'system', content: systemPrompt });
  for (const m of messages) {
    groqMessages.push({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content });
  }

  let body = {
    model: 'llama-3.3-70b-versatile',
    messages: groqMessages,
    max_tokens: 4096,
    temperature: 0.7,
  };
  if (requireJson) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${groqKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (res.status === 429) throw new Error('Groq rate limit reached. Please wait a moment.');
    throw new Error(err.error?.message || `Groq API error (HTTP ${res.status})`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
};

const executeWithFallback = async (systemPrompt, messages, requireJson = false) => {
  if (!geminiKey && !groqKey) {
    throw new Error('No AI API key configured');
  }

  try {
    const result = await tryGemini(systemPrompt, messages, requireJson);
    if (result !== null) return result;
  } catch (e) {
    const isQuotaError =
      e?.status === 429 ||
      (e?.message && (e.message.includes('429') || e.message.toLowerCase().includes('quota') || e.message.toLowerCase().includes('resource exhausted')));
    if (isQuotaError) {
      console.warn('[AI] Gemini quota error, falling back to Groq...');
    } else {
      console.warn('[AI] Gemini error:', e?.message || e, '— falling back to Groq...');
    }
  }

  try {
    const result = await tryGroq(systemPrompt, messages, requireJson);
    if (result !== null) return result;
  } catch (e) {
    console.warn('[AI] Groq error:', e?.message || e);
    throw e;
  }

  throw new Error('All AI providers failed or are unconfigured');
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { action, data } = req.body;
    let result;

    switch (action) {
      case 'generateSlides': {
        const { topic, count, tone, referenceText } = data;
        const prompt = `You are a world-class presentation designer. Create ${count} slides on "${topic}" with tone "${tone}".
${referenceText ? `Use this reference material:\n${referenceText}` : ''}

Return valid JSON with theme and slides array. Use 14+ slide types from this pool (MUST use "thank-you" as the FINAL slide):

1. cover — title slide: {type:"cover", title, subtitle?, tag?, imageKeyword?}
2. agenda — numbered topic list: {type:"agenda", title, items:[]}
3. toc-spotlight — table of contents with active highlight: {type:"toc-spotlight", title, items:[], activeIndex?:number}
4. bullets — content with bullet points: {type:"bullets", title, accent?, bullets:[]}
5. three-block — 3 side-by-side content blocks: {type:"three-block", title, blocks:[{icon?,title,body}]}
6. hex-grid — hexagonal icon grid: {type:"hex-grid", title, items:[{icon?,label,description?}]}
7. icon-list — icon + text rows: {type:"icon-list", title, accent?, items:[{icon?,title,description?}]}
8. percentage-circles — circular progress indicators: {type:"percentage-circles", title, stats:[{value,label,detail?}]}
9. timeline-h — horizontal timeline: {type:"timeline-h", title, accent?, items:[{label,description}]}
10. chart-slide — bar chart visualization: {type:"chart-slide", title, subtitle?, data:[{label,value}]}
11. comparison-table — two-column comparison: {type:"comparison-table", title, leftLabel?,rightLabel?,rows:[{left,right}]}
12. framework — conceptual framework layers: {type:"framework", title, description?, layers:[{title,description}]}
13. chapter-num — numbered chapter divider: {type:"chapter-num", number,title, subtitle?}
14. tree-diagram — tree/branch structure: {type:"tree-diagram", title, root, branches:[]}
15. whiteboard — free-form notes: {type:"whiteboard", title, notes:[]}
16. section-header — bold section divider: {type:"section-header", number?,title, subtitle?}
17. quote — quote with attribution: {type:"quote", quote, attribution?, context?}
18. split — image + text: {type:"split", title, body, imageKeyword?}
19. stat — key statistics: {type:"stat", title, stats:[{value,label,detail?}]}
20. thank-you — closing slide: {type:"thank-you", title?:"Thank You", subtitle?, icon?, contact?}

Theme: {primary: "#hexcolor"} — pick a color that fits the topic and tone.
IMPORTANT: Always use "thank-you" as the last slide. Use 3-5 different slide types throughout.`;
        const text = await executeWithFallback('You output valid JSON only.', [{ role: 'user', content: prompt }], true);
        result = JSON.parse(text.replace(/^```(?:json)?/m, '').replace(/```$/m, '').trim());
        break;
      }
      case 'chat': {
        const { history, message } = data;
        const formatted = history.map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));
        formatted.push({ role: 'user', content: message });
        result = await executeWithFallback('You are StudyMind AI, an expert academic tutor.', formatted, false);
        break;
      }
      case 'generatePaper': {
        const { topic, type, level, wordCount, citationStyle } = data;
        const prompt = `Write a ${wordCount} word ${type} on "${topic}" for ${level} level with ${citationStyle} citations.`;
        result = await executeWithFallback(null, [{ role: 'user', content: prompt }], false);
        break;
      }
      case 'solveAssignment': {
        const { question, type, subject } = data;
        const prompt = `Solve this ${type} question: "${question}". Return JSON: { "answer": "...", "explanation": ["step1","step2"], "concept": "..." }`;
        const text = await executeWithFallback('You reply in JSON only.', [{ role: 'user', content: prompt }], true);
        result = JSON.parse(text.replace(/^```(?:json)?/m, '').replace(/```$/m, '').trim());
        break;
      }
      case 'enhanceDocument': {
        const { text, enhancement } = data;
        let prompt = '';
        if (enhancement === 'Summarize') prompt = `Summarize: ${text}`;
        else if (enhancement === 'Simplify') prompt = `Simplify: ${text}`;
        else if (enhancement === 'Translate') prompt = `Translate to English: ${text}`;
        result = await executeWithFallback(null, [{ role: 'user', content: prompt }], false);
        break;
      }
      default:
        throw new Error('Unknown action');
    }

    res.status(200).json({ result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}