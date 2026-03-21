const API_BASE = '/api/ai';

const callAI = async (action, data) => {
  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, data }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'API error');
  return json.result;
};

// ─── Feature functions ───────────────────────────────────────────────────────

// 1. Slide Creator
export const generateSlides = async (topic, count, tone, referenceText = '') => {
  return await callAI('generateSlides', { topic, count, tone, referenceText });
};

// 2. Study Chat
export const chatWithAssistant = async (history, message) => {
  return await callAI('chat', { history, message });
};

// 3. Paper Writer
export const generatePaper = async (topic, type, level, wordCount, citationStyle) => {
  return await callAI('generatePaper', { topic, type, level, wordCount, citationStyle });
};

// 4. Assignment Helper
export const solveAssignment = async (question, type, subject) => {
  return await callAI('solveAssignment', { question, type, subject });
};

// 5. Document Enhancer
export const enhanceDocument = async (text, enhancement) => {
  return await callAI('enhanceDocument', { text, enhancement });
};
