import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Droplet,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: 'Genel Bakış', icon: LayoutDashboard, end: true },
  { to: '/bagiscilar', label: 'Bağışçılar', icon: Users },
  { to: '/bagis-noktalari', label: 'Bağış Noktaları', icon: MapPin },
  { to: '/bagis-kayitlari', label: 'Bağış Kayıtları', icon: ClipboardList },
];

const pageTitles = {
  '/': 'Genel Bakış',
  '/bagiscilar': 'Bağışçılar',
  '/bagis-noktalari': 'Bağış Noktaları',
  '/bagis-kayitlari': 'Bağış Kayıtları',
};

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const swaggerUrl = `${apiBaseUrl.replace(/\/api\/?$/, '')}/api-docs`;

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentTitle = pageTitles[location.pathname] || 'Yönetim Paneli';
  const initials = (user?.ad_soyad || user?.email || 'K')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderNavLinks = (onItemClick) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {navItems.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onItemClick}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-red-50 text-red-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}

      <div className="pt-4 mt-4 border-t border-slate-100">
        <a
          href={swaggerUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
        >
          <span>API Dokümantasyonu</span>
          <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
        </a>
      </div>
    </nav>
  );

  const renderSidebarContent = (onItemClick) => (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white shadow-sm">
            <Droplet className="h-5 w-5 fill-current" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-bold text-slate-900">Kan Bağışı</p>
            <p className="text-[11px] font-medium text-slate-500">Gönüllü Takip</p>
          </div>
        </div>
        {onItemClick && (
          <button
            type="button"
            onClick={onItemClick}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Menüyü kapat"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {renderNavLinks(onItemClick)}

      <div className="border-t border-slate-100 p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">
              {user?.ad_soyad || 'Kullanıcı'}
            </p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
          </div>
        </div>
        <div className="mb-3">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isAdmin
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            {isAdmin ? 'Yönetici (Admin)' : 'Standart Kullanıcı'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-red-700 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Çıkış Yap
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-slate-50 flex">
      {/* Masaüstü Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col z-20">
        {renderSidebarContent(null)}
      </aside>

      {/* Mobil Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 flex w-64 max-w-[80vw] flex-col shadow-xl">
            {renderSidebarContent(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      {/* Ana İçerik Alanı */}
      <div className="flex min-h-screen w-full flex-col lg:pl-64">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Menüyü aç"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-semibold text-slate-900">{currentTitle}</h1>
          </div>

          <span
            className={`hidden sm:inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
              isAdmin
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            {isAdmin ? 'Admin Yetkisi' : 'Görüntüleme + Kendi Kaydı'}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}