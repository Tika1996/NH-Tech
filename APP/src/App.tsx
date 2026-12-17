import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import { MainLayout } from './components/layout';
import { ProtectedRoute, PublicOnlyRoute } from './components/auth';
import { PasswordCheckWrapper } from './components/auth/PasswordCheckWrapper';
import { ToastProvider } from './components/ui';
import { LoginPage } from './features/auth/LoginPage';
import { useAppStore } from './store/appStore';
import { useRoleSync } from './hooks/useRoleSync';
import { useConnectivityMonitor } from './hooks/useConnectivityMonitor';
import { isFirebaseConfigured } from './lib/config';
import { applyBrandThemeVars } from './lib/brand';
import { syncAllPublicData } from './lib/publicSync';

const Dashboard = lazy(() => import('./features/reports/Dashboard').then(m => ({ default: m.Dashboard })));
const VentePiecesPage = lazy(() => import('./features/catalog/VentePiecesPage').then(m => ({ default: m.VentePiecesPage })));
const VenteLaptopsPage = lazy(() => import('./features/laptops/VenteLaptopsPage').then(m => ({ default: m.VenteLaptopsPage })));
const ClientsPage = lazy(() => import('./features/customers/ClientsPage').then(m => ({ default: m.ClientsPage })));
const RHPage = lazy(() => import('./features/rh/RHPage').then(m => ({ default: m.RHPage })));
const FacturesPage = lazy(() => import('./features/invoices/FacturesPage').then(m => ({ default: m.FacturesPage })));
const CommandesPage = lazy(() => import('./features/orders/CommandesPage').then(m => ({ default: m.CommandesPage })));
const RepairsPage = lazy(() => import('./features/repairs/RepairsPage').then(m => ({ default: m.RepairsPage })));
const SettingsPage = lazy(() => import('./features/settings/SettingsPage').then(m => ({ default: m.SettingsPage })));
const SetupPage = lazy(() => import('./features/setup/SetupPage').then(m => ({ default: m.SetupPage })));
const AuditLogPage = lazy(() => import('./features/settings/AuditLogPage').then(m => ({ default: m.AuditLogPage })));

function PageLoader() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '45vh', color: 'var(--text-secondary)', fontWeight: 600 }}>
      Chargement...
    </div>
  );
}

export function App() {
  const { theme, language, isAuthenticated } = useAppStore();
  useConnectivityMonitor();

  useRoleSync();

  useEffect(() => {
    if (!isAuthenticated || !isFirebaseConfigured()) return;

    const runPublicSync = () => {
      if (sessionStorage.getItem('nhtech_public_sync_done') === '1') return;
      syncAllPublicData()
        .then((res) => {
          if (res.synced) {
            sessionStorage.setItem('nhtech_public_sync_done', '1');
          }
        })
        .catch(() => {});
    };

    runPublicSync();
    window.addEventListener('nhtech:auth-ready', runPublicSync);
    return () => {
      window.removeEventListener('nhtech:auth-ready', runPublicSync);
    };
  }, [isAuthenticated]);

  useEffect(() => {
    document.documentElement.className = theme;
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    applyBrandThemeVars();
  }, [theme, language]);

  return (
    <ToastProvider>
      <HashRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            } />

            {/* Setup Initial Route */}
            <Route path="/setup" element={<SetupPage />} />

            {/* Main App with Password Security Check */}
            <Route path="/" element={
              <ProtectedRoute>
                <PasswordCheckWrapper>
                  <MainLayout />
                </PasswordCheckWrapper>
              </ProtectedRoute>
            }>
              <Route index element={<Dashboard />} />

              <Route path="vente-pieces" element={<ProtectedRoute requiredModule="pieces"><VentePiecesPage /></ProtectedRoute>} />
              <Route path="vente-laptops" element={<ProtectedRoute requiredModule="laptops"><VenteLaptopsPage /></ProtectedRoute>} />
              <Route path="clients" element={<ProtectedRoute requiredModule="clients"><ClientsPage /></ProtectedRoute>} />
              <Route path="rh" element={
                <ProtectedRoute requiredModule="rh">
                  <RHPage />
                </ProtectedRoute>
              } />
              <Route path="factures" element={
                <ProtectedRoute requiredModule="factures">
                  <FacturesPage />
                </ProtectedRoute>
              } />
              <Route path="commandes" element={
                <ProtectedRoute requiredModule="commandes">
                  <CommandesPage />
                </ProtectedRoute>
              } />
              <Route path="reparations" element={
                <ProtectedRoute requiredModule="reparations">
                  <RepairsPage />
                </ProtectedRoute>
              } />
              <Route path="settings" element={
                <ProtectedRoute requiredModule="settings">
                  <SettingsPage />
                </ProtectedRoute>
              } />
              <Route path="audit-log" element={
                <ProtectedRoute requiredModule="settings">
                  <AuditLogPage />
                </ProtectedRoute>
              } />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </HashRouter>
    </ToastProvider>
  );
}

export default App;
