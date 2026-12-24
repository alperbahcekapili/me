import React from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import BikeWorld from './components/BikeWorld';
import Home from './components/Home';
import PortfolioGrid from './components/PortfolioGrid';
import Presentation from './components/Presentation';
import AtilimPresentation from './components/AtilimPresentation';
import BlogPost from './components/BlogPost';
import Writings from './components/Writings';
import WritingDetail from './components/WritingDetail';
import './App.css';

const InteractiveWorldPage = () => {
  const navigate = useNavigate();
  return <BikeWorld onSwitchToClassic={() => navigate('/classic')} />;
};

const MainPortfolio = () => {
  const navigate = useNavigate();
  return (
    <div className="main-portfolio-layout">
      <div className="classic-mode-banner">
        <button
          type="button"
          id="btn-enter-3d-world"
          className="enter-3d-btn"
          onClick={() => navigate('/')}
        >
          ← Back to 3D Sport Bike World
        </button>
      </div>

      {/* Top 40% Hero: Photo, Bio, Greetings & Socials */}
      <Home />

      {/* Bottom 60% Grid Dashboard: Companies, Academic, Projects, Blogs, Talks, Books, Photos */}
      <PortfolioGrid />

      {/* Footer */}
      <footer className="site-footer">
        <p>© {new Date().getFullYear()} Alper Bahçekapılı • Built with React, Three.js & Vite</p>
      </footer>
    </div>
  );
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<InteractiveWorldPage />} />
        <Route path="/classic" element={<MainPortfolio />} />
        <Route path="/presentation" element={<Presentation />} />
        <Route path="/atilim-ieee" element={<AtilimPresentation />} />
        <Route path="/blog/:postId" element={<BlogPost />} />
        <Route path="/writings" element={<Writings />} />
        <Route path="/writings/:slug" element={<WritingDetail />} />
      </Routes>
    </Router>
  );
}

export default App;
