import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Archive, FolderOpen, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import ProjectFormModal from "../components/projects/ProjectFormModal";
import {
    deleteProject,
    getProjects,
    updateProject,
    type Project,
    type ProjectStatus,
} from "../services/projects";

type ProjectFilter = "all" | ProjectStatus;

function formatDate(value: string): string {
    return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(value));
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
    const [searchParams, setSearchParams] = useSearchParams();

    async function loadProjects() {
        setLoading(true);
        setLoadError("");
        try {
            setProjects(await getProjects());
        } catch (error) {
            if (axios.isAxiosError(error) && !error.response) {
                setLoadError("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
            } else {
                setLoadError("Daftar proyek tidak dapat dimuat. Silakan coba lagi.");
            }
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void getProjects()
            .then(setProjects)
            .catch((error: unknown) => {
                if (axios.isAxiosError(error) && !error.response) {
                    setLoadError("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
                } else {
                    setLoadError("Daftar proyek tidak dapat dimuat. Silakan coba lagi.");
                }
            })
            .finally(() => setLoading(false));
    }, []);

    const visibleProjects = useMemo(
        () => filter === "all" ? projects : projects.filter((project) => project.status === filter),
        [filter, projects],
    );
    const isCreateOpen = searchParams.get("create") === "1";

    function openCreateForm() {
        setEditingProject(null);
        setSearchParams({ create: "1" });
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

    return (
        <section className="p-6 md:p-8">
            <div className="mx-auto max-w-6xl">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-sm text-muted">Workspace akademik Anda</p>
                        <h2 className="mt-1 text-2xl font-semibold text-text">Proyek Saya</h2>
                        <p className="mt-2 max-w-2xl text-sm text-muted">Kelola proyek dan semua pekerjaan yang terkait dengannya.</p>
                    </div>
                    <button type="button" onClick={openCreateForm} className="inline-flex items-center justify-center gap-2 rounded bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground hover:opacity-90">
                        <Plus size={18} /> Proyek Baru
                    </button>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-2" aria-label="Filter proyek">
                    {(["all", "active", "archived"] as ProjectFilter[]).map((value) => (
                        <button
                            key={value}
                            type="button"
                            onClick={() => setFilter(value)}
                            aria-pressed={filter === value}
                            className={`rounded-full px-4 py-2 text-sm ${filter === value ? "bg-accent-soft font-semibold text-text" : "border border-border text-muted hover:bg-surface"}`}
                        >
                            {value === "all" ? "Semua" : value === "active" ? "Aktif" : "Diarsipkan"}
                        </button>
                    ))}
                </div>

                {notice && <p role="status" className="mt-5 rounded border border-border bg-accent-soft px-4 py-3 text-sm text-text">{notice}</p>}
                {loading && <div className="py-16 text-center text-sm text-muted">Memuat proyek...</div>}
                {!loading && loadError && (
                    <div role="alert" className="mt-6 rounded border border-border bg-surface p-6">
                        <p className="text-sm text-muted">{loadError}</p>
                        <button type="button" onClick={() => void loadProjects()} className="mt-4 rounded bg-accent px-4 py-2 text-sm font-medium text-accent-foreground">Coba lagi</button>
                    </div>
                )}
                {!loading && !loadError && visibleProjects.length === 0 && (
                    <div className="mt-6 rounded-xl border border-dashed border-border bg-surface px-6 py-14 text-center">
                        <FolderOpen className="mx-auto text-accent" size={34} />
                        <h3 className="mt-4 font-semibold text-text">{filter === "all" ? "Belum ada proyek" : `Tidak ada proyek ${filter === "active" ? "aktif" : "diarsipkan"}`}</h3>
                        <p className="mt-2 text-sm text-muted">{filter === "all" ? "Buat proyek pertama Anda untuk mulai mengatur pekerjaan." : "Ubah filter untuk melihat proyek lainnya."}</p>
                        {filter === "all" && <button type="button" onClick={openCreateForm} className="mt-5 rounded bg-accent px-4 py-2 text-sm font-medium text-accent-foreground">Buat proyek</button>}
                    </div>
                )}
                {!loading && !loadError && visibleProjects.length > 0 && (
                    <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {visibleProjects.map((project) => (
                            <article key={project.id} className="flex min-h-56 flex-col rounded-xl border border-border bg-surface p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <Link to={`/projects/${project.id}`} className="min-w-0 flex-1">
                                        <h3 className="break-words text-lg font-semibold text-text hover:text-accent">{project.name}</h3>
                                    </Link>
                                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${project.status === "active" ? "bg-accent-soft text-text" : "bg-surface-raised text-muted"}`}>
                                        {project.status === "active" ? "Aktif" : "Diarsipkan"}
                                    </span>
                                </div>
                                <p className="mt-3 line-clamp-3 min-h-14 whitespace-pre-wrap text-sm text-muted">{project.description || "Belum ada deskripsi."}</p>
                                <p className="mt-4 text-xs text-muted">Dibuat {formatDate(project.created_at)}</p>
                                <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-4">
                                    <Link to={`/projects/${project.id}`} className="rounded px-2.5 py-2 text-xs font-medium text-accent hover:bg-accent-soft">Detail</Link>
                                    <button type="button" disabled={busyProjectId === project.id} onClick={() => setEditingProject(project)} className="inline-flex items-center gap-1 rounded px-2.5 py-2 text-xs text-muted hover:bg-surface-raised disabled:opacity-50"><Pencil size={14} /> Edit</button>
                                    <button type="button" disabled={busyProjectId === project.id} onClick={() => void toggleArchive(project)} className="inline-flex items-center gap-1 rounded px-2.5 py-2 text-xs text-muted hover:bg-surface-raised disabled:opacity-50">
                                        {project.status === "active" ? <><Archive size={14} /> Arsipkan</> : <><RotateCcw size={14} /> Aktifkan</>}
                                    </button>
                                    <button type="button" disabled={busyProjectId === project.id} onClick={() => void removeProject(project)} aria-label={`Hapus ${project.name}`} className="ml-auto rounded p-2 text-danger hover:bg-surface-raised disabled:opacity-50"><Trash2 size={15} /></button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {(isCreateOpen || editingProject) && (
                <ProjectFormModal
                    project={editingProject ?? undefined}
                    onClose={closeForm}
                    onSaved={handleSaved}
                />
            )}
        </section>
    );
}

export default ProjectsPage;
