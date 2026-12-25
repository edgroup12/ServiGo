'use strict';

const buildResetUrl = (resetToken) => {
    const appUrl = String(process.env.APP_URL || '').trim().replace(/\/$/, '');
    if (!appUrl) {
        const firstOrigin = String(process.env.ALLOWED_ORIGINS || '')
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean)[0];
        if (!firstOrigin) return '';
        return `${firstOrigin}/reset-password?token=${encodeURIComponent(resetToken)}`;
    }
    return `${appUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
};

const sendPasswordResetEmail = async ({ to, name, resetToken }) => {
    const apiKey = String(process.env.RESEND_API_KEY || '').trim();
    const from = String(process.env.EMAIL_FROM || '').trim();
    const resetUrl = buildResetUrl(resetToken);

    if (!apiKey || !from || !resetUrl) {
        return { delivered: false, reason: 'email_not_configured' };
    }

    const safeName = String(name || 'there').replace(/[<>&"]/g, '');
    const safeUrl = resetUrl.replace(/"/g, '&quot;');

    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            authorization: `Bearer ${apiKey}`,
            'content-type': 'application/json'
        },
        body: JSON.stringify({
            from,
            to: [to],
            subject: 'Reset your ServiGo password',
            text: `Hi ${safeName},\n\nUse this link to reset your ServiGo password (valid for 15 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
            html: `<p>Hi ${safeName},</p><p>Use the link below to reset your ServiGo password (valid for 15 minutes):</p><p><a href="${safeUrl}">Reset your password</a></p><p>If you did not request this, you can safely ignore this email.</p>`
        }),
        signal: AbortSignal.timeout(5_000)
    });

    if (!response.ok) {
        throw new Error(`Password reset email failed with status ${response.status}`);
    }

    return { delivered: true };
};

module.exports = { buildResetUrl, sendPasswordResetEmail };
