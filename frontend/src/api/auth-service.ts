import { client } from './client';
import type { User } from '../types/user';
export async function register(name: string, email: string, password: string) { return (await client.post<User>('/auth/register', { name, email, password })).data; }
export async function login(email: string, password: string) { return (await client.post<{
    token: string;
    user: User;
}>('/auth/login', { email, password })).data; }
export async function getCurrentUser() { return (await client.get<User>('/auth/me')).data; }
