import { useEffect, useState } from "react";
import axios from "axios";
import {
  AudioLines,
  BookOpen,
  Code2,
  FileText,
  FolderKanban,
  GitFork,
  MessageSquarePlus,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import { getProjectFiles } from "../services/projectFiles";
import { getProjects, type Project } from "../services/projects";

const aiTools: Array<{ name: string; description: string; path: string; icon: LucideIcon }> = [
  { name: "Interview Analyzer", description: "Analisis wawancara", path: "/interview-analyzer", icon: AudioLines },
  { name: "Diagram Studio", description: "Diagram dan alur kerja", path: "/diagram-studio", icon: GitFork },
  { name: "PRD Generator", description: "Spesifikasi produk", path: "/prd-generator", icon: FileText },
  { name: "Research Assistant", description: "Riset dan referensi", path: "/research-assistant", icon: BookOpen },
  { name: "Report Generator", description: "Laporan teknis", path: "/report-generator", icon: FileText },
  { name: "Coding Assistant", description: "Tinjauan kode dan API", path: "/coding-assistant", icon: Code2 },
];

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

function formatUpdatedAt(value: string): string {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Waktu tidak tersedia";

  const elapsed = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(elapsed / 60_000);
  const hours = Math.floor(elapsed / 3_600_000);
  const days = Math.floor(elapsed / 86_400_000);

  if (minutes < 1) return "Baru saja";
  if (hours < 1) return `${minutes} menit lalu`;
  if (hours < 24) return `${hours} jam lalu`;
  if (days < 7) return `${days} hari lalu`;

  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(value));
}

function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [documentCount, setDocumentCount] = useState<number | null>(null);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [documentsUnavailable, setDocumentsUnavailable] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    getProjects()
      .then(async (loadedProjects) => {
        if (!isCurrent) return;

        const recentProjects = [...loadedProjects].sort(
          (first, second) => Date.parse(second.updated_at) - Date.parse(first.updated_at),
        );
        setProjects(recentProjects);
        setProjectsLoading(false);

        if (loadedProjects.length === 0) {
          setDocumentCount(0);
          setDocumentsLoading(false);
          return;
        }

        const fileCounts = await Promise.all(
          loadedProjects.map(async (project) => {
            try {
              return (await getProjectFiles(project.id)).length;
            } catch {
              return null;
            }
          }),
        );

        if (!isCurrent) return;
        const failedProjectCount = fileCounts.filter((count) => count === null).length;
        setDocumentsUnavailable(failedProjectCount > 0);
        setDocumentCount(
          failedProjectCount === 0
            ? fileCounts.reduce<number>((total, count) => total + (count ?? 0), 0)
            : null,
        );
        setDocumentsLoading(false);
      })
      .catch((error: unknown) => {
        if (!isCurrent) return;
        setProjectsError(
          axios.isAxiosError(error) && !error.response
            ? "Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi."
            : "Data proyek tidak dapat dimuat saat ini.",
        );
        setProjectsLoading(false);
        setDocumentsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const activeProjectCount = projects.filter((project) => project.status === "active").length;
  const recentProjects = projects.slice(0, 4);
  const firstName = user?.name.trim().split(/\s+/)[0];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9 xl:px-10">
      <section className="flex flex-col justify-between gap-6 border-b border-border pb-7 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">Workspace akademik</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-text sm:text-4xl">
            {greeting()}{firstName ? `, ${firstName}` : ""}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted sm:text-base">
            Lanjutkan pekerjaan Anda, kelola proyek, dan siapkan ruang kerja untuk berbagai alat AI.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <Link to="/ai-chat" className="ui-button-primary px-4 py-3 text-sm">
            <MessageSquarePlus size={17} aria-hidden="true" />
            Buka AI Chat
          </Link>
          <span className="text-xs text-muted">Ruang percakapan belum tersedia.</span>
        </div>
      </section>

      <section aria-label="Ringkasan workspace" className="grid gap-4 border-b border-border py-6 sm:grid-cols-2 sm:gap-0 sm:py-7">
        <div className="flex items-center gap-4 rounded-lg px-4 py-2 sm:border-r sm:border-border sm:pl-0">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <FolderKanban size={19} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs text-muted">Proyek aktif</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-text">
              {projectsLoading ? "—" : projectsError ? "—" : activeProjectCount}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-lg px-4 py-2 sm:pl-6">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <FileText size={19} aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs text-muted">Dokumen proyek</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-text">
              {documentsLoading ? "—" : documentCount ?? "—"}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-8 pt-7 xl:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.9fr)] xl:gap-8">
        <section aria-labelledby="recent-projects-title">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h3 id="recent-projects-title" className="font-display text-xl font-semibold text-text">Proyek terbaru</h3>
              <p className="mt-1 text-sm text-muted">Proyek Anda, diurutkan berdasarkan pembaruan terakhir.</p>
            </div>
            <Link to="/projects" className="shrink-0 text-sm font-medium text-accent hover:underline">Lihat semua →</Link>
          </div>

          {projectsLoading && (
            <div className="ui-surface flex min-h-48 items-center justify-center text-sm text-muted" role="status">
              Memuat proyek...
            </div>
          )}

          {!projectsLoading && projectsError && (
            <div className="ui-surface p-5" role="alert">
              <p className="text-sm text-muted">{projectsError}</p>
              <Link to="/projects" className="mt-3 inline-flex text-sm font-medium text-accent hover:underline">Buka Proyek Saya</Link>
            </div>
          )}

          {!projectsLoading && !projectsError && recentProjects.length === 0 && (
            <div className="ui-surface flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center">
              <div className="flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent">
                <FolderKanban size={20} aria-hidden="true" />
              </div>
              <h4 className="mt-4 font-display text-lg font-semibold text-text">Belum ada proyek</h4>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted">Buat proyek pertama Anda untuk menyimpan dokumen dan pekerjaan dalam satu workspace.</p>
              <Link to="/projects?create=1" className="ui-button-primary mt-5 px-4 py-2.5 text-sm">Buat proyek</Link>
            </div>
          )}

          {!projectsLoading && !projectsError && recentProjects.length > 0 && (
            <ul className="ui-surface divide-y divide-border overflow-hidden">
              {recentProjects.map((project) => (
                <li key={project.id}>
                  <Link to={`/projects/${project.id}`} className="group flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-surface-raised sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${project.status === "active" ? "bg-accent" : "bg-muted"}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <h4 className="truncate font-medium text-text group-hover:text-accent">{project.name}</h4>
                        <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted">{project.description || "Belum ada deskripsi proyek."}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 pl-5 sm:pl-0">
                      <span className="ui-badge px-2.5 py-1 text-xs">{project.status === "active" ? "Aktif" : "Diarsipkan"}</span>
                      <span className="min-w-20 text-right font-mono text-[11px] text-muted">{formatUpdatedAt(project.updated_at)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-8">
          <section aria-labelledby="ai-tools-title">
            <div className="mb-4">
              <h3 id="ai-tools-title" className="font-display text-xl font-semibold text-text">AI Tools</h3>
              <p className="mt-1 text-sm text-muted">Pintasan ke alat khusus SI Assistant AI.</p>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-2">
              {aiTools.map(({ name, description, path, icon: Icon }) => (
                <Link key={path} to={path} className="ui-surface group flex min-h-[68px] items-center gap-3 p-3 transition-colors hover:bg-surface-raised">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-text group-hover:text-accent">{name}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">{description}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section aria-label="Informasi workspace" className="rounded-lg border border-border bg-surface-raised/50 p-4">
            <div className="flex items-start gap-3">
              <Sparkles size={17} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <p className="text-sm leading-6 text-muted">
                {documentsUnavailable
                  ? "Sebagian daftar dokumen belum dapat dimuat. Buka proyek untuk mencoba kembali."
                  : documentsLoading
                    ? "Menghitung dokumen yang tersimpan di proyek Anda."
                    : projectsError
                      ? "Data workspace akan tersedia kembali setelah koneksi berhasil."
                      : "Dokumen hanya dihitung dari file yang tersimpan pada proyek Anda."}
              </p>
            </div>
          </section>
        </div>
      </div>

      {documentCount === null && !documentsLoading && !projectsError && (
        <p className="sr-only" role="status">Jumlah dokumen tidak dapat ditampilkan karena sebagian data proyek gagal dimuat.</p>
      )}
    </div>
  );
}

export default DashboardPage;
