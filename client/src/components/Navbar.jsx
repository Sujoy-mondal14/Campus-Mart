import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Package, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/chat', label: 'Chat' },
  { to: '/sell', label: 'Sell' },
  { to: '/donate', label: 'Donate' },
];

export default function Navbar() {
  const { dbUser, appwriteUser, logout } = useAuth();
  const [logoFailed, setLogoFailed] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef(null);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  const handleDrawerClick = (e) => {
    if (!('closedBy' in HTMLDialogElement.prototype) && e.target === drawerRef.current) {
      const rect = drawerRef.current.getBoundingClientRect();
      if (e.clientX > rect.right || e.clientX < rect.left || e.clientY < rect.top || e.clientY > rect.bottom) {
        setDrawerOpen(false);
      }
    }
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    setDrawerOpen(false);
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600 ${
      isActive ? 'bg-blue-600 text-white' : 'text-white hover:bg-white/10'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-black text-white border-b border-black">
      <nav aria-label="Main navigation" className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            className="md:hidden p-2 rounded-md text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link to="/" className="flex items-center gap-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600 rounded-md px-1">
            {!logoFailed ? (
              <img
                src="/assets/college-logo.png"
                alt="CampusMart"
                onError={() => setLogoFailed(true)}
                className="h-9 w-9 rounded bg-white object-contain p-0.5 border border-white/20"
              />
            ) : (
              <span className="h-9 px-2.5 rounded bg-blue-600 text-white font-bold text-sm flex items-center">
                CM
              </span>
            )}
            <span className="font-bold tracking-tight text-lg">CampusMart</span>
          </Link>
        </div>

        <div className="hidden md:flex items-center gap-2">
          {NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2" ref={dropdownRef}>
          {appwriteUser ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                aria-expanded={dropdownOpen}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-white/25 hover:border-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <UserIcon className="w-4 h-4" />
                <span className="max-w-[120px] truncate">{dbUser?.rollNumber || appwriteUser.name}</span>
                <ChevronDown className="w-4 h-4" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white text-black border border-black rounded-lg shadow-lg py-1 z-50">
                  <Link
                    to="/profile"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Package className="w-4 h-4" />
                    Profile & Orders
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-left hover:bg-slate-100 border-t border-slate-200"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/auth?mode=login"
                className="px-3 py-1.5 rounded-md text-sm font-medium border border-white/30 hover:border-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                Sign In
              </Link>
              <Link
                to="/auth?mode=signup"
                className="px-3 py-1.5 rounded-md text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </nav>

      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        closedby="any"
        aria-label="Mobile navigation"
        onClose={() => setDrawerOpen(false)}
        onClick={handleDrawerClick}
        className="m-0 h-full max-h-none w-72 max-w-[80vw] bg-white text-black border-r border-black p-0"
      >
        <div className="flex items-center justify-between px-4 h-16 bg-black text-white border-b border-black">
          <span className="font-bold">CampusMart</span>
          <button
            type="button"
            autoFocus
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="p-2 rounded-md hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-2">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-md text-sm font-medium ${
                  isActive ? 'bg-blue-600 text-white' : 'text-black hover:bg-blue-50 hover:text-blue-700'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <hr className="my-2 border-slate-200" />
          {appwriteUser ? (
            <>
              <Link
                to="/profile"
                onClick={() => setDrawerOpen(false)}
                className="px-3 py-2.5 rounded-md text-sm font-medium hover:bg-blue-50"
              >
                Profile & Orders ({dbUser?.rollNumber || 'Verify'})
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-2.5 rounded-md text-sm font-medium text-left hover:bg-slate-100"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/auth?mode=login"
              onClick={() => setDrawerOpen(false)}
              className="px-3 py-2.5 rounded-md text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white text-center"
            >
              Sign In / Sign Up
            </Link>
          )}
        </div>
      </dialog>
    </header>
  );
}
