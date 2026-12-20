import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";
import axios from "axios";
import * as authService from "../services/auth";
import type { User } from "../services/auth";
import { AuthContext, type AuthContextValue } from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [status, setStatus] = useState<AuthContextValue["status"]>("loading");

    const refreshUser = useCallback(async () => {
        setStatus("loading");
        try {
            const currentUser = await authService.getCurrentUser();
            setUser(currentUser);
            setStatus(currentUser ? "authenticated" : "unauthenticated");
        } catch {
            setUser(null);
            setStatus("error");
        }
    }, []);

    useEffect(() => {
        let active = true;

        authService.getCurrentUser()
            .then((currentUser) => {
                if (!active) return;
                setUser(currentUser);
                setStatus(currentUser ? "authenticated" : "unauthenticated");
            })
            .catch(() => {
                if (!active) return;
                setUser(null);
                setStatus("error");
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        const handleUnauthorized = () => {
            setUser(null);
            setStatus("unauthenticated");
        };

        window.addEventListener("auth:unauthorized", handleUnauthorized);
        return () => window.removeEventListener("auth:unauthorized", handleUnauthorized);
    }, []);

    const signIn = useCallback(async (email: string, password: string) => {
        const loggedInUser = await authService.login(email, password);
        setUser(loggedInUser);
        setStatus("authenticated");
    }, []);

    const signUp = useCallback(
        async (
            name: string,
            email: string,
            password: string,
            passwordConfirmation: string,
        ) => {
            const registeredUser = await authService.register(
                name,
                email,
                password,
                passwordConfirmation,
            );
            setUser(registeredUser);
            setStatus("authenticated");
        },
        [],
    );

    const signOut = useCallback(async () => {
        try {
            await authService.logout();
            setUser(null);
            setStatus("unauthenticated");
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                setUser(null);
                setStatus("unauthenticated");
            } else {
                throw error;
            }
        }
    }, []);

    const value = useMemo(
        () => ({ user, status, refreshUser, signIn, signUp, signOut }),
        [user, status, refreshUser, signIn, signUp, signOut],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
