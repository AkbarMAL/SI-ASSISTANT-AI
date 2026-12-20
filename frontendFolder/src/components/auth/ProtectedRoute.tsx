import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth";

function ProtectedRoute() {
    const { status, refreshUser } = useAuth();
    const location = useLocation();

    if (status === "loading") {
        return <div className="p-8 text-sm text-[#3F493F]">Memeriksa sesi...</div>;
    }

    if (status === "error") {
        return (
            <div className="p-8" role="alert">
                <p className="text-sm text-[#3F493F]">
                    Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.
                </p>
                <button
                    type="button"
                    onClick={() => void refreshUser()}
                    className="mt-3 rounded bg-[#00652C] px-4 py-2 text-sm font-medium text-white"
                >
                    Coba lagi
                </button>
            </div>
        );
    }

    if (status === "unauthenticated") {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
