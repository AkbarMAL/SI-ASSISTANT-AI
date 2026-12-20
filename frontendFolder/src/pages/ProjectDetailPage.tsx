import { useEffect, useState } from "react";
import axios from "axios";
import { Archive, ArrowLeft, CalendarDays, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProjectFormModal from "../components/projects/ProjectFormModal";
import ProjectFilesPanel from "../components/projects/ProjectFilesPanel";
import { deleteProject, getProject, updateProject, type Project } from "../services/projects";

interface DetailState {
    id: number | null;
    project: Project | null;
    error: string;
    status: "loading" | "ready" | "error";
}

function apiMessage(error: unknown, fallback: string): string {
    if (!axios.isAxiosError(error)) return fallback;
    if (!error.response) return "Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.";
    if (error.response.status === 403) return "Anda tidak memiliki akses ke proyek ini.";
    if (error.response.status === 404) return "Proyek tidak ditemukan.";
    return typeof error.response.data?.message === "string" ? error.response.data.message : fallback;
}

function formatDate(value: string): string {
    return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short" }).format(new Date(value));
}

function ProjectDetailPage() {
    const { projectId: projectIdParam } = useParams();
    const navigate = useNavigate();
    const projectId = Number(projectIdParam);
    const validProjectId = Number.isSafeInteger(projectId) && projectId > 0;
    const [detail, setDetail] = useState<DetailState>({ id: null, project: null, error: "", status: "loading" });
    const [editing, setEditing] = useState(false);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");

    useEffect(() => {
        if (!validProjectId) return;
        let active = true;
        getProject(projectId)
            .then((project) => {
                if (active) setDetail({ id: projectId, project, error: "", status: "ready" });
            })
            .catch((error: unknown) => {
                if (active) setDetail({ id: projectId, project: null, error: apiMessage(error, "Detail proyek tidak dapat dimuat."), status: "error" });
            });
        return () => { active = false; };
    }, [projectId, validProjectId]);

    const project = detail.id === projectId ? detail.project : null;
    const isLoading = validProjectId && (detail.id !== projectId || detail.status === "loading");
    const pageError = !validProjectId
        ? "ID proyek tidak valid."
        : detail.id === projectId && detail.status === "error"
            ? detail.error
            : "";

    function handleSaved(updated: Project) {
        setDetail({ id: projectId, project: updated, error: "", status: "ready" });
        setEditing(false);
        setNotice("Perubahan proyek berhasil disimpan.");
    }

    async function toggleArchive() {
        if (!project) return;
        setBusy(true);
        setNotice("");
        try {
            const status = project.status === "active" ? "archived" : "active";
            const updated = await updateProject(project.id, { status });
            setDetail({ id: projectId, project: updated, error: "", status: "ready" });
            setNotice(status === "archived" ? "Proyek berhasil diarsipkan." : "Proyek berhasil diaktifkan kembali.");
        } catch (error) {
            setNotice(apiMessage(error, "Status proyek tidak dapat diperbarui."));
        } finally {
            setBusy(false);
        }
    }

    async function removeProject() {
        if (!project || !window.confirm(`Hapus proyek “${project.name}”? Tindakan ini tidak dapat dibatalkan.`)) return;
        setBusy(true);
        setNotice("");
        try {
            await deleteProject(project.id);
            navigate("/projects", { replace: true, state: { notice: "Proyek berhasil dihapus." } });
        } catch (error) {
            setNotice(apiMessage(error, "Proyek tidak dapat dihapus."));
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="p-6 md:p-8">
            <div className="mx-auto max-w-5xl">
                <Link to="/projects" className="inline-flex items-center gap-2 text-sm text-accent hover:underline"><ArrowLeft size={16} /> Kembali ke proyek</Link>
                {isLoading && <p className="py-16 text-center text-sm text-muted">Memuat detail proyek...</p>}
                {pageError && (
                    <div role="alert" className="mt-6 rounded-xl border border-border bg-surface p-6">
                        <h2 className="font-semibold text-text">Proyek tidak dapat dibuka</h2>
                        <p className="mt-2 text-sm text-muted">{pageError}</p>
                        <Link to="/projects" className="mt-4 inline-block rounded bg-accent px-4 py-2 text-sm font-medium text-accent-foreground">Kembali ke daftar proyek</Link>
                    </div>
                )}
                {!isLoading && project && (
                    <article className="mt-6 rounded-xl border border-border bg-surface p-6 md:p-8">
                        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                            <div className="min-w-0">
                                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${project.status === "active" ? "bg-accent-soft text-text" : "bg-surface-raised text-muted"}`}>
                                    {project.status === "active" ? "Aktif" : "Diarsipkan"}
                                </span>
                                <h2 className="mt-3 break-words text-2xl font-semibold text-text">{project.name}</h2>
                                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted">{project.description || "Belum ada deskripsi untuk proyek ini."}</p>
                            </div>
                            <div className="flex shrink-0 flex-wrap gap-2">
                                <button type="button" disabled={busy} onClick={() => setEditing(true)} className="inline-flex items-center gap-2 rounded border border-border px-3 py-2 text-sm text-muted hover:bg-surface disabled:opacity-50"><Pencil size={15} /> Edit</button>
                                <button type="button" disabled={busy} onClick={() => void toggleArchive()} className="inline-flex items-center gap-2 rounded border border-border px-3 py-2 text-sm text-muted hover:bg-surface disabled:opacity-50">
                                    {project.status === "active" ? <><Archive size={15} /> Arsipkan</> : <><RotateCcw size={15} /> Aktifkan</>}
                                </button>
                                <button type="button" disabled={busy} onClick={() => void removeProject()} className="inline-flex items-center gap-2 rounded border border-danger px-3 py-2 text-sm text-danger hover:bg-surface-raised disabled:opacity-50"><Trash2 size={15} /> Hapus</button>
                            </div>
                        </div>

                        {notice && <p role="status" className="mt-6 rounded border border-border bg-accent-soft px-4 py-3 text-sm text-text">{notice}</p>}
                        <div className="mt-8 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                            <div className="flex items-center gap-3 text-sm text-muted"><CalendarDays size={17} /><span>Dibuat {formatDate(project.created_at)}</span></div>
                            <div className="flex items-center gap-3 text-sm text-muted"><CalendarDays size={17} /><span>Diperbarui {formatDate(project.updated_at)}</span></div>
                        </div>
                    </article>
                )}
                {!isLoading && project && <ProjectFilesPanel projectId={project.id} />}
            </div>
            {editing && project && <ProjectFormModal project={project} onClose={() => setEditing(false)} onSaved={handleSaved} />}
        </section>
    );
}

export default ProjectDetailPage;
