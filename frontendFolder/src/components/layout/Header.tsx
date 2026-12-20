import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth";

interface HeaderProps {
  title: string;
  isSidebarCollapsed: boolean;
  theme: "dark" | "light";
  onMenuClick: () => void;
  onToggleTheme: () => void;
}

function Header({ title, isSidebarCollapsed, theme, onMenuClick, onToggleTheme }: HeaderProps) {
  const { user } = useAuth();
  const initials = user?.name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "SI";

  return (
    <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-app-bg/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Buka atau ciutkan navigasi"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-raised hover:text-text"
        >
          <Menu className="lg:hidden" size={19} aria-hidden="true" />
          {isSidebarCollapsed
            ? <PanelLeftOpen className="hidden lg:block" size={18} aria-hidden="true" />
            : <PanelLeftClose className="hidden lg:block" size={18} aria-hidden="true" />}
        </button>
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
          <Link to="/dashboard" className="hidden text-muted transition-colors hover:text-text sm:inline">Workspace</Link>
          <span className="hidden text-border sm:inline" aria-hidden="true">/</span>
          <span className="truncate font-medium text-text" aria-current="page">{title}</span>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
          title={theme === "dark" ? "Tema terang" : "Tema gelap"}
          className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-raised hover:text-text"
        >
          {theme === "dark"
            ? <Sun size={18} aria-hidden="true" />
            : <Moon size={18} aria-hidden="true" />}
        </button>

        <div className="h-7 w-px bg-border" aria-hidden="true" />

        <div className="flex max-w-40 items-center gap-2 sm:max-w-56">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-raised font-mono text-[11px] font-medium text-accent" aria-hidden="true">
            {initials}
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="block truncate text-sm font-medium text-text">{user?.name ?? "Pengguna"}</span>
            <span className="block truncate font-mono text-[10px] text-muted">{user?.email ?? ""}</span>
          </span>
        </div>
      </div>
    </header>
  );
}

export default Header;
