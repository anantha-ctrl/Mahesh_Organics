import { lazy, Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MobileTabBar from './components/MobileTabBar';
import WhatsAppButton from './components/WhatsAppButton';
import CompareBar from './components/CompareBar';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import { Spinner } from './components/ui';

// Helper for lazy loading modules with automatic retry on chunk load failure (e.g. after a new deployment)
function lazyWithRetry(componentImport) {
  return lazy(() =>
    componentImport()
      .then((module) => {
        window.sessionStorage.removeItem('retry-lazy-refreshed');
        return module;
      })
      .catch((error) => {
        const hasReloaded = window.sessionStorage.getItem('retry-lazy-refreshed');
        if (!hasReloaded) {
          window.sessionStorage.setItem('retry-lazy-refreshed', 'true');
          window.location.reload();
          return new Promise(() => {}); // pause while browser reloads
        }
        window.sessionStorage.removeItem('retry-lazy-refreshed');
        throw error;
      })
  );
}

// Customer pages (lazy-loaded for a smaller initial bundle)
const Landing = lazyWithRetry(() => import('./landing/Landing'));
const Home = lazyWithRetry(() => import('./pages/Home'));
const Shop = lazyWithRetry(() => import('./pages/Shop'));
const ProductDetails = lazyWithRetry(() => import('./pages/ProductDetails'));
const Cart = lazyWithRetry(() => import('./pages/Cart'));
const Wishlist = lazyWithRetry(() => import('./pages/Wishlist'));
const Compare = lazyWithRetry(() => import('./pages/Compare'));
const Checkout = lazyWithRetry(() => import('./pages/Checkout'));
const Orders = lazyWithRetry(() => import('./pages/Orders'));
const OrderDetail = lazyWithRetry(() => import('./pages/OrderDetail'));
const OrderSuccess = lazyWithRetry(() => import('./pages/OrderSuccess'));
const Profile = lazyWithRetry(() => import('./pages/Profile'));
const Login = lazyWithRetry(() => import('./pages/auth/Login'));
const Register = lazyWithRetry(() => import('./pages/auth/Register'));
const VerifyOtp = lazyWithRetry(() => import('./pages/auth/VerifyOtp'));
const ForgotPassword = lazyWithRetry(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazyWithRetry(() => import('./pages/auth/ResetPassword'));
const VerifyOrder = lazyWithRetry(() => import('./pages/VerifyOrder'));
const About = lazyWithRetry(() => import('./pages/static/About'));
const Contact = lazyWithRetry(() => import('./pages/static/Contact'));
const Privacy = lazyWithRetry(() => import('./pages/static/Privacy'));
const Terms = lazyWithRetry(() => import('./pages/static/Terms'));
const NotFound = lazyWithRetry(() => import('./pages/NotFound'));

// Admin (split into its own chunks — Recharts only loads here)
const AdminLayout = lazyWithRetry(() => import('./admin/AdminLayout'));
const Dashboard = lazyWithRetry(() => import('./admin/Dashboard'));
const AdminProducts = lazyWithRetry(() => import('./admin/AdminProducts'));
const AdminProductForm = lazyWithRetry(() => import('./admin/AdminProductForm'));
const AdminCategories = lazyWithRetry(() => import('./admin/AdminCategories'));
const AdminOrders = lazyWithRetry(() => import('./admin/AdminOrders'));

const AdminInvoices = lazyWithRetry(() => import('./admin/AdminInvoices'));

const AdminCustomers = lazyWithRetry(() => import('./admin/AdminCustomers'));
const AdminCoupons = lazyWithRetry(() => import('./admin/AdminCoupons'));
const AdminInventory = lazyWithRetry(() => import('./admin/AdminInventory'));
const AdminReports = lazyWithRetry(() => import('./admin/AdminReports'));
const AdminBanners = lazyWithRetry(() => import('./admin/AdminBanners'));
const AdminReviews = lazyWithRetry(() => import('./admin/AdminReviews'));
const AdminReturns = lazyWithRetry(() => import('./admin/AdminReturns'));

const AdminMessages = lazyWithRetry(() => import('./admin/AdminMessages'));
const AdminSettings = lazyWithRetry(() => import('./admin/AdminSettings'));

const AUTH_ROUTES = ['/login', '/register', '/verify-otp', '/forgot-password', '/reset-password'];

export default function App() {
  const { pathname } = useLocation();
  const { user } = useAuth();

  // Admin ships its own layout header — no storefront chrome.
  const isAdmin = pathname.startsWith('/admin');
  // Auth pages are a full-screen split — no storefront chrome around them.
  const isAuth = AUTH_ROUTES.some((r) => pathname.startsWith(r));
  // The landing page ships its own premium nav + footer — no shared chrome.
  const isLanding = pathname === '/';
  // Public invoice-verification page (scanned at delivery) renders its own chrome.
  const isVerify = pathname.startsWith('/verify-order');
  const bare = isAdmin || isAuth || isLanding || isVerify;

  return (
    <div className="relative flex min-h-screen flex-col">
      <ScrollToTop />
      {!bare && <Navbar />}
      <main className="relative flex-1">
        <Suspense fallback={<Spinner className="min-h-[60vh]" />}>
        <Routes>
          {/* Customer */}
          <Route path="/" element={<Landing />} />
          <Route path="/home" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/category/:slug" element={<Shop />} />
          <Route path="/product/:slug" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="/order-success/:id" element={<ProtectedRoute><OrderSuccess /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
          <Route path="/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

          {/* Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-otp" element={<VerifyOtp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Public order verification (invoice QR scan) */}
          <Route path="/verify-order/:id" element={<VerifyOrder />} />

          {/* Static */}
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />



          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="products/new" element={<AdminProductForm />} />
            <Route path="products/:id/edit" element={<AdminProductForm />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="orders" element={<AdminOrders />} />

            <Route path="invoices" element={<AdminInvoices />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="coupons" element={<AdminCoupons />} />
            <Route path="banners" element={<AdminBanners />} />
            <Route path="reviews" element={<AdminReviews />} />
            <Route path="returns" element={<AdminReturns />} />

            <Route path="messages" element={<AdminMessages />} />

            <Route path="settings" element={<AdminSettings />} />
            <Route path="inventory" element={<AdminInventory />} />
            <Route path="reports" element={<AdminReports />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </main>
      {!bare && <Footer />}
      {!isAdmin && !isAuth && !isVerify && <MobileTabBar />}
      {!bare && <WhatsAppButton />}
      {!bare && <CompareBar />}
    </div>
  );
}
