
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import MainLayout from "./layouts/mainLayout";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import GuestRoute from "./components/auth/GuestRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import DashboardPage from "./pages/DashboardPage";

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="p-6">
      <h2 className="text-2xl font-semibold text-text">
        {title}
      </h2>

      <p className="mt-2 text-sm text-muted">
        Halaman {title} sedang dalam tahap pengembangan.
      </p>
    </div>
  );
}
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route
                path="/dashboard"
                element={<DashboardPage />}
              />
              <Route
                path="/ai-chat"
                element={<PlaceholderPage title="AI Chat" />}
              />
              <Route
                path="/projects"
                element={<ProjectsPage />}
              />
              <Route
                path="/interview-analyzer"
                element={<PlaceholderPage title="Interview Analyzer" />}
              />
              <Route
                path="/diagram-studio"
                element={<PlaceholderPage title="Diagram Studio" />}
              />
              <Route
                path="/prd-generator"
                element={<PlaceholderPage title="PRD Generator" />}
              />
              <Route
                path="/research-assistant"
                element={<PlaceholderPage title="Research Assistant" />}
              />
              <Route
                path="/report-generator"
                element={<PlaceholderPage title="Report Generator" />}
              />
              <Route
                path="/coding-assistant"
                element={<PlaceholderPage title="Coding Assistant" />}
              />
              <Route
                path="/settings"
                element={<PlaceholderPage title="Pengaturan" />}
              />
              <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
export default App;
