import { Home, ShoppingCart, Package, Settings, Info } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';

export function BottomNav({ user }) {
  const location = useLocation();
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  // Auto-hide on scroll down, show on scroll up
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  const navItems = user ? (
    user.is_admin ? [
      { path: '/', icon: Home, label: 'Home' },
      { path: '/pricing', icon: ShoppingCart, label: 'Buy' },
      { path: '/admin', icon: Package, label: 'Admin' },
      { path: '/about', icon: Info, label: 'About' }
    ] : [
      { path: '/', icon: Home, label: 'Home' },
      { path: '/pricing', icon: ShoppingCart, label: 'Buy' },
      { path: '/dashboard', icon: Package, label: 'Keys' },
      { path: '/settings', icon: Settings, label: 'Settings' }
    ]
  ) : [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/pricing', icon: ShoppingCart, label: 'Buy' },
    { path: '/about', icon: Info, label: 'About' },
    { path: '/login', icon: Settings, label: 'Login' }
  ];

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Safe area spacer for bottom nav */}
      <div className="h-20 md:h-0" />
      
      {/* Bottom Navigation - Mobile Only */}
      <nav 
        className={`
          fixed bottom-0 left-0 right-0 z-50 md:hidden
          transition-transform duration-300 ease-out
          ${isVisible ? 'translate-y-0' : 'translate-y-full'}
        `}
        data-testid="bottom-nav"
      >
        {/* Backdrop blur container */}
        <div className="relative">
          {/* Soft shadow top */}
          <div className="absolute inset-x-0 -top-4 h-4 bg-gradient-to-t from-obsidian/50 to-transparent" />
          
          {/* Main nav container */}
          <div className="bg-obsidian/90 backdrop-blur-xl border-t border-white/5">
            <div className="safe-area-inset-bottom">
              <div className="flex items-center justify-around px-2 py-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`
                        flex flex-col items-center justify-center
                        min-w-[64px] min-h-[48px] px-3 py-2 rounded-xl
                        transition-all duration-200 ease-out
                        active:scale-95
                        ${active 
                          ? 'text-neon-purple' 
                          : 'text-gray-400 active:text-gray-300'
                        }
                      `}
                      data-testid={`bottom-nav-${item.label.toLowerCase()}`}
                    >
                      {/* Icon with glow effect when active */}
                      <div className={`
                        relative transition-all duration-200
                        ${active ? 'scale-110' : 'scale-100'}
                      `}>
                        {active && (
                          <div className="absolute inset-0 bg-neon-purple/30 blur-lg rounded-full" />
                        )}
                        <Icon 
                          className={`
                            relative w-6 h-6 transition-all duration-200
                            ${active ? 'stroke-[2.5]' : 'stroke-[2]'}
                          `} 
                        />
                      </div>
                      
                      {/* Label */}
                      <span className={`
                        text-xs mt-1 font-medium transition-all duration-200
                        ${active ? 'opacity-100' : 'opacity-70'}
                      `}>
                        {item.label}
                      </span>

                      {/* Active indicator bar */}
                      {active && (
                        <div 
                          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-neon-purple rounded-full"
                          style={{
                            boxShadow: '0 0 8px rgba(124, 58, 237, 0.6)'
                          }}
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}
