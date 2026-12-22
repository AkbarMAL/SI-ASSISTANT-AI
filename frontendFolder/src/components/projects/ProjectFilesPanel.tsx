import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Download, FileText, Info, LoaderCircle, Trash2, Upload, X } from "lucide-react";
import {
  deleteProjectFile,
  downloadProjectFile,
  getProjectFile,
  getProjectFiles,
  uploadProjectFile,
  type ProjectFile,
} from "../../services/projectFiles";

interface ProjectFilesPanelProps {
  projectId: number;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(size)} ${units[unit]}`;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Waktu tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function errorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;
  if (!error.response) return "Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.";
  if (typeof error.response.data?.message === "string") return error.response.data.message;
  return fallback;
}

function statusLabel(status: ProjectFile["processing_status"]): string {
  return {
    pending: "Menunggu",
    processing: "Diproses",
    completed: "Selesai",
    failed: "Gagal diproses",
  }[status];
}

function ProjectFilesPanel({ projectId }: ProjectFilesPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(0);
  const [busyFileId, setBusyFileId] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(null);
  const [loadingFileId, setLoadingFileId] = useState<number | null>(null);

  useEffect(() => {
    let isCurrent = true;
    getProjectFiles(projectId)
      .then((projectFiles) => {
        if (isCurrent) setFiles(projectFiles);
      })
      .catch((error: unknown) => {
        if (isCurrent) setListError(errorMessage(error, "Daftar file tidak dapat dimuat."));
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => { isCurrent = false; };
  }, [projectId]);

  async function refreshFiles() {
    setLoading(true);
    setListError("");
    try {
      setFiles(await getProjectFiles(projectId));
    } catch (error) {
      setListError(errorMessage(error, "Daftar file tidak dapat dimuat."));
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload(file?: File) {
    if (!file) return;
    setActionError("");
    setNotice("");
    setUploading(true);
    setUploadProgress(0);

    try {
      const uploaded = await uploadProjectFile(projectId, file, setUploadProgress);
      setFiles((current) => [uploaded, ...current]);
      setNotice(`“${uploaded.file_name}” berhasil diunggah.`);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 422) {
        const fileError = error.response.data?.errors?.file?.[0];
        setActionError(fileError ?? error.response.data?.message ?? "Tipe atau ukuran file tidak valid.");
      } else {
        setActionError(errorMessage(error, "File tidak dapat diunggah."));
      }
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function showDetails(fileId: number) {
    setLoadingFileId(fileId);
    setActionError("");
    try {
      setSelectedFile(await getProjectFile(projectId, fileId));
    } catch (error) {
      setActionError(errorMessage(error, "Metadata file tidak dapat dimuat."));
    } finally {
      setLoadingFileId(null);
    }
  }

  async function downloadFile(file: ProjectFile) {
    setBusyFileId(file.id);
    setActionError("");
    try {
      const blob = await downloadProjectFile(projectId, file.id);
      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = file.file_name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      setActionError(errorMessage(error, "File tidak dapat diunduh."));
    } finally {
      setBusyFileId(null);
    }
  }

  async function removeFile(file: ProjectFile) {
    if (!window.confirm(`Hapus file “${file.file_name}” dari proyek ini?`)) return;
    setBusyFileId(file.id);
    setActionError("");
    setNotice("");
    try {
      const result = await deleteProjectFile(projectId, file.id);
      setFiles((current) => current.filter((item) => item.id !== file.id));
      if (selectedFile?.id === file.id) setSelectedFile(null);
      setNotice(result.cleanup_pending
        ? "File dihapus dari proyek; pembersihan storage privat sedang menunggu retry."
        : "File dan salinan privatnya berhasil dihapus.");
    } catch (error) {
      setActionError(errorMessage(error, "File tidak dapat dihapus."));
    } finally {
      setBusyFileId(null);
    }
  }

  return (
    <section aria-labelledby="project-files-title" className="border-t border-border pt-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Workspace resources</p>
          <h3 id="project-files-title" className="mt-1.5 font-display text-xl font-semibold text-text">Project files</h3>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">Dokumen yang tersimpan pada proyek ini. Pilih file secara eksplisit ketika nanti menggunakan konteks AI.</p>
        </div>
        <div className="shrink-0">
          <input
            ref={inputRef}
            type="file"
            name="file"
            className="sr-only"
            accept=".pdf,.txt,.md,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.rtf"
            onChange={(event) => {
              const selectedFile = event.currentTarget.files?.item(0);
              if (selectedFile) void handleUpload(selectedFile);
            }}
            aria-label="Pilih file untuk diunggah"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="ui-button-primary w-full px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {uploading ? <LoaderCircle className="animate-spin" size={16} /> : <Upload size={16} />}
            {uploading ? "Mengunggah..." : "Unggah file"}
          </button>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted">PDF, teks, CSV, dan dokumen Office; ukuran maksimum 20 MiB.</p>

      {uploading && (
        <div className="mt-4 rounded-lg border border-border bg-surface p-3" role="status" aria-live="polite">
          <div className="flex justify-between gap-4 text-xs text-muted">
            <span>Mengunggah file</span><span>{uploadProgress === null ? "Mengirim..." : `${uploadProgress}%`}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-raised">
            <div className={`h-full rounded-full bg-accent transition-all ${uploadProgress === null ? "w-1/3 animate-pulse" : ""}`} style={uploadProgress === null ? undefined : { width: `${uploadProgress}%` }} />
          </div>
        </div>
      )}

      {actionError && <p role="alert" className="mt-4 rounded-lg border border-danger/30 bg-surface-raised px-3.5 py-3 text-sm text-danger">{actionError}</p>}
      {notice && (
        <div role="status" className="mt-4 flex items-start justify-between gap-4 rounded-lg border border-border bg-accent-soft px-3.5 py-3 text-sm text-text">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Tutup pemberitahuan" className="shrink-0 text-muted hover:text-text"><X size={15} /></button>
        </div>
      )}

      <div className="mt-5">
        {loading && <div className="ui-surface flex min-h-32 items-center justify-center text-sm text-muted" role="status">Memuat file proyek...</div>}
        {!loading && listError && (
          <div className="ui-surface p-5" role="alert">
            <p className="text-sm text-muted">{listError}</p>
            <button type="button" onClick={() => void refreshFiles()} className="ui-button-primary mt-4 px-3.5 py-2 text-sm">Coba lagi</button>
          </div>
        )}
        {!loading && !listError && files.length === 0 && (
          <div className="ui-surface flex min-h-44 flex-col items-center justify-center px-5 py-9 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-accent-soft text-accent"><FileText size={18} /></span>
            <h4 className="mt-3 font-semibold text-text">Belum ada file</h4>
            <p className="mt-1.5 text-sm text-muted">Unggah dokumen pertama untuk menyimpannya bersama proyek ini.</p>
          </div>
        )}
        {!loading && !listError && files.length > 0 && (
          <ul className="ui-surface divide-y divide-border overflow-hidden">
            {files.map((file) => (
              <li key={file.id} className="flex flex-col gap-3 px-4 py-4 sm:px-5 md:flex-row md:items-center md:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent"><FileText size={17} /></span>
                  <div className="min-w-0">
                    <p className="break-all text-sm font-semibold text-text">{file.file_name}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] text-muted">
                      <span>{file.mime_type}</span><span aria-hidden="true">·</span><span>{formatFileSize(file.file_size)}</span><span aria-hidden="true">·</span><span>{formatDate(file.created_at)}</span>
                    </div>
                    <span className={`ui-badge mt-2 px-2 py-0.5 text-[10px] ${file.processing_status === "completed" ? "border-accent/30 text-accent" : file.processing_status === "failed" ? "border-danger/30 text-danger" : ""}`}>
                      {statusLabel(file.processing_status)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 border-t border-border pt-2 md:shrink-0 md:border-0 md:pt-0">
                  <button type="button" disabled={loadingFileId === file.id} onClick={() => void showDetails(file.id)} aria-label={`Lihat metadata ${file.file_name}`} title="Detail file" className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-raised hover:text-text disabled:opacity-50"><Info size={16} /></button>
                  <button type="button" disabled={busyFileId === file.id} onClick={() => void downloadFile(file)} aria-label={`Unduh ${file.file_name}`} title="Unduh file" className="rounded-lg p-2 text-muted transition-colors hover:bg-accent-soft hover:text-accent disabled:opacity-50"><Download size={16} /></button>
                  <button type="button" disabled={busyFileId === file.id} onClick={() => void removeFile(file)} aria-label={`Hapus ${file.file_name}`} title="Hapus file" className="rounded-lg p-2 text-danger transition-colors hover:bg-surface-raised disabled:opacity-50"><Trash2 size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selectedFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedFile(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="file-metadata-title" className="w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Project file</p>
                <h4 id="file-metadata-title" className="mt-1 font-display text-lg font-semibold text-text">Metadata file</h4>
              </div>
              <button type="button" onClick={() => setSelectedFile(null)} aria-label="Tutup metadata" className="rounded-lg p-1.5 text-muted hover:bg-surface-raised hover:text-text"><X size={17} /></button>
            </div>
            <dl className="mt-5 divide-y divide-border">
              <div className="py-3"><dt className="text-xs text-muted">Nama</dt><dd className="mt-1 break-all text-sm text-text">{selectedFile.file_name}</dd></div>
              <div className="py-3"><dt className="text-xs text-muted">Tipe file</dt><dd className="mt-1 break-all font-mono text-xs text-text">{selectedFile.mime_type}</dd></div>
              <div className="grid grid-cols-2 gap-4 py-3">
                <div><dt className="text-xs text-muted">Ukuran</dt><dd className="mt-1 text-sm text-text">{formatFileSize(selectedFile.file_size)}</dd></div>
                <div><dt className="text-xs text-muted">Status</dt><dd className="mt-1 text-sm text-text">{statusLabel(selectedFile.processing_status)}</dd></div>
              </div>
              <div className="py-3"><dt className="text-xs text-muted">Diunggah</dt><dd className="mt-1 text-sm text-text">{formatDate(selectedFile.created_at)}</dd></div>
              <div className="py-3"><dt className="text-xs text-muted">Diperbarui</dt><dd className="mt-1 text-sm text-text">{formatDate(selectedFile.updated_at)}</dd></div>
            </dl>
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => setSelectedFile(null)} className="ui-button-primary px-4 py-2 text-sm">Tutup</button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

export default ProjectFilesPanel;
