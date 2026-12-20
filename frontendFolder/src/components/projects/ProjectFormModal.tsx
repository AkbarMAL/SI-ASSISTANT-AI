import { useState, type FormEvent } from "react";
import axios from "axios";
import { X } from "lucide-react";
import {
    createProject,
    updateProject,
    type Project,
    type ProjectInput,
} from "../../services/projects";

interface ProjectFormModalProps {
    project?: Project;
    onClose: () => void;
    onSaved: (project: Project, created: boolean) => void;
}

function ProjectFormModal({ project, onClose, onSaved }: ProjectFormModalProps) {
    const [name, setName] = useState(project?.name ?? "");
    const [description, setDescription] = useState(project?.description ?? "");
    const [errors, setErrors] = useState<Record<string, string[]>>({});
    const [requestError, setRequestError] = useState("");
    const [saving, setSaving] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setErrors({});
        setRequestError("");
        setSaving(true);

        const input: ProjectInput = {
            name: name.trim(),
            description: description.trim() || null,
        };

        try {
            const savedProject = project
                ? await updateProject(project.id, input)
                : await createProject(input);
            onSaved(savedProject, !project);
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 422) {
                setErrors(error.response.data?.errors ?? {});
                setRequestError(error.response.data?.message ?? "Periksa kembali data proyek.");
            } else if (axios.isAxiosError(error) && !error.response) {
                setRequestError("Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.");
            } else if (axios.isAxiosError(error) && error.response?.status === 403) {
                setRequestError("Anda tidak memiliki akses untuk mengubah proyek ini.");
            } else {
                setRequestError("Proyek tidak dapat disimpan. Silakan coba lagi.");
            }
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="project-form-title"
                className="w-full max-w-lg rounded-xl border border-border bg-app-bg p-6 shadow-xl"
            >
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2 id="project-form-title" className="text-xl font-semibold text-text">
                            {project ? "Edit proyek" : "Buat proyek baru"}
                        </h2>
                        <p className="mt-1 text-sm text-muted">
                            Simpan informasi dasar workspace proyek Anda.
                        </p>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Tutup" className="rounded p-1 text-muted hover:bg-surface-raised">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    {requestError && <p role="alert" className="rounded bg-surface-raised p-3 text-sm text-danger">{requestError}</p>}
                    <label className="block text-sm font-medium text-text">
                        Nama proyek
                        <input
                            autoFocus
                            required
                            maxLength={255}
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            className="mt-1.5 w-full rounded border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                        />
                        {errors.name?.map((error) => <span key={error} className="mt-1 block text-xs text-danger">{error}</span>)}
                    </label>
                    <label className="block text-sm font-medium text-text">
                        Deskripsi <span className="font-normal text-muted">(opsional)</span>
                        <textarea
                            rows={4}
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            className="mt-1.5 w-full resize-y rounded border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                        />
                        {errors.description?.map((error) => <span key={error} className="mt-1 block text-xs text-danger">{error}</span>)}
                    </label>
                    <div className="flex justify-end gap-3 pt-2">
                        <button type="button" onClick={onClose} className="rounded border border-border px-4 py-2 text-sm text-muted hover:bg-surface">
                            Batal
                        </button>
                        <button type="submit" disabled={saving} className="rounded bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
                            {saving ? "Menyimpan..." : project ? "Simpan perubahan" : "Buat proyek"}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

export default ProjectFormModal;
