import crypto from 'crypto';
import express from 'express';
import { hasSqlDatabase } from '../db/index.ts';
import {
  findUserByEmail,
  findUserByUid,
  getOrCreateGoogleUser,
  logEmailBroadcast,
  saveUserAvatar,
  upsertVerifiedEmailUser,
} from '../db/users.ts';
import {
  AuthenticatedRequest,
  hashPassword,
  requireAuth,
  signSessionToken,
  verifyPassword,
} from '../lib/auth-server.ts';
import {
  buildWelcomeBroadcastEmailHtml,
  sendEvoraEmail,
} from '../lib/email-service.ts';
import { loadFirebaseConfig } from '../lib/firebase-admin.ts';

const VALID_ROLES = new Set(['peserta', 'organizer']);

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function sanitizeRole(role: unknown): 'peserta' | 'organizer' {
  if (typeof role === 'string' && VALID_ROLES.has(role)) {
    return role as 'peserta' | 'organizer';
  }
  return 'peserta';
}

function getAppBaseUrl(req: express.Request): string {
  if (process.env.APP_URL?.trim()) return process.env.APP_URL.trim();
  const host = req.get('x-forwarded-host') || req.get('host');
  const proto = req.get('x-forwarded-proto') || 'https';
  return host ? `${proto}://${host}` : 'https://evora-management-event.vercel.app';
}

async function firebaseIdentityRequest<T>(endpoint: string, body: Record<string, unknown>): Promise<{
  ok: boolean;
  status: number;
  data: T & { error?: { message?: string } };
}> {
  const { apiKey } = loadFirebaseConfig();
  if (!apiKey) {
    throw new Error('Konfigurasi Firebase Web API key belum tersedia.');
  }
  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/${endpoint}?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );
  const data = (await resp.json()) as T & { error?: { message?: string } };
  return { ok: resp.ok, status: resp.status, data };
}

export const apiRouter = express.Router();

apiRouter.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    storage: hasSqlDatabase() ? 'postgres' : 'firebase-auth',
  });
});

// ================= AUTH: MANUAL REGISTER =================
apiRouter.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: string;
  };

  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');
  const cleanRole = sanitizeRole(role);

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
    return;
  }
  if (!isValidEmail(cleanEmail)) {
    res.status(400).json({ error: 'Masukkan alamat email yang valid.' });
    return;
  }
  if (cleanPassword.length < 6) {
    res.status(400).json({ error: 'Kata sandi minimal 6 karakter demi keamanan akun.' });
    return;
  }

  try {
    const appUrl = getAppBaseUrl(req);

    if (!hasSqlDatabase()) {
      const signUpRes = await firebaseIdentityRequest<{
        localId: string;
        idToken: string;
        email: string;
      }>('accounts:signUp', {
        email: cleanEmail,
        password: cleanPassword,
        returnSecureToken: true,
      });

      if (!signUpRes.ok || !signUpRes.data.localId) {
        const errCode = signUpRes.data?.error?.message || '';
        if (errCode === 'EMAIL_EXISTS') {
          res.status(409).json({
            error: 'Email ini sudah terdaftar. Silakan langsung Masuk (Login).',
          });
          return;
        }
        if (errCode.includes('WEAK_PASSWORD')) {
          res.status(400).json({
            error: 'Kata sandi minimal 6 karakter demi keamanan akun.',
          });
          return;
        }
        res.status(400).json({
          error: 'Gagal mendaftarkan akun. Periksa kembali data kamu.',
        });
        return;
      }

      let activeToken = signUpRes.data.idToken;
      try {
        const updateRes = await firebaseIdentityRequest<{ idToken?: string }>('accounts:update', {
          idToken: signUpRes.data.idToken,
          displayName: cleanName,
          returnSecureToken: true,
        });
        if (updateRes.ok && updateRes.data.idToken) {
          activeToken = updateRes.data.idToken;
        }
      } catch {
        // non-fatal displayName update
      }

      const token = process.env.SESSION_SECRET?.trim()
        ? signSessionToken({
            uid: signUpRes.data.localId,
            email: cleanEmail,
            role: cleanRole,
          })
        : activeToken;

      const broadcastSubject = `🎉 Selamat Datang di EVORA, ${cleanName}! Jadwal Event & Promo Spesial`;
      const broadcastHtml = buildWelcomeBroadcastEmailHtml({
        name: cleanName,
        email: cleanEmail,
        role: cleanRole,
        appUrl,
      });

      const broadcastResult = await sendEvoraEmail({
        to: cleanEmail,
        subject: broadcastSubject,
        html: broadcastHtml,
        text: `Selamat bergabung di EVORA, ${cleanName}! Gunakan kode promo EVORA20 dan jelajahi rute event di Google Maps EVORA.`,
      });

      res.json({
        ok: true,
        token,
        user: {
          id: signUpRes.data.localId,
          name: cleanName,
          email: cleanEmail,
          role: cleanRole,
          verified: true,
        },
        avatarConfig: null,
        broadcastEmail: {
          subject: broadcastSubject,
          delivered: broadcastResult.delivered,
          deliveryMode: broadcastResult.deliveryMode,
          notice: broadcastResult.notice,
          previewHtml: broadcastResult.previewHtml,
        },
      });
      return;
    }

    const existing = await findUserByEmail(cleanEmail);
    if (existing && existing.passwordHash) {
      res.status(409).json({
        error: 'Email ini sudah terdaftar. Silakan langsung Masuk (Login).',
      });
      return;
    }

    const uid = existing?.uid || `evr_${crypto.randomUUID()}`;
    const passwordHash = hashPassword(cleanPassword);
    const userRecord = await upsertVerifiedEmailUser({
      uid,
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      role: cleanRole,
    });

    const token = signSessionToken({
      uid: userRecord.uid,
      email: userRecord.email,
      role: sanitizeRole(userRecord.role),
    });

    const broadcastSubject = `🎉 Selamat Datang di EVORA, ${userRecord.name}! Jadwal Event & Promo Spesial`;
    const broadcastHtml = buildWelcomeBroadcastEmailHtml({
      name: userRecord.name,
      email: userRecord.email,
      role: userRecord.role,
      appUrl,
    });

    const broadcastResult = await sendEvoraEmail({
      to: userRecord.email,
      subject: broadcastSubject,
      html: broadcastHtml,
      text: `Selamat bergabung di EVORA, ${userRecord.name}! Gunakan kode promo EVORA20 dan jelajahi rute event di Google Maps EVORA.`,
    });

    try {
      await logEmailBroadcast({
        userId: userRecord.id,
        recipientEmail: userRecord.email,
        subject: broadcastSubject,
        deliveryMode: broadcastResult.deliveryMode,
      });
    } catch (logErr) {
      console.warn('Non-fatal email broadcast log error:', logErr);
    }

    res.json({
      ok: true,
      token,
      user: {
        id: userRecord.uid,
        name: userRecord.name,
        email: userRecord.email,
        role: sanitizeRole(userRecord.role),
        verified: true,
      },
      avatarConfig: userRecord.avatarConfig ? JSON.parse(userRecord.avatarConfig) : null,
      broadcastEmail: {
        subject: broadcastSubject,
        delivered: broadcastResult.delivered,
        deliveryMode: broadcastResult.deliveryMode,
        notice: broadcastResult.notice,
        previewHtml: broadcastResult.previewHtml,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memproses pendaftaran.';
    res.status(500).json({ error: msg });
  }
});

// ================= AUTH: REAL LOGIN =================
apiRouter.post('/api/auth/login', async (req, res) => {
  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
  const cleanPassword = String(req.body?.password || '');
  const requestedRole = req.body?.role ? sanitizeRole(req.body.role) : null;

  if (!isValidEmail(cleanEmail) || !cleanPassword) {
    res.status(400).json({ error: 'Masukkan email dan kata sandi dengan lengkap.' });
    return;
  }

  try {
    if (!hasSqlDatabase()) {
      const loginRes = await firebaseIdentityRequest<{
        localId: string;
        idToken: string;
        email: string;
        displayName?: string;
      }>('accounts:signInWithPassword', {
        email: cleanEmail,
        password: cleanPassword,
        returnSecureToken: true,
      });

      if (!loginRes.ok || !loginRes.data.localId) {
        res.status(401).json({
          error: 'Email atau kata sandi tidak sesuai, atau akun memakai Google Sign-In.',
        });
        return;
      }

      const activeRole = requestedRole || 'peserta';
      const token = process.env.SESSION_SECRET?.trim()
        ? signSessionToken({
            uid: loginRes.data.localId,
            email: cleanEmail,
            role: activeRole,
          })
        : loginRes.data.idToken;

      res.json({
        ok: true,
        token,
        user: {
          id: loginRes.data.localId,
          name: loginRes.data.displayName || cleanEmail.split('@')[0],
          email: cleanEmail,
          role: activeRole,
          verified: true,
        },
        avatarConfig: null,
      });
      return;
    }

    const userRecord = await findUserByEmail(cleanEmail);
    if (!userRecord || !userRecord.passwordHash) {
      res.status(401).json({
        error: 'Email belum terdaftar atau memakai Google Sign-In. Silakan Daftar Akun dulu.',
      });
      return;
    }

    if (!verifyPassword(cleanPassword, userRecord.passwordHash)) {
      res.status(401).json({ error: 'Kata sandi tidak sesuai. Silakan periksa kembali.' });
      return;
    }

    const activeRole = requestedRole || sanitizeRole(userRecord.role);
    const token = signSessionToken({
      uid: userRecord.uid,
      email: userRecord.email,
      role: activeRole,
    });

    res.json({
      ok: true,
      token,
      user: {
        id: userRecord.uid,
        name: userRecord.name,
        email: userRecord.email,
        role: activeRole,
        verified: true,
      },
      avatarConfig: userRecord.avatarConfig ? JSON.parse(userRecord.avatarConfig) : null,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal masuk ke akun.';
    res.status(500).json({ error: msg });
  }
});

// ================= AUTH: GOOGLE SIGN-IN SYNC =================
apiRouter.post('/api/auth/google', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const cleanRole = sanitizeRole(req.body?.role);
    const appUrl = getAppBaseUrl(req);
    const rawBearerToken = req.headers.authorization?.slice('Bearer '.length).trim() || '';

    if (!hasSqlDatabase()) {
      const displayName = req.authUser.name || req.authUser.email.split('@')[0];
      const broadcastSubject = `🎉 Selamat Datang di EVORA, ${displayName}! Jadwal Event & Promo Spesial`;
      const broadcastHtml = buildWelcomeBroadcastEmailHtml({
        name: displayName,
        email: req.authUser.email,
        role: cleanRole,
        appUrl,
      });
      const mailRes = await sendEvoraEmail({
        to: req.authUser.email,
        subject: broadcastSubject,
        html: broadcastHtml,
        text: `Selamat bergabung di EVORA, ${displayName}!`,
      });
      const token = process.env.SESSION_SECRET?.trim()
        ? signSessionToken({
            uid: req.authUser.uid,
            email: req.authUser.email,
            role: cleanRole,
          })
        : rawBearerToken;

      res.json({
        ok: true,
        token,
        user: {
          id: req.authUser.uid,
          name: displayName,
          email: req.authUser.email,
          role: cleanRole,
          verified: true,
        },
        avatarConfig: null,
        broadcastEmail: {
          subject: broadcastSubject,
          delivered: mailRes.delivered,
          deliveryMode: mailRes.deliveryMode,
          notice: mailRes.notice,
          previewHtml: mailRes.previewHtml,
        },
      });
      return;
    }

    const existing = await findUserByEmail(req.authUser.email);
    const userRecord = await getOrCreateGoogleUser(
      req.authUser.uid,
      req.authUser.email,
      req.authUser.name || req.authUser.email.split('@')[0],
      cleanRole
    );

    let broadcastEmail = null;
    if (!existing) {
      const broadcastSubject = `🎉 Selamat Datang di EVORA, ${userRecord.name}! Jadwal Event & Promo Spesial`;
      const broadcastHtml = buildWelcomeBroadcastEmailHtml({
        name: userRecord.name,
        email: userRecord.email,
        role: userRecord.role,
        appUrl,
      });
      const mailRes = await sendEvoraEmail({
        to: userRecord.email,
        subject: broadcastSubject,
        html: broadcastHtml,
        text: `Selamat bergabung di EVORA, ${userRecord.name}!`,
      });
      try {
        await logEmailBroadcast({
          userId: userRecord.id,
          recipientEmail: userRecord.email,
          subject: broadcastSubject,
          deliveryMode: mailRes.deliveryMode,
        });
      } catch (logErr) {
        console.warn('Non-fatal Google email broadcast log error:', logErr);
      }
      broadcastEmail = {
        subject: broadcastSubject,
        delivered: mailRes.delivered,
        deliveryMode: mailRes.deliveryMode,
        notice: mailRes.notice,
        previewHtml: mailRes.previewHtml,
      };
    }

    const token = signSessionToken({
      uid: userRecord.uid,
      email: userRecord.email,
      role: sanitizeRole(userRecord.role),
    });

    res.json({
      ok: true,
      token,
      user: {
        id: userRecord.uid,
        name: userRecord.name,
        email: userRecord.email,
        role: sanitizeRole(userRecord.role),
        verified: userRecord.verified,
      },
      avatarConfig: userRecord.avatarConfig ? JSON.parse(userRecord.avatarConfig) : null,
      broadcastEmail,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal sinkronisasi akun Google.';
    res.status(500).json({ error: msg });
  }
});

// ================= PROFILE: SAVE & LOAD AVATAR =================
apiRouter.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (!hasSqlDatabase()) {
      res.json({
        user: {
          id: req.authUser.uid,
          name: req.authUser.name || req.authUser.email.split('@')[0],
          email: req.authUser.email,
          role: sanitizeRole(req.authUser.role),
          verified: true,
        },
        avatarConfig: null,
      });
      return;
    }

    const userRecord =
      (await findUserByUid(req.authUser.uid)) || (await findUserByEmail(req.authUser.email));
    if (!userRecord) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    res.json({
      user: {
        id: userRecord.uid,
        name: userRecord.name,
        email: userRecord.email,
        role: sanitizeRole(userRecord.role),
        verified: userRecord.verified,
      },
      avatarConfig: userRecord.avatarConfig ? JSON.parse(userRecord.avatarConfig) : null,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat profil.';
    res.status(500).json({ error: msg });
  }
});

apiRouter.put('/api/profile/avatar', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const avatarConfig = req.body?.avatarConfig;
    if (!avatarConfig || typeof avatarConfig !== 'object') {
      res.status(400).json({ error: 'Konfigurasi avatar tidak valid.' });
      return;
    }

    if (!hasSqlDatabase()) {
      res.json({ ok: true, avatarConfig });
      return;
    }

    const updated = await saveUserAvatar(req.authUser.uid, JSON.stringify(avatarConfig));
    if (!updated) {
      res.status(404).json({ error: 'Akun pengguna tidak ditemukan.' });
      return;
    }
    res.json({ ok: true, avatarConfig });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal menyimpan avatar.';
    res.status(500).json({ error: msg });
  }
});

// ================= SEND / PREVIEW FUN BROADCAST EMAIL =================
apiRouter.post('/api/auth/send-broadcast', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.authUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const userRecord = hasSqlDatabase()
      ? (await findUserByUid(req.authUser.uid)) || (await findUserByEmail(req.authUser.email))
      : null;

    const name = userRecord?.name || req.authUser.name || req.authUser.email.split('@')[0];
    const role = userRecord?.role || req.authUser.role || 'peserta';
    const subject = `✨ EVORA Event Broadcast: Agenda Seru & Promo Buat ${name}!`;
    const html = buildWelcomeBroadcastEmailHtml({
      name,
      email: req.authUser.email,
      role,
      appUrl: getAppBaseUrl(req),
    });
    const result = await sendEvoraEmail({
      to: req.authUser.email,
      subject,
      html,
      text: `Halo ${name}, ini dia broadcast jadwal event seru & promo EVORA20 di EVORA!`,
    });
    if (hasSqlDatabase()) {
      try {
        await logEmailBroadcast({
          userId: userRecord?.id,
          recipientEmail: req.authUser.email,
          subject,
          deliveryMode: result.deliveryMode,
        });
      } catch (logErr) {
        console.warn('Non-fatal broadcast log error:', logErr);
      }
    }

    res.json({
      ok: true,
      subject,
      delivered: result.delivered,
      deliveryMode: result.deliveryMode,
      notice: result.notice,
      previewHtml: result.previewHtml,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Gagal mengirim broadcast.';
    res.status(500).json({ error: msg });
  }
});
