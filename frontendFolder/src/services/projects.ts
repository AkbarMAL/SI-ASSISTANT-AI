import api from "./api";

export type ProjectStatus = "active" | "archived";

export interface Project {
    id: number;
    name: string;
    description: string | null;
    status: ProjectStatus;
    created_at: string;
    updated_at: string;
}

export interface ProjectInput {
    name: string;
    description: string | null;
}

interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
}

export async function getProjects(): Promise<Project[]> {
    const response = await api.get<ApiResponse<Project[]>>("/api/projects");
    return response.data.data;
}

export async function getProject(projectId: number): Promise<Project> {
    const response = await api.get<ApiResponse<Project>>(`/api/projects/${projectId}`);
    return response.data.data;
}

export async function createProject(input: ProjectInput): Promise<Project> {
    const response = await api.post<ApiResponse<Project>>("/api/projects", input);
    return response.data.data;
}

export async function updateProject(
    projectId: number,
    input: Partial<ProjectInput> & { status?: ProjectStatus },
): Promise<Project> {
    const response = await api.patch<ApiResponse<Project>>(
        `/api/projects/${projectId}`,
        input,
    );
    return response.data.data;
}

export async function deleteProject(projectId: number): Promise<void> {
    await api.delete(`/api/projects/${projectId}`);
}
