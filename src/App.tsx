import { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

// Lazy load pages for better performance
const LandingPage = lazy(() => import("@/pages/public/LandingPage"));
const SignInPage = lazy(() => import("@/pages/public/SignInPage"));
const RegisterPage = lazy(() => import("@/pages/public/RegisterPage"));
const UploadPage = lazy(() => import("@/pages/public/UploadPage"));
const FileAccessPage = lazy(() => import("@/pages/public/FileAccessPage"));
const SupportChatPage = lazy(() => import("@/pages/public/SupportChatPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

// Admin pages
const LoginPage = lazy(() => import("@/pages/admin/LoginPage"));
const AccessDeniedPage = lazy(() => import("@/pages/admin/AccessDeniedPage"));
const AdminLayout = lazy(() => import("@/pages/admin/AdminLayout"));
const DashboardPage = lazy(() => import("@/pages/admin/DashboardPage"));
const UserDashboardPage = lazy(() => import("@/pages/admin/UserDashboardPage"));
const FileManagementPage = lazy(() => import("@/pages/admin/FileManagementPage"));
const UserManagementPage = lazy(() => import("@/pages/admin/UserManagementPage"));
const SystemControlsPage = lazy(() => import("@/pages/admin/SystemControlsPage"));
const SecuritySettingsPage = lazy(() => import("@/pages/admin/SecuritySettingsPage"));
const ChatPage = lazy(() => import("@/pages/admin/ChatPage"));

// Loading component
function LoadingFallback() {
  return (
    <div className="min-h-screen bg-[#030304] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-[#FF2D92]/30 border-t-[#FF2D92] rounded-full animate-spin" />
        <p className="text-[#8b8b9e] text-sm">Loading...</p>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/file/:fileId" element={<FileAccessPage />} />
          <Route path="/support" element={<SupportChatPage />} />
          
          {/* Auth Routes */}
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/admin/access-denied" element={<AccessDeniedPage />} />
          
          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="profile" element={<UserDashboardPage />} />
            <Route
              path="files"
              element={
                <ProtectedRoute requiredPermission="manageFiles">
                  <FileManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="users"
              element={
                <ProtectedRoute requiredPermission="manageUsers">
                  <UserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="chat"
              element={
                <ProtectedRoute requiredPermission="viewChat">
                  <ChatPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="system"
              element={
                <ProtectedRoute requiredPermission="systemControls">
                  <SystemControlsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="security"
              element={
                <ProtectedRoute requiredPermission="securitySettings">
                  <SecuritySettingsPage />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* 404 Route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}

export default App;
