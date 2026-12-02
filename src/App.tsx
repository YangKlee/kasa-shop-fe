import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="kasa-card p-8 text-center">
        <h1 className="font-serif text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-[#5C4750]">
          Trang đang được hoàn thiện ở bước tiếp theo.
        </p>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Layout>
              <Routes>
                <Route
                  path="/"
                  element={<PlaceholderPage title="Kasa Shop — Trang chủ" />}
                />
                <Route
                  path="/about"
                  element={<PlaceholderPage title="Giới thiệu Kasa Shop" />}
                />
                <Route
                  path="/products"
                  element={<PlaceholderPage title="Sản phẩm Kasa Shop" />}
                />
                <Route
                  path="/products/:slug"
                  element={<PlaceholderPage title="Chi tiết sản phẩm" />}
                />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
