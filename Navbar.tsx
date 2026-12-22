import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const handleAnchor = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-800/80 bg-[#07111F]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between gap-8">
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0 hover:text-[#38BDF8] transition-colors"
        >
          EDU GENIUS
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#94A3B8]">
          {isHome ? (
            <>
              <button
                type="button"
                onClick={() => handleAnchor('features')}
                className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => handleAnchor('courses')}
                className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Courses
              </button>
              <button
                type="button"
                onClick={() => handleAnchor('ai-showcase')}
                className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                AI Assistant
              </button>
              <button
                type="button"
                onClick={() => handleAnchor('how-it-works')}
                className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                How It Works
              </button>
            </>
          ) : (
            <>
              <Link to="/" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                Home
              </Link>
              <Link to="/courses" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                Courses
              </Link>
              <Link to="/leaderboard" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                Leaderboard
              </Link>
              <Link to="/auth" className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0">
                Sign In
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center shrink-0">
          {isAuthenticated ? (
            <Link
              to={isAdmin ? '/admin' : '/dashboard'}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {isAdmin ? 'Admin Console' : 'Dashboard'}
            </Link>
          ) : (
            <Link
              to="/auth"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
