import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';

function ComingSoon({ title, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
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
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route
              path="/bagiscilar"
              element={
                <ComingSoon
                  title="Bağışçılar"
                  description="Bağışçı listeleme, arama, filtreleme ve CRUD ekranı bir sonraki adımda eklenecek."
                />
              }
            />
            <Route
              path="/bagis-noktalari"
              element={
                <ComingSoon
                  title="Bağış Noktaları"
                  description="Bağış merkezleri yönetim ekranı sıradaki adımda eklenecek."
                />
              }
            />
            <Route
              path="/bagis-kayitlari"
              element={
                <ComingSoon
                  title="Bağış Kayıtları"
                  description="Randevu ve tamamlanan bağış kayıtları ekranı sıradaki adımda eklenecek."
                />
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}