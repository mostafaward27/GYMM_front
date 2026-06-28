import React, { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useLangStore } from '../store/langStore';
import { useThemeStore } from '../store/themeStore';
import { useTranslation } from '../utils/translations';
import { api } from '../services/api';
import { toast } from '../store/toastStore';
import {
  Dumbbell,
  LayoutDashboard,
  Users,
  CreditCard,
  CalendarCheck,
  ShoppingCart,
  Package,
  CircleDollarSign,
  UserCog,
  Settings as SettingsIcon,
  LogOut,
  Menu,
  X,
  Sun,
  Hexagon,
  Moon,
  Building,
  ChevronDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const DashboardLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, lang } = useTranslation();
  
  const { user, currentBranchId, setCurrentBranchId, clearAuth } = useAuthStore();
  const { lang: currentLang, setLang } = useLangStore();
  const { theme, toggleTheme } = useThemeStore();

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false);

  interface Branch {
    id: string;
    name: string;
    code: string;
  }
  const [branches, setBranches] = useState<Branch[]>([]);

  const fetchBranches = async () => {
    try {
      const res = await api.get('/branches');
      setBranches(res.data.data);
    } catch (error) {
      console.error('Failed to fetch branches', error);
    }
  };

  const handleToggleBranchDropdown = () => {
    if (!isBranchDropdownOpen) {
      fetchBranches();
    }
    setIsBranchDropdownOpen(!isBranchDropdownOpen);
  };

  // Initialize lang direction & theme classes on mount
  useEffect(() => {
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = currentLang;

    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [currentLang, theme]);

  // Load branches list on mount
  useEffect(() => {
    fetchBranches();
  }, []);

  const activeBranchName = branches.find((b) => b.id === currentBranchId)?.name || 'Select Branch';

  const menuItems = [
    { path: '/dashboard', label: t('dashboard'), icon: <LayoutDashboard className="w-5 h-5" /> },
    { path: '/members', label: t('members'), icon: <Users className="w-5 h-5" /> },
    { path: '/memberships', label: t('memberships'), icon: <CreditCard className="w-5 h-5" /> },
    { path: '/attendance', label: t('attendance'), icon: <CalendarCheck className="w-5 h-5" /> },
    { path: '/pos', label: t('pos'), icon: <ShoppingCart className="w-5 h-5" /> },
    { path: '/inventory', label: t('inventory'), icon: <Package className="w-5 h-5" /> },
    { path: '/finance', label: t('finance'), icon: <CircleDollarSign className="w-5 h-5" /> },
    { path: '/employees', label: t('employees'), icon: <UserCog className="w-5 h-5" /> },
    { path: '/settings', label: t('settings'), icon: <SettingsIcon className="w-5 h-5" /> },
  ];

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore logout failure, proceed to clear
    } finally {
      clearAuth();
      toast.success('Logged out successfully');
      navigate('/login');
    }
  };

  const currentPath = location.pathname;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-950 text-slate-300 border-r border-slate-900">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-900 bg-slate-950/20">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-primary to-violet-500 flex items-center justify-center shadow-lg shadow-primary/20">
          <Dumbbell className="w-5 h-5 text-white" />
        </div>
        <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-primary to-violet-400 bg-clip-text text-transparent">
          AURA SAAS
        </span>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 flex flex-col gap-1 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = currentPath === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsMobileOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 select-none ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/10'
                  : 'hover:bg-slate-900 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Operator Session Info / Footer */}
      <div className="p-4 border-t border-slate-900 bg-slate-950/40 flex flex-col gap-3">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-sm text-primary">
            {user?.email?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-400 truncate">{user?.email}</p>
            <p className="text-[10px] text-primary font-bold tracking-wide uppercase mt-0.5">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-950/20 hover:text-rose-300 transition-colors w-full"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('logout')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar (Fixed) */}
      <aside className="hidden lg:block w-[260px] flex-shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Drawer Sidebar for Mobile (Overlay) */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileOpen(false)}
              className="absolute inset-0 bg-black"
            />
            {/* Sliding Panel */}
            <motion.div
              initial={{ x: lang === 'ar' ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? '100%' : '-100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="relative w-[280px] max-w-[80vw] h-full z-10"
            >
              {sidebarContent}
              {/* Close Button overlay */}
              <button
                onClick={() => setIsMobileOpen(false)}
                className={`absolute top-4 ${lang === 'ar' ? 'left-[-48px]' : 'right-[-48px]'} w-10 h-10 bg-slate-950 border border-slate-900 rounded-full flex items-center justify-center text-white`}
              >
                <X className="w-5 h-5" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main View Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Control Bar / Header */}
        <header className="h-[70px] border-b border-border bg-card/45 backdrop-blur-md sticky top-0 z-40 px-4 md:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Hamburger (Mobile) */}
            <button
              onClick={() => setIsMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-accent/15 text-foreground"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Branch Context Selector */}
            <div className="relative">
              <button
                onClick={handleToggleBranchDropdown}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-slate-900/10 hover:bg-accent/10 transition-all text-xs font-semibold text-slate-300"
              >
                <Building className="w-3.5 h-3.5 text-primary" />
                <span>{activeBranchName}</span>
                <ChevronDown className="w-3 h-3 text-slate-500" />
              </button>

              <AnimatePresence>
                {isBranchDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setIsBranchDropdownOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className={`absolute ${lang === 'ar' ? 'right-0' : 'left-0'} mt-2 w-56 rounded-xl border border-border bg-slate-950 shadow-2xl p-1.5 z-50`}
                    >
                      <div className="px-2 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                        {t('selectBranch')}
                      </div>
                      {branches.map((branch) => (
                        <button
                          key={branch.id}
                          onClick={() => {
                            setCurrentBranchId(branch.id);
                            setIsBranchDropdownOpen(false);
                            toast.success(`Switched branch context to: ${branch.name}`);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition-colors mt-0.5 ${
                            currentBranchId === branch.id ? 'bg-primary/10 text-primary hover:bg-primary/15' : ''
                          }`}
                        >
                          <span>{branch.name}</span>
                          {currentBranchId === branch.id && (
                            <Hexagon className="w-2.5 h-2.5 fill-primary text-primary" />
                          )}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Configuration controls (Theme, Lang) */}
          <div className="flex items-center gap-2">
            {/* Lang Toggle */}
            <button
              onClick={() => setLang(currentLang === 'en' ? 'ar' : 'en')}
              className="px-3 py-1.5 rounded-xl border border-border text-xs font-bold hover:bg-accent/15 transition-all text-slate-300"
            >
              {currentLang === 'en' ? 'العربية' : 'English'}
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-border hover:bg-accent/15 text-slate-300 transition-all"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Content Outlet */}
        <div className="flex-grow p-4 md:p-6 overflow-y-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
