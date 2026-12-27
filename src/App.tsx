import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';
import { PageTransition } from '@/components/PageTransition';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AccessibilityProvider } from '@/contexts/AccessibilityContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AboutPage } from '@/pages/AboutPage';
import { AedMapPage } from '@/pages/AedMapPage';
import { CitizenDashboardPage } from '@/pages/CitizenDashboardPage';
import { CitizenReportPage } from '@/pages/CitizenReportPage';
import { GuidePage } from '@/pages/GuidePage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ResponderWorkbenchPage } from '@/pages/ResponderWorkbenchPage';

export default function App() {
  return (
    <AccessibilityProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppShell>
              <PageTransition>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/aed-map" element={<AedMapPage />} />
                  <Route path="/guide" element={<GuidePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />

                  <Route
                    path="/citizen"
                    element={
                      <ProtectedRoute allowedRole="citizen">
                        <CitizenDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/citizen/report"
                    element={
                      <ProtectedRoute allowedRole="citizen">
                        <CitizenReportPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/responder"
                    element={
                      <ProtectedRoute allowedRole="responder">
                        <ResponderWorkbenchPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </PageTransition>
            </AppShell>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </AccessibilityProvider>
  );
}
