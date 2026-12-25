import React, { useEffect } from 'react';
import { AfriEarnProvider, useAfriEarn } from './context/AfriEarnContext';
import { ToastContainer } from './components/ToastContainer';
import { LandingPage } from './components/LandingPage';
import { AuthPages } from './components/AuthPages';
import { PaymentPortal } from './components/PaymentPortal';
import { UserDashboard } from './components/UserDashboard';
import { VendorPortal, type VendorSection } from './components/VendorPortal';
import { AdminPanel } from './components/AdminPanel';
import { AdminLogin, VendorLogin } from './components/PortalAuth';

const VENDOR_ROUTE_MAP: Record<string, VendorSection> = {
  '/vendor': 'dashboard',
  '/vendor/buy-codes': 'buy-codes',
  '/vendor/my-codes': 'my-codes',
  '/vendor/sales': 'sales',
  '/vendor/wallet': 'wallet',
  '/vendor/profile': 'profile',
};

function AppRouter() {
  const { route, state, navigate, toasts, dismissToast } = useAfriEarn();
  const clean = route.replace(/\/+$/, '') || '/';

  const isSecretRoute = clean === '/admin' || clean.startsWith('/admin/') || clean === '/vendor' || clean.startsWith('/vendor/');

  // Dynamic noindex robots meta tag for secret /admin and /vendor routes
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = isSecretRoute ? 'noindex, nofollow' : 'index, follow';
  }, [isSecretRoute]);

  // Route guards
  useEffect(() => {
    const isAdminProtected = clean === '/admin' || (clean.startsWith('/admin/') && clean !== '/admin/login');
    const isVendorProtected = clean === '/vendor' || (clean.startsWith('/vendor/') && clean !== '/vendor/login');
    if (clean === '/courses' && !state.isAuthenticated) {
      navigate('/register');
    } else if (isAdminProtected && !state.adminAuthenticated) {
      navigate('/admin/login');
    } else if (isVendorProtected && !state.vendorAuthenticated) {
      navigate('/vendor/login');
    }
  }, [clean, state.isAuthenticated, state.adminAuthenticated, state.vendorAuthenticated, navigate]);

  let screen: React.ReactNode;
  if (clean === '/') {
    screen = <LandingPage />;
  } else if (clean === '/login') {
    screen = <AuthPages mode="login" />;
  } else if (clean === '/register') {
    screen = <AuthPages mode="register" />;
  } else if (clean === '/courses') {
    screen = state.isAuthenticated ? <UserDashboard initialSection="courses" /> : <AuthPages mode="register" />;
  } else if (clean === '/pay') {
    screen = <PaymentPortal subpath="pay" />;
  } else if (clean === '/pay/checkout') {
    screen = <PaymentPortal subpath="checkout" />;
  } else if (clean === '/pay/success') {
    screen = <PaymentPortal subpath="success" />;
  } else if (clean === '/pay/vendors') {
    screen = <PaymentPortal subpath="vendors" />;
  } else if (clean === '/activate') {
    screen = <PaymentPortal subpath="activate" />;
  } else if (clean === '/dashboard') {
    screen = <UserDashboard />;
  } else if (clean === '/vendor/login') {
    screen = state.vendorAuthenticated ? <VendorPortal section="dashboard" /> : <VendorLogin />;
  } else if (clean in VENDOR_ROUTE_MAP) {
    screen = state.vendorAuthenticated ? <VendorPortal section={VENDOR_ROUTE_MAP[clean]} /> : <VendorLogin />;
  } else if (clean.startsWith('/vendor/')) {
    screen = state.vendorAuthenticated ? <VendorPortal section="dashboard" /> : <VendorLogin />;
  } else if (clean === '/admin/login') {
    screen = state.adminAuthenticated ? <AdminPanel /> : <AdminLogin />;
  } else if (clean === '/admin' || clean.startsWith('/admin/')) {
    screen = state.adminAuthenticated ? <AdminPanel /> : <AdminLogin />;
  } else {
    screen = <LandingPage />;
  }

  return (
    <>
      {screen}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <AfriEarnProvider>
      <AppRouter />
    </AfriEarnProvider>
  );
}
