import { Link, useNavigate } from 'react-router-dom';
import { Shield, LogOut, LayoutDashboard, Settings } from 'lucide-react';
import { useState } from 'react';

export const Navbar = ({ user, setUser }) => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('token');
    if (setUser) setUser(null);
    navigate('/');
    setMobileMenuOpen(false);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-heavy">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 active:scale-95 transition-transform" data-testid="navbar-logo">
            <Shield className="w-7 h-7 md:w-8 md:h-8 text-neon-purple" />
            <span className="text-xl md:text-2xl font-bold neon-glow-subtle">Vision Key</span>
          </Link>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <Link 
              to="/" 
              className="text-gray-300 hover:text-white transition-colors duration-200" 
              data-testid="nav-home"
            >
              Home
            </Link>
            <Link 
              to="/about" 
              className="text-gray-300 hover:text-white transition-colors duration-200" 
              data-testid="nav-about"
            >
              About
            </Link>
            <Link 
              to="/pricing" 
              className="text-gray-300 hover:text-white transition-colors duration-200" 
              data-testid="nav-pricing"
            >
              Pricing
            </Link>
            
            {user ? (
              <>
                <Link 
                  to={user.is_admin ? "/admin" : "/dashboard"} 
                  className="flex items-center gap-2 text-neon-cyan hover:text-neon-purple transition-colors duration-200" 
                  data-testid="nav-dashboard"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Link>
                {!user.is_admin && (
                  <Link 
                    to="/settings" 
                    className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors duration-200" 
                    data-testid="nav-settings"
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </Link>
                )}
                <button 
                  onClick={handleLogout} 
                  className="flex items-center gap-2 btn-secondary" 
                  data-testid="nav-logout"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary" data-testid="nav-login">Login</Link>
                <Link to="/register" className="btn-primary" data-testid="nav-register">Register</Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button - Only show login/register if not logged in */}
          {!user && (
            <div className="flex md:hidden items-center gap-3">
              <Link to="/login" className="text-sm px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                Login
              </Link>
              <Link to="/register" className="text-sm px-4 py-2 rounded-lg bg-neon-purple hover:bg-neon-purple/90 transition-colors">
                Sign Up
              </Link>
            </div>
          )}
          
          {/* User indicator on mobile */}
          {user && (
            <div className="flex md:hidden items-center">
              <span className="text-xs text-gray-400 px-3 py-1.5 rounded-full bg-white/5">
                {user.is_admin ? 'Admin' : user.username}
              </span>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};