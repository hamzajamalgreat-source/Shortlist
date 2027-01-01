import { createClient, type SupabaseClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
let client: SupabaseClient | null = null;
let configError = '';
if (url || key) {
    if (!url || !key)
        configError = 'Set both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the development server.';
    else {
        try {
            client = createClient(url, key);
        }
        catch {
            configError = 'The Supabase configuration is invalid. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the server.';
        }
    }
}
export const supabase = client;
export const configurationError = configError;
export const isDemo = !url && !key;
export async function api<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
    if (!navigator.onLine)
        throw new Error('You are offline. Reconnect, then retry this action.');
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    if (init.body && !(init.body instanceof FormData))
        headers.set('Content-Type', 'application/json');
    
    // Construct API URL - works both locally and on Vercel
    let apiUrl = `/api${path}`;
    if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && !window.location.hostname.startsWith('127.')) {
        // On production (Vercel), use relative paths which will route to functions
        apiUrl = `/api${path}`;
    }
    
    const response = await fetch(apiUrl, { ...init, headers, signal: init.signal ?? AbortSignal.timeout(120000) });
    const body = await response.json().catch(() => ({ error: 'The server returned an unreadable response.' }));
    if (!response.ok)
        throw new Error(typeof body.error === 'string' ? body.error : body.error?.message ?? body.message ?? `Request failed (${response.status}).`);
    return body as T;
}
export function csvCell(value: unknown): string {
    const text = String(value ?? '');
    const safe = /^[\s]*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
}
export function downloadCsv(rows: unknown[][], filename: string) {
    const blob = new Blob(['\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
