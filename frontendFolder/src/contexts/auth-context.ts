import { createContext } from "react";
import type { User } from "../services/auth";

export interface AuthContextValue {
    user: User | null;
    status: "loading" | "authenticated" | "unauthenticated" | "error";
    refreshUser: () => Promise<void>;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (
        name: string,
        email: string,
        password: string,
        passwordConfirmation: string,
    ) => Promise<void>;
    signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
