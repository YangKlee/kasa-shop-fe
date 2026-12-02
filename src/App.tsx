import { ToastProvider } from './context/ToastContext';

export function App() {
  return (
    <ToastProvider>
      <div className="flex min-h-screen items-center justify-center bg-[#FFF4DE] p-6 text-[#2D1E24]">
        <div className="kasa-card max-w-lg p-8 text-center">
          <h1 className="font-serif text-3xl font-bold">Kasa Shop</h1>
          <p className="mt-2 text-sm text-[#5C4750]">
            Ứng dụng Web SPA thuần Frontend đang được cài đặt theo SRS v2.0.
          </p>
        </div>
      </div>
    </ToastProvider>
  );
}

export default App;
