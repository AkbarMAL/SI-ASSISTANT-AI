import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Archive, ArrowUpRight, FolderKanban, Pencil, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import ProjectFormModal from "../components/projects/ProjectFormModal";
import { deleteProject, getProjects, updateProject, type Project, type ProjectStatus } from "../services/projects";

type ProjectFilter = "all" | ProjectStatus;

const filters: Array<{ value: ProjectFilter; label: string }> = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif" },
  { value: "archived", label: "Diarsipkan" },
];

function formatDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Waktu tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const location = useLocation();
  const [notice, setNotice] = useState(() => {
    const state = location.state as { notice?: unknown } | null;
    return typeof state?.notice === "string" ? state.notice : "";
  });
  const [busyProjectId, setBusyProjectId] = useState<number | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [filter, setFilter] = useState<ProjectFilter>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setProjects(await getProjects());
    } catch (error) {
      setLoadError(
        axios.isAxiosError(error) && !error.response
          ? "Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi."
          : "Daftar proyek tidak dapat dimuat. Silakan coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCurrent = true;
    getProjects()
      .then((loadedProjects) => {
        if (isCurrent) setProjects(loadedProjects);
      })
      .catch((error: unknown) => {
        if (!isCurrent) return;
        setLoadError(
          axios.isAxiosError(error) && !error.response
            ? "Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi."
            : "Daftar proyek tidak dapat dimuat. Silakan coba lagi.",
        );
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => { isCurrent = false; };
  }, []);

  const visibleProjects = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase("id-ID");

    return projects
      .filter((project) => filter === "all" || project.status === filter)
      .filter((project) => {
        if (!normalizedSearch) return true;
        return `${project.name} ${project.description ?? ""}`.toLocaleLowerCase("id-ID").includes(normalizedSearch);
      })
      .sort((first, second) => Date.parse(second.updated_at) - Date.parse(first.updated_at));
  }, [filter, projects, searchTerm]);

  const isCreateOpen = searchParams.get("create") === "1";

  function openCreateForm() {
    setEditingProject(null);
    const next = new URLSearchParams(searchParams);
    next.set("create", "1");
    setSearchParams(next);
  }

  function closeForm() {
    setEditingProject(null);
    if (searchParams.has("create")) {
      const next = new URLSearchParams(searchParams);
      next.delete("create");
      setSearchParams(next, { replace: true });
    }
  }

  function handleSaved(project: Project, created: boolean) {
    setProjects((current) => created
      ? [project, ...current]
      : current.map((item) => item.id === project.id ? project : item));
    setNotice(created ? "Proyek berhasil dibuat." : "Perubahan proyek berhasil disimpan.");
    closeForm();
  }

  async function toggleArchive(project: Project) {
    setNotice("");
    setBusyProjectId(project.id);
    try {
      const nextStatus: ProjectStatus = project.status === "active" ? "archived" : "active";
      const updated = await updateProject(project.id, { status: nextStatus });
      setProjects((current) => current.map((item) => item.id === updated.id ? updated : item));
      setNotice(nextStatus === "archived" ? "Proyek berhasil diarsipkan." : "Proyek berhasil diaktifkan kembali.");
    } catch (error) {
      setNotice(axios.isAxiosError(error) && !error.response
        ? "Tidak dapat menghubungi server. Status proyek belum berubah."
        : "Status proyek tidak dapat diperbarui.");
    } finally {
      setBusyProjectId(null);
    }
  }

  async function removeProject(project: Project) {
    if (!window.confirm(`Hapus proyek “${project.name}”? Tindakan ini tidak dapat dibatalkan.`)) return;
    setNotice("");
    setBusyProjectId(project.id);
    try {
      await deleteProject(project.id);
      setProjects((current) => current.filter((item) => item.id !== project.id));
      setNotice("Proyek berhasil dihapus.");
    } catch (error) {
      setNotice(axios.isAxiosError(error) && !error.response
        ? "Tidak dapat menghubungi server. Proyek belum dihapus."
        : "Proyek tidak dapat dihapus.");
    } finally {
      setBusyProjectId(null);
    }
  }

  const emptyTitle = searchTerm.trim()
    ? "Tidak ada proyek yang cocok"
    : filter === "all"
      ? "Belum ada proyek"
      : `Tidak ada proyek ${filter === "active" ? "aktif" : "diarsipkan"}`;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 py-7 sm:px-8 sm:py-9 xl:px-10">
      <section className="flex flex-col justify-between gap-5 border-b border-border pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">Workspace</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-text">Proyek Saya</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Kelola proyek dan dokumen dalam satu ruang kerja.</p>
        </div>
        <button type="button" onClick={openCreateForm} className="ui-button-primary w-full px-4 py-2.5 text-sm sm:w-auto">
          <Plus size={17} aria-hidden="true" /> Proyek baru
        </button>
      </section>

      {notice && (
        <div role="status" className="mt-5 flex items-start justify-between gap-4 rounded-lg border border-border bg-accent-soft px-4 py-3 text-sm text-text">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Tutup pemberitahuan" className="shrink-0 rounded p-0.5 text-muted hover:text-text"><X size={16} /></button>
        </div>
      )}

      <section aria-label="Filter dan pencarian proyek" className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status proyek">
          {filters.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
              className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${filter === value ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:bg-surface-raised hover:text-text"}`}
            >
              {label}
              <span className="ml-2 font-mono text-[10px] opacity-75">
                {value === "all" ? projects.length : projects.filter((project) => project.status === value).length}
              </span>
            </button>
          ))}
        </div>

        <label className="relative block w-full lg:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Cari nama atau deskripsi proyek"
            aria-label="Cari proyek"
            className="ui-input h-10 w-full pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-muted focus:border-accent"
          />
        </label>
      </section>

      <section className="mt-5" aria-label="Daftar proyek">
        {loading && (
          <div className="ui-surface flex min-h-52 items-center justify-center text-sm text-muted" role="status">Memuat proyek...</div>
        )}

        {!loading && loadError && (
          <div className="ui-surface p-6" role="alert">
            <p className="text-sm text-muted">{loadError}</p>
            <button type="button" onClick={() => void loadProjects()} className="ui-button-primary mt-4 px-4 py-2 text-sm">Coba lagi</button>
          </div>
        )}

        {!loading && !loadError && projects.length === 0 && (
          <div className="ui-surface flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent"><FolderKanban size={20} /></span>
            <h3 className="mt-4 font-display text-lg font-semibold text-text">Belum ada proyek</h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted">Buat proyek pertama Anda untuk mengatur pekerjaan dan file.</p>
            <button type="button" onClick={openCreateForm} className="ui-button-primary mt-5 px-4 py-2.5 text-sm"><Plus size={16} /> Buat proyek</button>
          </div>
        )}

        {!loading && !loadError && projects.length > 0 && visibleProjects.length === 0 && (
          <div className="ui-surface flex min-h-48 flex-col items-center justify-center px-6 py-10 text-center">
            <Search size={21} className="text-muted" aria-hidden="true" />
            <h3 className="mt-3 font-display font-semibold text-text">{emptyTitle}</h3>
            <p className="mt-1 text-sm text-muted">Coba kata kunci atau filter status yang berbeda.</p>
            {searchTerm && <button type="button" onClick={() => setSearchTerm("")} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"><X size={14} /> Hapus pencarian</button>}
          </div>
        )}

        {!loading && !loadError && visibleProjects.length > 0 && (
          <ul className="ui-surface divide-y divide-border overflow-hidden">
            {visibleProjects.map((project) => (
              <li key={project.id} className="flex flex-col gap-4 p-4 sm:px-5 sm:py-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent"><FolderKanban size={17} aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <Link to={`/projects/${project.id}`} className="group inline-flex max-w-full items-center gap-1.5">
                      <h3 className="truncate font-display text-base font-semibold text-text group-hover:text-accent">{project.name}</h3>
                      <ArrowUpRight size={14} className="shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                    </Link>
                    <p className="mt-1 line-clamp-2 max-w-3xl text-sm leading-5 text-muted">{project.description || "Belum ada deskripsi proyek."}</p>
                    <p className="mt-2 font-mono text-[10px] text-muted">Diperbarui {formatDate(project.updated_at)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 lg:shrink-0 lg:border-0 lg:pt-0">
                  <span className={`ui-badge px-2.5 py-1 text-xs ${project.status === "active" ? "border-accent/30 bg-accent-soft text-accent" : ""}`}>
                    {project.status === "active" ? "Aktif" : "Diarsipkan"}
                  </span>
                  <Link to={`/projects/${project.id}`} className="rounded-lg px-3 py-2 text-xs font-medium text-accent transition-colors hover:bg-accent-soft">Buka</Link>
                  <button type="button" disabled={busyProjectId === project.id} onClick={() => setEditingProject(project)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-muted transition-colors hover:bg-surface-raised hover:text-text disabled:opacity-50"><Pencil size={14} /> Edit</button>
                  <button type="button" disabled={busyProjectId === project.id} onClick={() => void toggleArchive(project)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-muted transition-colors hover:bg-surface-raised hover:text-text disabled:opacity-50">
                    {project.status === "active" ? <><Archive size={14} /> Arsipkan</> : <><RotateCcw size={14} /> Aktifkan</>}
                  </button>
                  <button type="button" disabled={busyProjectId === project.id} onClick={() => void removeProject(project)} aria-label={`Hapus ${project.name}`} className="ml-auto rounded-lg p-2 text-danger transition-colors hover:bg-surface-raised disabled:opacity-50 lg:ml-0"><Trash2 size={15} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {(isCreateOpen || editingProject) && (
        <ProjectFormModal project={editingProject ?? undefined} onClose={closeForm} onSaved={handleSaved} />
      )}
    </div>
  );
}

export default ProjectsPage;
