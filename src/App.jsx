import React, { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import AppLayout from "@/layouts/AppLayout";
import LoginPage from "@/pages/LoginPage";
import FormsListPage from "@/pages/FormsListPage";
import FormBuilderPage from "@/pages/FormBuilderPage";
import ResponseViewerPage from "@/pages/ResponseViewerPage";
import PublicFormViewPage from "@/pages/PublicFormViewPage";
import FormCombinerPage from "@/pages/FormCombinerPage";
import SharedFormsPage from "@/pages/SharedFormsPage";
import { RefreshCw } from "lucide-react";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuthStore();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground space-y-3">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground font-medium">Checking authorization...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default function App() {
  const { initAuth } = useAuthStore();

  useEffect(() => {
    const unsubscribe = initAuth();
    return () => unsubscribe && unsubscribe();
  }, [initAuth]);

  return (
    <>
      <Toaster position="top-right" richColors />
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forms/:formId" element={<PublicFormViewPage />} />
        <Route path="/view/:formId" element={<PublicFormViewPage />} />

        {/* Authenticated Application Routes */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Navigate to="/forms" replace />} />
          <Route path="/forms" element={<FormsListPage />} />
          <Route path="/forms/builder/:id" element={<FormBuilderPage />} />
          <Route path="/forms/responses/:formId" element={<ResponseViewerPage />} />
          <Route path="/forms/combiner" element={<FormCombinerPage />} />
          <Route path="/forms/shared" element={<SharedFormsPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/forms" replace />} />
      </Routes>
    </>
  );
}
