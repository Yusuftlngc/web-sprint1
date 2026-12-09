import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
export default function ProtectedRoute({ children }: {
    children: ReactNode;
}) { const { user, loading, error } = useAuth(); if (loading)
    return <p role="status">Yükleniyor...</p>; if (error)
    return <p role="alert">{error}</p>; return user ? children : <Navigate to="/login" replace/>; }
