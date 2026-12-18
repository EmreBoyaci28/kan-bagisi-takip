import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Droplet, LogOut } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

function AuthReadyView() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8 max-w-md w-full text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-600 text-white">
          <Droplet className="h-6 w-6 fill-current" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Hoş geldin, {user?.ad_soyad}</h1>
        <p className="mt-1 text-sm text-slate-600">{user?.email}</p>
        <div className="mt-4">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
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
          onClick={logout}
          className="mt-6 w-full flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Çıkış Yap
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AuthReadyView />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}