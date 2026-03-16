import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import SlideCreator from './pages/SlideCreator';
import StudyChat from './pages/StudyChat';
import PaperWriter from './pages/PaperWriter';
import AssignmentHelper from './pages/AssignmentHelper';
import DocumentConverter from './pages/DocumentConverter';

function App() {
  return (
    <Router>
      <div className="app-container">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/slides" element={<SlideCreator />} />
            <Route path="/chat" element={<StudyChat />} />
            <Route path="/paper" element={<PaperWriter />} />
            <Route path="/assignment" element={<AssignmentHelper />} />
            <Route path="/converter" element={<DocumentConverter />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
