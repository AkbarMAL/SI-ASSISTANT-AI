import { useState, type ComponentType } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  AudioLines,
  BookOpen,
  Code2,
  FileText,
  FolderKanban,
  GitFork,
  LayoutDashboard,
  Layers3,
  LogOut,
  MessageSquare,
  Settings,
  X,
} from "lucide-react";
import { useAuth } from "../../contexts/useAuth";

interface SidebarProps {
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onClose: () => void;
}

const workspaceItems = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "AI Chat", path: "/ai-chat", icon: MessageSquare },
  { name: "Projects", path: "/projects", icon: FolderKanban },
];

const toolItems = [
  { name: "Interview Analyzer", path: "/interview-analyzer", icon: AudioLines },
  { name: "Diagram Studio", path: "/diagram-studio", icon: GitFork },
  { name: "PRD Generator", path: "/prd-generator", icon: FileText },
  { name: "Research Assistant", path: "/research-assistant", icon: BookOpen },
  { name: "Report Generator", path: "/report-generator", icon: FileText },
  { name: "Coding Assistant", path: "/coding-assistant", icon: Code2 },
];

function initialsFor(name?: string): string {
  return name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "SI";
}

function Sidebar({ isCollapsed, isMobileOpen, onClose }: SidebarProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLogoutError("");
    try {
      await signOut();
      onClose();
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Tidak dapat menghubungi server. Anda masih masuk.");
    }
  }

  const desktopTextClass = isCollapsed ? "lg:hidden" : "";
  const collapsedAlignment = isCollapsed ? "lg:justify-center lg:px-0" : "";

  function renderItem(item: { name: string; path: string; icon: ComponentType<{ size?: number; className?: string }> }) {
    const Icon = item.icon;

    return (
      <NavLink
        key={item.path}
        to={item.path}
        end={item.path === "/dashboard"}
        title={isCollapsed ? item.name : undefined}
        aria-label={isCollapsed ? item.name : undefined}
        onClick={onClose}
        className={({ isActive }) => [
          "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150",
          collapsedAlignment,
          isActive
            ? "bg-accent-soft font-semibold text-accent"
            : "text-muted hover:bg-surface-raised hover:text-text",
        ].join(" ")}
      >
        <Icon size={17} className="shrink-0" aria-hidden="true" />
        <span className={desktopTextClass}>{item.name}</span>
      </NavLink>
    );
  }

  return (
    <>
      {isMobileOpen && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup menu navigasi"
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
        />
      )}

      <aside
        aria-label="Navigasi workspace"
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-64 shrink-0 flex-col border-r border-border bg-sidebar-bg transition-[width,transform] duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${isCollapsed ? "lg:w-[72px]" : "lg:w-64"} ${isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className={`flex h-16 shrink-0 items-center justify-between border-b border-border px-5 ${collapsedAlignment}`}>
          <NavLink to="/dashboard" onClick={onClose} title={isCollapsed ? "SI Assistant AI" : undefined} className={`flex min-w-0 items-center gap-2.5 rounded-lg ${collapsedAlignment}`}>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground" aria-hidden="true">
              <Layers3 size={16} />
            </span>
            <span className={`truncate font-display text-sm font-semibold tracking-tight text-text ${desktopTextClass}`}>SI Assistant AI</span>
          </NavLink>
          <button type="button" onClick={onClose} aria-label="Tutup menu" className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-raised hover:text-text lg:hidden">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Menu utama" className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
          <div className="mb-6">
            <p className={`mb-2 px-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted ${desktopTextClass}`}>Workspace</p>
            <div className="flex flex-col gap-1">{workspaceItems.map(renderItem)}</div>
          </div>

          <div className="mb-6 border-t border-border pt-5">
            <p className={`mb-2 px-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted ${desktopTextClass}`}>AI Tools</p>
            <div className="flex flex-col gap-1">{toolItems.map(renderItem)}</div>
          </div>
        </nav>

        <div className="shrink-0 border-t border-border p-3">
          <NavLink
            to="/settings"
            title={isCollapsed ? "Settings" : undefined}
            aria-label={isCollapsed ? "Settings" : undefined}
            onClick={onClose}
            className={({ isActive }) => [
              "mb-3 flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
              collapsedAlignment,
              isActive ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:bg-surface-raised hover:text-text",
            ].join(" ")}
          >
            <Settings size={17} className="shrink-0" aria-hidden="true" />
            <span className={desktopTextClass}>Settings</span>
          </NavLink>

          <div className={`flex items-center gap-2.5 rounded-lg px-2 py-2 ${collapsedAlignment}`}>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-raised font-mono text-[10px] font-medium text-accent" aria-hidden="true">
              {initialsFor(user?.name)}
            </span>
            <span className={`min-w-0 flex-1 ${desktopTextClass}`}>
              <span className="block truncate text-xs font-semibold text-text">{user?.name ?? "Pengguna"}</span>
              <span className="mt-0.5 block truncate font-mono text-[10px] text-muted">{user?.email ?? ""}</span>
            </span>
          </div>

          {logoutError && <p role="alert" className={`px-2 pt-2 text-xs text-danger ${desktopTextClass}`}>{logoutError}</p>}
          <button
            type="button"
            onClick={() => void handleLogout()}
            title={isCollapsed ? "Keluar" : undefined}
            aria-label="Keluar"
            className={`mt-1 flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted transition-colors hover:bg-surface-raised hover:text-text ${collapsedAlignment}`}
          >
            <LogOut size={17} className="shrink-0" aria-hidden="true" />
            <span className={desktopTextClass}>Keluar</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
