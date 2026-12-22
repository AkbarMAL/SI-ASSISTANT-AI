import { useEffect, useState } from "react";
import axios from "axios";
import { Archive, ArrowLeft, CalendarClock, CalendarPlus, Hash, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProjectFilesPanel from "../components/projects/ProjectFilesPanel";
import ProjectFormModal from "../components/projects/ProjectFormModal";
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
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Waktu tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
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
    let isCurrent = true;
    getProject(projectId)
      .then((project) => {
        if (isCurrent) setDetail({ id: projectId, project, error: "", status: "ready" });
      })
      .catch((error: unknown) => {
        if (isCurrent) setDetail({ id: projectId, project: null, error: apiMessage(error, "Detail proyek tidak dapat dimuat."), status: "error" });
      });
    return () => { isCurrent = false; };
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
    <div className="mx-auto w-full max-w-[1280px] px-5 py-7 sm:px-8 sm:py-9 xl:px-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm">
        <Link to="/projects" className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-accent">
          <ArrowLeft size={15} aria-hidden="true" /> Projects
        </Link>
        {project && <><span className="text-border" aria-hidden="true">/</span><span className="max-w-[55vw] truncate font-medium text-text" aria-current="page">{project.name}</span></>}
      </nav>

      {isLoading && (
        <div className="ui-surface flex min-h-64 items-center justify-center text-sm text-muted" role="status">Memuat detail proyek...</div>
      )}

      {pageError && (
        <div className="ui-surface p-6 sm:p-8" role="alert">
          <p className="font-mono text-xs uppercase tracking-wider text-muted">Project workspace</p>
          <h2 className="mt-2 font-display text-xl font-semibold text-text">Proyek tidak dapat dibuka</h2>
          <p className="mt-2 text-sm text-muted">{pageError}</p>
          <Link to="/projects" className="ui-button-primary mt-5 px-4 py-2.5 text-sm"><ArrowLeft size={15} /> Kembali ke Projects</Link>
        </div>
      )}

      {!isLoading && project && (
        <>
          <section className="border-b border-border pb-7">
            <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`ui-badge px-2.5 py-1 text-xs ${project.status === "active" ? "border-accent/30 bg-accent-soft text-accent" : ""}`}>
                    {project.status === "active" ? "Aktif" : "Diarsipkan"}
                  </span>
                  <span className="font-mono text-[11px] text-muted">Project #{project.id}</span>
                </div>
                <h2 className="mt-3 break-words font-display text-3xl font-semibold tracking-tight text-text sm:text-4xl">{project.name}</h2>
                <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-muted">{project.description || "Belum ada deskripsi untuk proyek ini."}</p>
              </div>
              <div className="flex flex-wrap gap-2 xl:shrink-0">
                <button type="button" disabled={busy} onClick={() => setEditing(true)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3.5 py-2.5 text-sm text-text transition-colors hover:bg-surface-raised disabled:opacity-50"><Pencil size={15} /> Edit</button>
                <button type="button" disabled={busy} onClick={() => void toggleArchive()} className="inline-flex items-center gap-2 rounded-lg border border-border px-3.5 py-2.5 text-sm text-text transition-colors hover:bg-surface-raised disabled:opacity-50">
                  {project.status === "active" ? <><Archive size={15} /> Arsipkan</> : <><RotateCcw size={15} /> Aktifkan kembali</>}
                </button>
                <button type="button" disabled={busy} onClick={() => void removeProject()} className="inline-flex items-center gap-2 rounded-lg border border-danger/40 px-3.5 py-2.5 text-sm text-danger transition-colors hover:bg-surface-raised disabled:opacity-50"><Trash2 size={15} /> Hapus</button>
              </div>
            </div>
            {notice && <p role="status" className="mt-5 rounded-lg border border-border bg-accent-soft px-4 py-3 text-sm text-text">{notice}</p>}
          </section>

          <section aria-labelledby="project-overview-title" className="py-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h3 id="project-overview-title" className="font-display text-lg font-semibold text-text">Project overview</h3>
                <p className="mt-1 text-sm text-muted">Informasi dasar workspace proyek.</p>
              </div>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <div className="ui-surface flex items-start gap-3 p-4">
                <CalendarPlus size={17} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                <div><dt className="text-xs text-muted">Dibuat</dt><dd className="mt-1 text-sm text-text">{formatDate(project.created_at)}</dd></div>
              </div>
              <div className="ui-surface flex items-start gap-3 p-4">
                <CalendarClock size={17} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                <div><dt className="text-xs text-muted">Terakhir diperbarui</dt><dd className="mt-1 text-sm text-text">{formatDate(project.updated_at)}</dd></div>
              </div>
              <div className="ui-surface flex items-start gap-3 p-4 sm:col-span-2 xl:col-span-1">
                <Hash size={17} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                <div><dt className="text-xs text-muted">ID proyek</dt><dd className="mt-1 font-mono text-sm text-text">{project.id}</dd></div>
              </div>
            </dl>
          </section>

          <ProjectFilesPanel projectId={project.id} />
        </>
      )}

      {editing && project && <ProjectFormModal project={project} onClose={() => setEditing(false)} onSaved={handleSaved} />}
    </div>
  );
}

export default ProjectDetailPage;
