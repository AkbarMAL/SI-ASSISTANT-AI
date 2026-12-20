import { useState, type FormEvent } from "react";
import axios from "axios";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";

interface LocationState {
    from?: { pathname?: string };
}

function LoginPage() {
    const { signIn, status } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState<Record<string, string[]>>({});
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (status === "authenticated") return <Navigate to="/dashboard" replace />;

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setErrors({});
        setMessage("");
        setSubmitting(true);

        try {
            await signIn(email, password);
            const destination = (location.state as LocationState | null)?.from?.pathname ?? "/dashboard";
            navigate(destination, { replace: true });
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 422) {
                setErrors(error.response.data?.errors ?? {});
                setMessage(error.response.data?.message ?? "Periksa kembali email dan password.");
            } else if (axios.isAxiosError(error) && !error.response) {
                setMessage("Tidak dapat menghubungi server. Periksa koneksi dan coba lagi.");
            } else if (axios.isAxiosError(error) && error.response?.status === 419) {
                setMessage("Sesi keamanan kedaluwarsa. Muat ulang halaman lalu coba lagi.");
            } else {
                setMessage("Login gagal. Silakan coba lagi.");
            }
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-app-bg px-4 py-10">
            <section className="w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-sm">
                <Link to="/login" className="flex items-center gap-3" aria-label="SI Assistant AI">
                    <span className="flex h-9 w-9 items-center justify-center rounded bg-accent font-semibold text-accent-foreground">SI</span>
                    <span className="font-semibold text-text">SI Assistant AI</span>
                </Link>
                <h1 className="mt-8 text-2xl font-semibold text-text">Selamat datang kembali</h1>
                <p className="mt-2 text-sm text-muted">Masuk untuk melanjutkan ke workspace Anda.</p>

                <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
                    {message && <p role="alert" className="rounded bg-surface-raised p-3 text-sm text-danger">{message}</p>}
                    <label className="block text-sm font-medium text-text">
                        Email
                        <input
                            type="email"
                            autoComplete="email"
                            required
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            className="mt-1.5 w-full rounded border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                        />
                        {errors.email?.map((error) => <span key={error} className="mt-1 block text-xs text-danger">{error}</span>)}
                    </label>
                    <label className="block text-sm font-medium text-text">
                        Password
                        <input
                            type="password"
                            autoComplete="current-password"
                            required
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            className="mt-1.5 w-full rounded border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                        />
                        {errors.password?.map((error) => <span key={error} className="mt-1 block text-xs text-danger">{error}</span>)}
                    </label>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {submitting ? "Memproses..." : "Masuk"}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-muted">
                    Belum punya akun? <Link to="/register" className="font-semibold text-accent hover:underline">Daftar</Link>
                </p>
            </section>
        </main>
    );
}

export default LoginPage;
