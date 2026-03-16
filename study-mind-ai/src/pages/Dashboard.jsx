import React from 'react';
import { Link } from 'react-router-dom';
import Card from '../components/ui/Card';
import './Dashboard.css';

const Dashboard = () => {
  // Mock data for recent sessions
  const recentDocs = [
    { id: 1, type: 'slides', title: 'Biology 101: Cell Structure', date: '2 hours ago' },
    { id: 2, type: 'chat', title: 'Calculus Integration Rules', date: 'Yesterday' },
    { id: 3, type: 'paper', title: 'Ethics in AI Development', date: 'Oct 12' },
    { id: 4, type: 'assignment', title: 'Physics Kinematics Set 4', date: 'Oct 10' },
  ];

  return (
    <div className="page-container dashboard">
      <div className="dash-header">
        <div className="dash-greeting">
          <h2>Welcome back, Student! 👋</h2>
          <p>Ready to crush your next assignment?</p>
        </div>
        <div className="dash-stats">
          <div className="stat-card">
            <span className="stat-value">12</span>
            <span className="stat-label">Slides Created</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">8</span>
            <span className="stat-label">Papers Drafted</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">45</span>
            <span className="stat-label">Questions Solved</span>
          </div>
        </div>
      </div>

      <div className="dash-section">
        <h3>Create New</h3>
        <div className="action-grid">
          <Link to="/slides" className="action-card-link">
            <Card className="action-card color-purple">
              <div className="ac-icon">📊</div>
              <h4>Slide Deck</h4>
              <p>Generate presentation slides from any topic.</p>
            </Card>
          </Link>
          
          <Link to="/chat" className="action-card-link">
            <Card className="action-card color-teal">
              <div className="ac-icon">💬</div>
              <h4>Study Chat</h4>
              <p>Talk to your personal AI study tutor.</p>
            </Card>
          </Link>
          
          <Link to="/paper" className="action-card-link">
            <Card className="action-card color-blue">
              <div className="ac-icon">📝</div>
              <h4>Write Paper</h4>
              <p>Draft academic essays and reports.</p>
            </Card>
          </Link>
          
          <Link to="/assignment" className="action-card-link">
            <Card className="action-card color-orange">
              <div className="ac-icon">💡</div>
              <h4>Solve Assignment</h4>
              <p>Get step-by-step answers to problems.</p>
            </Card>
          </Link>

          <Link to="/converter" className="action-card-link">
            <Card className="action-card color-green">
              <div className="ac-icon">🔄</div>
              <h4>Convert Document</h4>
              <p>Upload, convert, and enhance files.</p>
            </Card>
          </Link>
        </div>
      </div>

      <div className="dash-section">
        <div className="section-header-row">
          <h3>Recent Documents</h3>
          <button className="view-all-btn">View All</button>
        </div>
        
        <div className="recent-grid">
          {recentDocs.map(doc => (
            <Card key={doc.id} className="recent-card">
              <div className={`doc-icon type-${doc.type}`}>
                {doc.type === 'slides' && '📊'}
                {doc.type === 'chat' && '💬'}
                {doc.type === 'paper' && '📝'}
                {doc.type === 'assignment' && '💡'}
                {doc.type === 'converter' && '🔄'}
              </div>
              <div className="doc-info">
                <h4>{doc.title}</h4>
                <span>{doc.date}</span>
              </div>
              <button className="doc-action">⋮</button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
