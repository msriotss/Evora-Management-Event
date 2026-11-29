import nodemailer from 'nodemailer';
import { buildWelcomeBroadcastEmailHtml } from './broadcast-preview.ts';

export { buildWelcomeBroadcastEmailHtml };

export interface EmailSendResult {
  delivered: boolean;
  deliveryMode: 'smtp-gmail' | 'preview';
  previewHtml: string;
  notice: string;
}

function stripQuotes(val?: string): string {
  return (val || '').trim().replace(/^["']|["']$/g, '');
}

function explainSmtpError(err: unknown): string {
  const anyErr = err as { code?: string; responseCode?: number; message?: string } | undefined;
  const code = anyErr?.code || '';
  const respCode = anyErr?.responseCode;
  const msg = String(anyErr?.message || '');

  if (code === 'EAUTH' || respCode === 535 || msg.includes('Username and Password not accepted')) {
    return 'Gmail menolak login SMTP (535). Pastikan SMTP_USER adalah alamat Gmail lengkap dan SMTP_PASS memakai 16 digit Google App Password (bukan sandi Gmail biasa).';
  }
  if (code === 'ETIMEDOUT' || code === 'ESOCKET' || code === 'ECONNREFUSED' || code === 'ENOTFOUND') {
    return `Koneksi ke server SMTP gagal (${code}).`;
  }
  return 'Pengiriman SMTP Gmail gagal (periksa SMTP_USER / Google App Password di Settings > Secrets).';
}

async function trySendViaTransport(params: {
  host: string;
  port: number;
  user: string;
  pass: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  const transporter = nodemailer.createTransport({
    host: params.host,
    port: params.port,
    secure: params.port === 465,
    connectionTimeout: 2000,
    greetingTimeout: 2000,
    socketTimeout: 2500,
    auth: {
      user: params.user,
      pass: params.pass,
    },
  });

  await transporter.sendMail({
    from: `"EVORA Events" <${params.user}>`,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });
}

export async function sendEvoraEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailSendResult> {
  const smtpUser = stripQuotes(process.env.SMTP_USER);
  // Google App Passwords are often copied with spaces ("xxxx xxxx xxxx xxxx")
  const smtpPass = stripQuotes(process.env.SMTP_PASS).replace(/\s+/g, '');
  const smtpHost = stripQuotes(process.env.SMTP_HOST) || 'smtp.gmail.com';
  const configuredPort = Number(stripQuotes(process.env.SMTP_PORT) || 465);

  if (!smtpUser || !smtpPass) {
    return {
      delivered: false,
      deliveryMode: 'preview',
      previewHtml: params.html,
      notice:
        'Mode Pratinjau Aktif: Tampilan email broadcast tetap dapat dilihat langsung di layar.',
    };
  }

  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      trySendViaTransport({
        host: smtpHost,
        port: configuredPort,
        user: smtpUser,
        pass: smtpPass,
        to: params.to,
        subject: params.subject,
        text: params.text,
        html: params.html,
      }),
      new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => {
          const timeoutErr = new Error('SMTP connection timed out') as Error & { code?: string };
          timeoutErr.code = 'ETIMEDOUT';
          reject(timeoutErr);
        }, 2500);
      }),
    ]);

    return {
      delivered: true,
      deliveryMode: 'smtp-gmail',
      previewHtml: params.html,
      notice: `Email resmi berhasil dikirim ke kotak masuk ${params.to}!`,
    };
  } catch (err) {
    const errSummary = explainSmtpError(err);
    console.error('SMTP delivery failed, using instant screen preview:', errSummary);
    return {
      delivered: false,
      deliveryMode: 'preview',
      previewHtml: params.html,
      notice: `${errSummary} Pratinjau email tersedia di layar.`,
    };
  } finally {
    if (timeoutHandle) clearTimeout(timeoutHandle);
  }
}

