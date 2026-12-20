import axios from "axios";
import api, { initializeCsrfCookie } from "./api";

export interface User {
    id: number;
    name: string;
    email: string;
    settings?: {
        theme: string;
        ai_model: string | null;
    } | null;
}

interface AuthResponse {
    user: User;
}

export async function getCurrentUser(): Promise<User | null> {
    try {
        const response = await api.get<AuthResponse>("/api/user");
        return response.data.user;
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
            return null;
        }

        throw error;
    }
}

export async function login(email: string, password: string): Promise<User> {
    await initializeCsrfCookie();
    const response = await api.post<AuthResponse>("/api/login", { email, password });
    return response.data.user;
}

export async function register(
    name: string,
    email: string,
    password: string,
    password_confirmation: string,
): Promise<User> {
    await initializeCsrfCookie();
    const response = await api.post<AuthResponse>("/api/register", {
        name,
        email,
        password,
        password_confirmation,
    });
    return response.data.user;
}

export async function logout(): Promise<void> {
    await initializeCsrfCookie();
    await api.post("/api/logout");
}
