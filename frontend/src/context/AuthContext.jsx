import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Check session on mount
    useEffect(() => {
        api.getMe().then(({ data }) => {
            if (data.ok && data.authenticated) {
                setUser(data.user);
            }
            setLoading(false);
        }).catch(() => setLoading(false));
    }, []);

    const login = useCallback(async (email, password) => {
        const { status, data } = await api.login(email, password);
        if (data.ok) {
            setUser(data.user);
            return { ok: true };
        }
        return { ok: false, error: data.error, status };
    }, []);

    const logoutUser = useCallback(async () => {
        await api.logout();
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, logout: logoutUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
