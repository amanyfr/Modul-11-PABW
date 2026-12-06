// src/api.js
// Pembungkus fetch: menambahkan Bearer token dan memperbarui access token
// secara otomatis ketika API menjawab TOKEN_EXPIRED.
// Nilai kosong berarti API berada pada alamat yang sama dengan frontend
// (deploy satu alamat, API di /api). Karena itu dipakai ??, bukan ||.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

let accessToken = null;
let saatLogout = () => {};

// Perbaikan hasil review: hanya satu permintaan refresh yang boleh berjalan.
// Refresh token dirotasi oleh API, sehingga dua refresh bersamaan dengan token
// yang sama membuat salah satunya ditolak REFRESH_TOKEN_REUSED. Permintaan
// lain menunggu janji (promise) yang sama, bukan mengirim refresh sendiri.
let sedangRefresh = null;

export function setAccessToken(token) {
  accessToken = token;
}

export function onLogout(fn) {
  saatLogout = fn;
}

export function getRefreshToken() {
  return localStorage.getItem('refresh_token');
}

export function setRefreshToken(token) {
  if (token) localStorage.setItem('refresh_token', token);
  else localStorage.removeItem('refresh_token');
}

export function refreshAccessToken() {
  if (!sedangRefresh) {
    sedangRefresh = kirimRefresh().finally(() => { sedangRefresh = null; });
  }
  return sedangRefresh;
}

async function kirimRefresh() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error('Tidak ada refresh token');

  const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.message);

  setAccessToken(body.data.access_token);
  setRefreshToken(body.data.refresh_token);
  return body.data.access_token;
}

export async function api(path, { method = 'GET', body, ulang = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch hanya gagal di sini bila server tidak dapat dihubungi atau
    // permintaan diblokir CORS. Pesan "Failed to fetch" tidak membantu pengguna.
    throw new Error(`Tidak dapat menghubungi server API (${BASE_URL}). Periksa server dan CORS_ORIGIN.`);
  }
  const data = await res.json();

  if (res.status === 401 && data.code === 'TOKEN_EXPIRED' && ulang) {
    try {
      await refreshAccessToken();
      return api(path, { method, body, ulang: false });
    } catch {
      saatLogout();
      throw new Error('Sesi berakhir, silakan login ulang');
    }
  }

  if (!res.ok) {
    const err = new Error(data.message);
    err.code = data.code;
    err.errors = data.errors;
    err.status = res.status;
    throw err;
  }
  return data;
}
