import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";

type Theme = "dark" | "light";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/ai-chat": "AI Chat",
  "/projects": "Proyek Saya",
  "/interview-analyzer": "Interview Analyzer",
  "/diagram-studio": "Diagram Studio",
  "/prd-generator": "PRD Generator",
  "/research-assistant": "Research Assistant",
  "/report-generator": "Report Generator",
  "/coding-assistant": "Coding Assistant",
  "/settings": "Pengaturan",
};

function MainLayout() {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );
  const location = useLocation();

  const title = location.pathname.startsWith("/projects/")
    ? "Detail Proyek"
    : pageTitles[location.pathname] ?? "SI Assistant AI";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("si-assistant-theme", theme);
    } catch {
      // Theme remains active for this session when browser storage is unavailable.
    }
  }, [theme]);

  function toggleSidebar() {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setIsSidebarCollapsed((collapsed) => !collapsed);
      return;
    }

    setIsMobileSidebarOpen((open) => !open);
  }

  return (
    <div className="flex min-h-screen bg-app-bg text-text">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={title}
          isSidebarCollapsed={isSidebarCollapsed}
          theme={theme}
          onMenuClick={toggleSidebar}
          onToggleTheme={() => setTheme((current) => current === "dark" ? "light" : "dark")}
        />
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
