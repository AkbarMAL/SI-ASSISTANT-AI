import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    withCredentials: true,
    withXSRFToken: true,
    // Let Axios serialize JSON bodies and the browser set multipart boundaries for FormData.
    headers: {
        Accept: "application/json",
    },
});

let csrfCookieReady = false;
let csrfCookieRequest: Promise<void> | null = null;

/** Fetch Sanctum's CSRF cookie once before a state-changing request. */
export async function initializeCsrfCookie(): Promise<void> {
    if (csrfCookieReady) return;

    if (!csrfCookieRequest) {
        csrfCookieRequest = api
            .get("/sanctum/csrf-cookie")
            .then(() => {
                csrfCookieReady = true;
            })
            .finally(() => {
                csrfCookieRequest = null;
            });
    }

    await csrfCookieRequest;
}

api.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
        if (!axios.isAxiosError(error)) return Promise.reject(error);

        const request = error.config as
            | (NonNullable<typeof error.config> & { _csrfRetried?: boolean })
            | undefined;

        if (
            error.response?.status === 419 &&
            request &&
            !request._csrfRetried &&
            !request.url?.includes("/sanctum/csrf-cookie")
        ) {
            request._csrfRetried = true;
            csrfCookieReady = false;
            await initializeCsrfCookie();
            return api.request(request);
        }

        if (
            error.response?.status === 401 &&
            !request?.url?.includes("/api/login") &&
            !request?.url?.includes("/api/register") &&
            !request?.url?.includes("/api/logout") &&
            typeof window !== "undefined"
        ) {
            window.dispatchEvent(new Event("auth:unauthorized"));
        }

        return Promise.reject(error);
    },
);

export default api;
