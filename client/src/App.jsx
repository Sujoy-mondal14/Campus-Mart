import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Sell from './pages/Sell';
import ProductDetail from './pages/ProductDetail';
import Chat from './pages/Chat';
import DonatePage from './pages/DonatePage';
import Auth from './pages/Auth';
import ProfileOrders from './pages/ProfileOrders';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen flex flex-col bg-slate-50 text-black">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/sell" element={<Sell />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/donate" element={<DonatePage />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/profile" element={<ProfileOrders />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
