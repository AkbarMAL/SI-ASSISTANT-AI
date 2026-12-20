import api from "./api";

export interface ProjectFile {
    id: number;
    file_name: string;
    mime_type: string;
    file_size: number;
    processing_status: "pending" | "processing" | "completed" | "failed";
    created_at: string;
    updated_at: string;
}

interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
}

interface DeleteResponse {
    success: boolean;
    message: string;
    cleanup_pending: boolean;
}

export async function getProjectFiles(projectId: number): Promise<ProjectFile[]> {
    const response = await api.get<ApiResponse<ProjectFile[]>>(`/api/projects/${projectId}/files`);
    return response.data.data;
}

export async function getProjectFile(projectId: number, fileId: number): Promise<ProjectFile> {
    const response = await api.get<ApiResponse<ProjectFile>>(
        `/api/projects/${projectId}/files/${fileId}`,
    );
    return response.data.data;
}

export async function uploadProjectFile(
    projectId: number,
    file: File,
    onProgress: (percent: number | null) => void,
): Promise<ProjectFile> {
    const formData = new FormData();
    formData.append("file", file);
    
    const response = await api.post<ApiResponse<ProjectFile>>(
        `/api/projects/${projectId}/files`,
        formData,
        {
            onUploadProgress: ({ loaded, total }) => {
                onProgress(total ? Math.round((loaded / total) * 100) : null);
            },
        },
    );

    return response.data.data;
}

export async function downloadProjectFile(projectId: number, fileId: number): Promise<Blob> {
    const response = await api.get<Blob>(
        `/api/projects/${projectId}/files/${fileId}/download`,
        { responseType: "blob" },
    );
    return response.data;
}

export async function deleteProjectFile(projectId: number, fileId: number): Promise<DeleteResponse> {
    const response = await api.delete<DeleteResponse>(
        `/api/projects/${projectId}/files/${fileId}`,
    );
    return response.data;
}
