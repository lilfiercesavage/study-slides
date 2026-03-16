import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import './Landing.css';

const Landing = () => {
  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <h1 className="hero-title">
            Your AI-Powered <br />
            <span className="text-gradient">Academic Co-Pilot</span>
          </h1>
          <p className="hero-subtitle">
            Study smarter, not harder. Instantly generate presentations, write papers, solve complex assignments, and chat with an AI tutor designed for students.
          </p>
          <div className="hero-actions">
            <Link to="/dashboard">
              <Button variant="primary" className="hero-btn">Get Started Free</Button>
            </Link>
            <Button variant="outline" className="hero-btn">See Demo</Button>
          </div>
        </div>
        
        <div className="hero-visual">
          <div className="floating-card-group">
            <Card glow className="floating-card card-1">
              <div className="card-mock-header">
                <span className="dot dot-red"></span>
                <span className="dot dot-yellow"></span>
                <span className="dot dot-green"></span>
              </div>
              <h4>Biology 101 Notes</h4>
              <div className="mock-line line-1"></div>
              <div className="mock-line line-2"></div>
              <div className="mock-line line-3"></div>
            </Card>
            <Card className="floating-card card-2">
              <div className="mock-icon">📊</div>
              <h4>Generate Slides</h4>
            </Card>
            <Card className="floating-card card-3">
              <div className="mock-icon">✍️</div>
              <h4>Write Essay</h4>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="section-header">
          <h2>Transform Your Workflow</h2>
          <p>Five powerful tools tailored for academic success</p>
        </div>
        
        <div className="features-grid">
          <Link to="/slides" className="feature-card-link">
            <Card glow className="feature-card">
              <div className="feature-icon">📑</div>
              <h3>Slide Creator</h3>
              <p>Generate beautifully structured presentation slides from any topic or document in seconds.</p>
              <div className="feature-link">Try Slide Creator →</div>
            </Card>
          </Link>
          
          <Link to="/chat" className="feature-card-link">
            <Card glow className="feature-card">
              <div className="feature-icon">💬</div>
              <h3>Study Assistant</h3>
              <p>A conversational AI tutor to explain complex concepts, test your knowledge, and summarize notes.</p>
              <div className="feature-link">Try Study Chat →</div>
            </Card>
          </Link>
          
          <Link to="/paper" className="feature-card-link">
            <Card glow className="feature-card">
              <div className="feature-icon">📝</div>
              <h3>Paper Writer</h3>
              <p>Draft high-quality essays, reports, and literature reviews complete with citations.</p>
              <div className="feature-link">Try Paper Writer →</div>
            </Card>
          </Link>
          
          <Link to="/assignment" className="feature-card-link">
            <Card glow className="feature-card">
              <div className="feature-icon">💡</div>
              <h3>Assignment Helper</h3>
              <p>Get step-by-step explanations and answers for your toughest assignment questions.</p>
              <div className="feature-link">Try Assignment Helper →</div>
            </Card>
          </Link>
          
          <Link to="/converter" className="feature-card-link">
            <Card glow className="feature-card">
              <div className="feature-icon">🔄</div>
              <h3>Document Converter</h3>
              <p>Convert and enhance files with AI summarization and targeted formatting adjustments.</p>
              <div className="feature-link">Try Document Converter →</div>
            </Card>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-content">
          <div className="footer-brand">
            <span className="logo-icon">🎞️</span>
            <span className="logo-text">Study Slides AI</span>
            <p className="footer-tagline">Empowering students with AI.</p>
          </div>
          <div className="footer-links">
            <div className="link-column">
              <h4>Tools</h4>
              <Link to="/slides">Slide Creator</Link>
              <Link to="/chat">Study Chat</Link>
              <Link to="/paper">Paper Writer</Link>
            </div>
            <div className="link-column">
              <h4>Company</h4>
              <a href="#">About</a>
              <a href="#">Pricing</a>
              <a href="#">Contact</a>
            </div>
            <div className="link-column">
              <h4>Legal</h4>
              <a href="#">Privacy Policy</a>
              <a href="#">Terms of Service</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} Study Slides AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
