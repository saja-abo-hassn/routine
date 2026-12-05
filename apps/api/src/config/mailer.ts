import nodemailer, { type Transporter } from 'nodemailer';
import type { Language } from '@routine/shared';
import { logger } from '../lib/logger.js';

export interface PasswordResetEmailPayload {
  to: string;
  fullName: string;
  resetUrl: string;
  language: Language;
  expiresInMinutes: number;
}

export interface Mailer {
  sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<void>;
}

export interface MailerConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildPasswordResetEmail(payload: PasswordResetEmailPayload) {
  const safeName = escapeHtml(payload.fullName);
  const safeUrl = escapeHtml(payload.resetUrl);
  const isArabic = payload.language === 'ar';

  const subject = isArabic
    ? 'روتين — إعادة تعيين كلمة المرور'
    : 'Routine — Reset Your Password';

  const text = isArabic
    ? `مرحباً ${payload.fullName}،\n\nلقد طلبت إعادة تعيين كلمة المرور لحسابك في روتين.\nاستخدم الرابط التالي خلال ${payload.expiresInMinutes} دقيقة:\n${payload.resetUrl}\n\nإذا لم تطلب ذلك، يمكنك تجاهل هذه الرسالة.`
    : `Hello ${payload.fullName},\n\nYou requested a password reset for your Routine account.\nUse this link within ${payload.expiresInMinutes} minutes:\n${payload.resetUrl}\n\nIf you did not request this, you can safely ignore this email.`;

  const html = isArabic
    ? `<div dir="rtl" style="font-family:'IBM Plex Sans Arabic',Arial,sans-serif;background:#F8F7FC;padding:32px;color:#1E1B4B;">
        <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border-radius:20px;padding:32px;border:1px solid #EDE9FE;">
          <h2 style="margin:0 0 12px;color:#5B21B6;">روتين</h2>
          <p style="margin:0 0 16px;">مرحباً ${safeName}،</p>
          <p style="margin:0 0 24px;color:#64748B;">لقد تلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بك. هذا الرابط صالح لمدة ${payload.expiresInMinutes} دقيقة.</p>
          <a href="${safeUrl}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:linear-gradient(135deg,#5B21B6,#DB2777);color:#FFFFFF;text-decoration:none;font-weight:600;">إعادة تعيين كلمة المرور</a>
          <p style="margin:24px 0 0;font-size:12px;color:#64748B;">إذا لم تطلب هذا الإجراء، يمكنك تجاهل هذا البريد الإلكتروني بأمان.</p>
        </div>
      </div>`
    : `<div dir="ltr" style="font-family:'Plus Jakarta Sans',Arial,sans-serif;background:#F8F7FC;padding:32px;color:#1E1B4B;">
        <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border-radius:20px;padding:32px;border:1px solid #EDE9FE;">
          <h2 style="margin:0 0 12px;color:#5B21B6;">Routine</h2>
          <p style="margin:0 0 16px;">Hello ${safeName},</p>
          <p style="margin:0 0 24px;color:#64748B;">We received a request to reset your password. This link expires in ${payload.expiresInMinutes} minutes.</p>
          <a href="${safeUrl}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:linear-gradient(135deg,#5B21B6,#DB2777);color:#FFFFFF;text-decoration:none;font-weight:600;">Reset Password</a>
          <p style="margin:24px 0 0;font-size:12px;color:#64748B;">If you did not request this, you can safely ignore this email.</p>
        </div>
      </div>`;

  return { subject, text, html };
}

export function createMailer(config: MailerConfig): Mailer {
  const transporter: Transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    ...(config.user && config.pass
      ? { auth: { user: config.user, pass: config.pass } }
      : {}),
  });

  return {
    async sendPasswordResetEmail(payload) {
      const content = buildPasswordResetEmail(payload);
      await transporter.sendMail({
        from: config.from,
        to: payload.to,
        subject: content.subject,
        text: content.text,
        html: content.html,
      });
      logger.info({ to: payload.to }, 'Dispatched password reset email');
    },
  };
}
