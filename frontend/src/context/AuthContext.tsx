import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from '../types/user';
import * as auth from '../api/auth-service';
import { errorMessage, statusCode } from '../api/client';
interface AuthValue {
    user: User | null;
    loading: boolean;
    error: string;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
}
const AuthContext = createContext<AuthValue | null>(null);
export function AuthProvider({ children }: {
    children: ReactNode;
}) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const version = useRef(0);
    useEffect(() => {
        let active = true;
        const current = version.current;
        async function restore() {
            try {
                if (localStorage.getItem('token')) {
                    const value = await auth.getCurrentUser();
                    if (active && current === version.current)
                        setUser(value);
                }
            }
            catch (e) {
                if (active && current === version.current) {
                    if (statusCode(e) === 401)
                        localStorage.removeItem('token');
                    else
                        setError(errorMessage(e));
                }
            }
            finally {
                if (active)
                    setLoading(false);
            }
        }
        void restore();
        return () => { active = false; };
    }, []);
    async function login(email: string, password: string) { const result = await auth.login(email, password); version.current++; localStorage.setItem('token', result.token); setUser(result.user); setError(''); }
    function logout() { version.current++; localStorage.removeItem('token'); setUser(null); setError(''); }
    return <AuthContext.Provider value={{ user, loading, error, login, logout }}>{children}</AuthContext.Provider>;
}
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() { const value = useContext(AuthContext); if (!value)
    throw new Error('AuthProvider gerekli'); return value; }
