import {
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { auth } from './firebase';
import { buildWelcomeBroadcastEmailHtml } from './broadcast-preview';
import { AvatarConfig, UserAccount } from '../types/evora';
import { UserRole } from '../components/EvoraMascots';

export interface BroadcastEmailInfo {
  subject: string;
  delivered: boolean;
  deliveryMode: string;
  notice: string;
  previewHtml: string;
}

export const PENDING_GOOGLE_ROLE_KEY = 'evora_pending_google_role';

export function buildLocalWelcomeBroadcast(params: {
  name: string;
  email: string;
  role: UserRole;
}): BroadcastEmailInfo {
  const subject = `🎉 Selamat Datang di EVORA, ${params.name}! Jadwal Event & Promo Spesial`;
  const previewHtml = buildWelcomeBroadcastEmailHtml({
    name: params.name,
    email: params.email,
    role: params.role,
    appUrl: typeof window !== 'undefined' ? window.location.origin : undefined,
  });
  return {
    subject,
    delivered: false,
    deliveryMode: 'preview',
    notice: 'Mode Pratinjau Aktif: Tampilan email broadcast tetap dapat dilihat langsung di layar.',
    previewHtml,
  };
}

export async function parseJsonResponse<T>(res: Response): Promise<{
  ok: boolean;
  status: number;
  data: T | null;
  rawText: string;
}> {
  const rawText = await res.text();
  if (!rawText) {
    return { ok: res.ok, status: res.status, data: null, rawText: '' };
  }
  try {
    return { ok: res.ok, status: res.status, data: JSON.parse(rawText) as T, rawText };
  } catch {
    return { ok: res.ok, status: res.status, data: null, rawText };
  }
}

function isStaticOrUnavailableApi(parsed: {
  status: number;
  data: unknown;
  rawText: string;
}): boolean {
  if (parsed.status === 404) return true;
  if (parsed.data === null) {
    const trimmed = parsed.rawText.trim();
    if (!trimmed || trimmed.startsWith('<')) return true;
  }
  return false;
}

function buildFirebaseGoogleSession(params: {
  firebaseUser: User;
  idToken: string;
  role: UserRole;
}) {
  const email = params.firebaseUser.email || '';
  const displayName =
    params.firebaseUser.displayName?.trim() || (email ? email.split('@')[0] : 'Pengguna EVORA');
  return {
    user: {
      id: params.firebaseUser.uid,
      name: displayName,
      email,
      role: params.role,
      verified: true,
    },
    token: params.idToken,
    avatarConfig: null,
    broadcastEmail: buildLocalWelcomeBroadcast({
      name: displayName,
      email,
      role: params.role,
    }),
  };
}

export async function syncGoogleTokenWithServer(params: {
  idToken: string;
  role: UserRole;
  firebaseUser?: User | null;
  timeoutMs?: number;
}): Promise<{
  user: UserAccount;
  token: string;
  avatarConfig: AvatarConfig | null;
  broadcastEmail: BroadcastEmailInfo | null;
}> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), params.timeoutMs ?? 12000);
  try {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      signal: controller.signal,
      body: JSON.stringify({ role: params.role }),
    });

    const parsed = await parseJsonResponse<{
      ok?: boolean;
      token?: string;
      user?: UserAccount;
      avatarConfig?: AvatarConfig | null;
      broadcastEmail?: BroadcastEmailInfo | null;
      error?: string;
    }>(res);

    if (
      params.firebaseUser?.email &&
      (isStaticOrUnavailableApi(parsed) || parsed.status >= 500)
    ) {
      return buildFirebaseGoogleSession({
        firebaseUser: params.firebaseUser,
        idToken: params.idToken,
        role: params.role,
      });
    }

    if (!parsed.ok || !parsed.data?.user) {
      if (params.firebaseUser?.email && parsed.status === 404) {
        return buildFirebaseGoogleSession({
          firebaseUser: params.firebaseUser,
          idToken: params.idToken,
          role: params.role,
        });
      }
      const fallbackError =
        parsed.data?.error ||
        'Gagal menyinkronkan akun Google dengan server EVORA. Coba lagi sebentar.';
      throw new Error(fallbackError);
    }

    return {
      user: parsed.data.user,
      token: parsed.data.token || params.idToken,
      avatarConfig: parsed.data.avatarConfig ?? null,
      broadcastEmail: parsed.data.broadcastEmail ?? null,
    };
  } catch (err: unknown) {
    if (params.firebaseUser?.email) {
      return buildFirebaseGoogleSession({
        firebaseUser: params.firebaseUser,
        idToken: params.idToken,
        role: params.role,
      });
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export class AuthApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

async function registerViaFirebaseFallback(params: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}) {
  try {
    const cleanName = params.name.trim();
    const cleanEmail = params.email.trim().toLowerCase();
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
    const idToken = await cred.user.getIdToken();
    return {
      user: {
        id: cred.user.uid,
        name: cleanName,
        email: cleanEmail,
        role: params.role,
        verified: true,
      },
      token: idToken,
      avatarConfig: null,
      broadcastEmail: buildLocalWelcomeBroadcast({
        name: cleanName,
        email: cleanEmail,
        role: params.role,
      }),
    };
  } catch (fbErr: unknown) {
    const code = (fbErr as { code?: string })?.code || '';
    if (code === 'auth/email-already-in-use') {
      throw new AuthApiError(
        'Email ini sudah terdaftar. Silakan langsung Masuk (Login).',
        409
      );
    }
    if (code === 'auth/weak-password') {
      throw new AuthApiError('Kata sandi minimal 6 karakter demi keamanan akun.', 400);
    }
    if (code === 'auth/invalid-email') {
      throw new AuthApiError('Masukkan alamat email yang valid.', 400);
    }
    throw new AuthApiError('Gagal mendaftarkan akun. Periksa koneksi lalu coba lagi.', 500);
  }
}

async function loginViaFirebaseFallback(params: {
  email: string;
  password: string;
  role: UserRole;
}) {
  try {
    const cleanEmail = params.email.trim().toLowerCase();
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, params.password);
    const idToken = await cred.user.getIdToken();
    return {
      user: {
        id: cred.user.uid,
        name: cred.user.displayName?.trim() || cleanEmail.split('@')[0],
        email: cleanEmail,
        role: params.role,
        verified: true,
      },
      token: idToken,
      avatarConfig: null,
    };
  } catch (fbErr: unknown) {
    const code = (fbErr as { code?: string })?.code || '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      throw new AuthApiError(
        'Email atau kata sandi salah, atau akun memakai Google Sign-In.',
        401
      );
    }
    throw new AuthApiError('Gagal masuk ke akun. Coba lagi sebentar.', 500);
  }
}

export async function registerWithEvoraAuth(params: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<{
  user: UserAccount;
  token: string;
  avatarConfig: AvatarConfig | null;
  broadcastEmail: BroadcastEmailInfo | null;
}> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 20000);
  try {
    let parsed: {
      ok: boolean;
      status: number;
      data: {
        ok?: boolean;
        token?: string;
        user?: UserAccount;
        avatarConfig?: AvatarConfig | null;
        broadcastEmail?: BroadcastEmailInfo | null;
        error?: string;
      } | null;
      rawText: string;
    };

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          name: params.name.trim(),
          email: params.email.trim(),
          password: params.password,
          role: params.role,
        }),
      });
      parsed = await parseJsonResponse(res);
    } catch {
      return await registerViaFirebaseFallback(params);
    }

    if (isStaticOrUnavailableApi(parsed)) {
      return await registerViaFirebaseFallback(params);
    }

    if (!parsed.ok || !parsed.data?.ok || !parsed.data?.user || !parsed.data?.token) {
      throw new AuthApiError(
        parsed.data?.error ||
          (parsed.status >= 500
            ? `Server pendaftaran belum siap (HTTP ${parsed.status}).`
            : 'Gagal mendaftarkan akun.'),
        parsed.status
      );
    }

    return {
      user: parsed.data.user,
      token: parsed.data.token,
      avatarConfig: parsed.data.avatarConfig ?? null,
      broadcastEmail: parsed.data.broadcastEmail ?? null,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function loginWithEvoraAuth(params: {
  email: string;
  password: string;
  role: UserRole;
}): Promise<{
  user: UserAccount;
  token: string;
  avatarConfig: AvatarConfig | null;
}> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);
  try {
    let parsed: {
      ok: boolean;
      status: number;
      data: {
        user?: UserAccount;
        token?: string;
        avatarConfig?: AvatarConfig | null;
        error?: string;
      } | null;
      rawText: string;
    };

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          email: params.email.trim(),
          password: params.password,
          role: params.role,
        }),
      });
      parsed = await parseJsonResponse(res);
    } catch {
      return await loginViaFirebaseFallback(params);
    }

    if (isStaticOrUnavailableApi(parsed)) {
      return await loginViaFirebaseFallback(params);
    }

    if (!parsed.ok || !parsed.data?.user || !parsed.data?.token) {
      throw new AuthApiError(
        parsed.data?.error ||
          (parsed.status >= 500
            ? `Server login belum siap (HTTP ${parsed.status}).`
            : 'Email atau kata sandi salah.'),
        parsed.status
      );
    }

    return {
      user: parsed.data.user,
      token: parsed.data.token,
      avatarConfig: parsed.data.avatarConfig ?? null,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
