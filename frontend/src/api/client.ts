import axios from 'axios';
export const client = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL });
client.interceptors.request.use(config => {
    if (!import.meta.env.VITE_API_BASE_URL)
        throw new Error('API adresi tanımlanmamış.');
    const token = localStorage.getItem('token');
    if (token)
        config.headers.Authorization = 'Bearer ' + token;
    return config;
});
export function errorMessage(error: unknown): string {
    if (!axios.isAxiosError(error))
        return error instanceof Error ? error.message : 'İşlem başarısız.';
    if (!error.response)
        return 'Sunucuya ulaşılamadı.';
    const messages: Record<number, string> = { 401: 'Giriş yapmalısınız.', 403: 'Bu etkinlik size ait değil', 404: 'Kayıt bulunamadı.' };
    return messages[error.response.status] ?? error.response.data?.error?.message ?? 'İşlem başarısız.';
}
export function statusCode(error: unknown) { return axios.isAxiosError(error) ? error.response?.status : undefined; }
