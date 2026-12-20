import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth";

function GuestRoute() {
    const { status } = useAuth();

    if (status === "loading") {
        return <div className="p-8 text-sm text-[#3F493F]">Memeriksa sesi...</div>;
    }

    if (status === "authenticated") {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
}

export default GuestRoute;
