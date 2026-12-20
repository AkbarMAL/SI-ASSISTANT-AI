import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Download, FileText, Info, LoaderCircle, Trash2, Upload } from "lucide-react";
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
    return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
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
        let active = true;

        getProjectFiles(projectId)
            .then((projectFiles) => {
                if (active) setFiles(projectFiles);
            })
            .catch((error: unknown) => {
                if (active) setListError(errorMessage(error, "Daftar file tidak dapat dimuat."));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => { active = false; };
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
        <section className="mt-8 rounded-xl border border-border bg-surface p-5 md:p-6" aria-labelledby="project-files-title">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                    <h3 id="project-files-title" className="text-lg font-semibold text-text">File proyek</h3>
                    <p className="mt-1 text-sm text-muted">Dokumen yang disimpan di proyek ini dapat dipilih sebagai konteks untuk fitur berikutnya.</p>
                </div>
                <div>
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
                        className="inline-flex items-center justify-center gap-2 rounded bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {uploading ? <LoaderCircle className="animate-spin" size={17} /> : <Upload size={17} />}
                        {uploading ? "Mengunggah..." : "Unggah file"}
                    </button>
                </div>
            </div>

            <p className="mt-3 text-xs text-muted">PDF, teks, CSV, dan dokumen Office; ukuran maksimum 20 MiB.</p>

            {uploading && (
                <div className="mt-4" role="status" aria-live="polite">
                    <div className="flex justify-between text-xs text-muted">
                        <span>Mengunggah file</span><span>{uploadProgress === null ? "Mengirim..." : `${uploadProgress}%`}</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-accent-soft">
                        <div className={`h-full rounded-full bg-accent transition-all ${uploadProgress === null ? "w-1/3 animate-pulse" : ""}`} style={uploadProgress === null ? undefined : { width: `${uploadProgress}%` }} />
                    </div>
                </div>
            )}

            {actionError && <p role="alert" className="mt-4 rounded bg-surface-raised px-3 py-2.5 text-sm text-danger">{actionError}</p>}
            {notice && <p role="status" className="mt-4 rounded border border-border bg-accent-soft px-3 py-2.5 text-sm text-text">{notice}</p>}

            {loading && <p className="py-10 text-center text-sm text-muted">Memuat file proyek...</p>}
            {!loading && listError && (
                <div role="alert" className="mt-5 rounded border border-border bg-app-bg p-4">
                    <p className="text-sm text-muted">{listError}</p>
                    <button type="button" onClick={() => void refreshFiles()} className="mt-3 rounded bg-accent px-3 py-2 text-sm font-medium text-accent-foreground">Coba lagi</button>
                </div>
            )}
            {!loading && !listError && files.length === 0 && (
                <div className="mt-5 rounded-lg border border-dashed border-border bg-app-bg px-5 py-9 text-center">
                    <FileText className="mx-auto text-accent" size={30} />
                    <p className="mt-3 font-medium text-text">Belum ada file</p>
                    <p className="mt-1 text-sm text-muted">Unggah dokumen pertama untuk menyimpannya bersama proyek ini.</p>
                </div>
            )}

            {!loading && !listError && files.length > 0 && (
                <ul className="mt-5 divide-y divide-[#BECABC] rounded-lg border border-border bg-app-bg">
                    {files.map((file) => (
                        <li key={file.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 items-start gap-3">
                                <span className="mt-0.5 rounded bg-accent-soft p-2 text-accent"><FileText size={18} /></span>
                                <div className="min-w-0">
                                    <p className="break-all text-sm font-medium text-text">{file.file_name}</p>
                                    <p className="mt-1 text-xs text-muted">
                                        {formatFileSize(file.file_size)} · {file.mime_type} · {formatDate(file.created_at)}
                                    </p>
                                    <span className="mt-2 inline-flex rounded-full bg-surface-raised px-2.5 py-1 text-xs text-muted">
                                        {statusLabel(file.processing_status)}
                                    </span>
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                                <button type="button" disabled={loadingFileId === file.id} onClick={() => void showDetails(file.id)} aria-label={`Lihat metadata ${file.file_name}`} className="rounded p-2 text-muted hover:bg-surface-raised disabled:opacity-50">
                                    <Info size={17} />
                                </button>
                                <button type="button" disabled={busyFileId === file.id} onClick={() => void downloadFile(file)} aria-label={`Unduh ${file.file_name}`} className="rounded p-2 text-accent hover:bg-accent-soft disabled:opacity-50">
                                    <Download size={17} />
                                </button>
                                <button type="button" disabled={busyFileId === file.id} onClick={() => void removeFile(file)} aria-label={`Hapus ${file.file_name}`} className="rounded p-2 text-danger hover:bg-surface-raised disabled:opacity-50">
                                    <Trash2 size={17} />
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {selectedFile && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <section role="dialog" aria-modal="true" aria-labelledby="file-metadata-title" className="w-full max-w-md rounded-xl border border-border bg-app-bg p-6 shadow-xl">
                        <h4 id="file-metadata-title" className="text-lg font-semibold text-text">Metadata file</h4>
                        <dl className="mt-4 space-y-3 text-sm">
                            <div><dt className="text-xs text-muted">Nama</dt><dd className="mt-0.5 break-all text-text">{selectedFile.file_name}</dd></div>
                            <div><dt className="text-xs text-muted">Tipe</dt><dd className="mt-0.5 text-text">{selectedFile.mime_type}</dd></div>
                            <div><dt className="text-xs text-muted">Ukuran</dt><dd className="mt-0.5 text-text">{formatFileSize(selectedFile.file_size)}</dd></div>
                            <div><dt className="text-xs text-muted">Status</dt><dd className="mt-0.5 text-text">{statusLabel(selectedFile.processing_status)}</dd></div>
                            <div><dt className="text-xs text-muted">Diunggah</dt><dd className="mt-0.5 text-text">{formatDate(selectedFile.created_at)}</dd></div>
                            <div><dt className="text-xs text-muted">Diperbarui</dt><dd className="mt-0.5 text-text">{formatDate(selectedFile.updated_at)}</dd></div>
                        </dl>
                        <div className="mt-6 flex justify-end">
                            <button type="button" onClick={() => setSelectedFile(null)} className="rounded bg-accent px-4 py-2 text-sm font-medium text-accent-foreground">Tutup</button>
                        </div>
                    </section>
                </div>
            )}
        </section>
    );
}

export default ProjectFilesPanel;
