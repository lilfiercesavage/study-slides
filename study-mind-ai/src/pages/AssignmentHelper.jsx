import React, { useState } from 'react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { solveAssignment } from '../api/gemini';
import { useGemini } from '../hooks/useGemini';
import { exportTextToPDF } from '../utils/exportDocument';
import './AssignmentHelper.css';

const AssignmentHelper = () => {
  const [question, setQuestion] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [type, setType] = useState('Problem Solving');
  const [solution, setSolution] = useState(null);

  const { execute: findSolution, loading: isGenerating, error } = useGemini(solveAssignment);

  const handleSolve = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    setSolution(null);
    
    try {
      const res = await findSolution(question, type, subject);
      setSolution(res);
    } catch (err) {
      // Handled by hook UI
    }
  };

  const handleExportPDF = () => {
    if (solution) {
      const content = `Question: ${question}\n\nAnswer: ${solution.answer}\n\nExplanation:\n${solution.explanation.join('\n')}`;
      exportTextToPDF(content, `Assignment: ${subject}`, 'Assignment_Solution');
    }
  };

  return (
    <div className="page-container assignment-helper">
      <div className="ah-header">
        <h2>Assignment Helper</h2>
        <p>Get step-by-step explanations for your toughest questions.</p>
      </div>

      <div className="ah-layout">
        <div className="ah-input-panel">
          <Card className="ah-form-card">
            <form onSubmit={handleSolve}>
              <div className="form-group">
                <label>Question or Problem Statement</label>
                <textarea 
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Paste your assignment question here..."
                  rows={6}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Subject</label>
                  <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                    <option value="Computer Science">Computer Science</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Biology">Biology</option>
                    <option value="Literature">Literature</option>
                    <option value="History">History</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Type</label>
                  <select value={type} onChange={(e) => setType(e.target.value)}>
                    <option value="Problem Solving">Problem Solving</option>
                    <option value="Multiple Choice">Multiple Choice</option>
                    <option value="Short Answer">Short Answer</option>
                    <option value="Essay Planning">Essay Planning</option>
                    <option value="Code Debugging">Code Debugging</option>
                  </select>
                </div>
              </div>

              <Button type="submit" variant="primary" className="solve-btn" isLoading={isGenerating}>
                Generate Solution
              </Button>
            </form>
            {error && <div className="error-message" style={{color: '#ff5f56', marginTop: '1rem', fontSize: '0.9rem'}}>{error}</div>}
          </Card>
        </div>

        <div className="ah-output-panel">
          {solution ? (
            <Card className="solution-card">
              <div className="solution-header">
                <div className="concept-badge">{solution.concept}</div>
                <div className="solution-actions">
                  <Button variant="outline" onClick={handleExportPDF}>Save PDF</Button>
                </div>
              </div>

              <div className="solution-content">
                <div className="answer-section">
                  <h3>Direct Answer</h3>
                  <div className="answer-box">
                    {solution.answer}
                  </div>
                </div>

                <div className="explanation-section">
                  <h3>Step-by-Step Explanation</h3>
                  <div className="steps-container">
                    {solution.explanation.map((step, idx) => (
                      <div key={idx} className="step-item">
                        <div className="step-number">{idx + 1}</div>
                        <div className="step-text">{step}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">🎓</div>
              <h3>Ready to help</h3>
              <p>Submit a question on the left to get a detailed, step-by-step solution.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AssignmentHelper;
