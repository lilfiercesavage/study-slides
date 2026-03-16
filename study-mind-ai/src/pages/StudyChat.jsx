import React, { useState, useRef, useEffect } from 'react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ReactMarkdown from 'react-markdown';
import { chatWithAssistant } from '../api/gemini';
import { useGemini } from '../hooks/useGemini';
import { exportTextToPDF } from '../utils/exportDocument';
import './StudyChat.css';

const INITIAL_CHAT = [
  { id: 1, sender: 'ai', text: 'Hi there! I am your AI Study Assistant. What topic are we diving into today?' },
];

const StudyChat = () => {
  const [messages, setMessages] = useState(INITIAL_CHAT);
  const [inputVal, setInputVal] = useState('');
  const [mode, setMode] = useState('Explain');
  
  const { execute: sendMessage, loading: isTyping } = useGemini(chatWithAssistant);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputVal.trim() || isTyping) return;

    const userText = inputVal;
    const userMsg = { id: Date.now(), sender: 'user', text: userText };
    setMessages(prev => [...prev, userMsg]);
    setInputVal('');

    try {
      let contextMsg = userText;
      if (mode !== 'Explain') {
        contextMsg = `[Mode: ${mode}] ${userText}`;
      }

      // We only pass the actual history, skipping the hardcoded first message
      const apiHistory = messages.slice(1);
      
      const responseText = await sendMessage(apiHistory, contextMsg);
      const aiMsg = { id: Date.now() + 1, sender: 'ai', text: responseText };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'ai', text: `❌ Error: ${err.message}` }]);
    }
  };

  const handleExportPDF = () => {
    const chatText = messages.map(m => `${m.sender.toUpperCase()}:\n${m.text}\n`).join('\n');
    exportTextToPDF(chatText, 'Study Chat History', 'Study_Chat_Transcript');
  };

  return (
    <div className="page-container study-chat">
      <div className="chat-layout">
        <div className="chat-main">
          <Card className="chat-window">
            
            <div className="chat-header">
              <div className="chat-title">
                <span className="ai-avatar">🤖</span>
                <div>
                  <h3>Study Assistant</h3>
                  <span className="chat-status">Online</span>
                </div>
              </div>
              <div className="chat-controls">
                <select className="mode-select" value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="Explain">💡 Explain Concept</option>
                  <option value="Quiz Me">🎯 Quiz Me</option>
                  <option value="Summarize">📝 Summarize Notes</option>
                  <option value="Deep Dive">🔍 Deep Dive</option>
                </select>
                <Button variant="outline" className="export-chat-btn" onClick={handleExportPDF}>Save PDF</Button>
              </div>
            </div>

            <div className="messages-area">
              {messages.map(msg => (
                <div key={msg.id} className={`message-wrapper ${msg.sender === 'user' ? 'user' : 'ai'}`}>
                  <div className={`message-bubble ${msg.sender === 'ai' ? 'markdown-body' : ''}`}>
                    {msg.sender === 'ai' ? (
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    ) : (
                      msg.text
                    )}
                  </div>
                </div>
              ))}
              
              {isTyping && (
                <div className="message-wrapper ai typing-indicator">
                  <div className="message-bubble">
                    <span className="dot"></span>
                    <span className="dot"></span>
                    <span className="dot"></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="chat-input-area">
              <form onSubmit={handleSend} className="chat-form">
                <button type="button" className="attach-btn" title="Upload document context">
                  📎
                </button>
                <input 
                  type="text" 
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder="Ask a question or paste your notes here..."
                  className="chat-input"
                />
                <Button type="submit" variant="primary" className="send-btn" disabled={!inputVal.trim() || isTyping}>
                  Send
                </Button>
              </form>
              <div className="chat-hint">
                Current Mode: <strong>{mode}</strong>
              </div>
            </div>

          </Card>
        </div>
      </div>
    </div>
  );
};

export default StudyChat;
