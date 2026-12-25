'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildResetUrl, sendPasswordResetEmail } = require('../services/email');

const withEnv = async (vars, fn) => {
    const previous = {};
    for (const [key, value] of Object.entries(vars)) {
        previous[key] = process.env[key];
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
    }
    try {
        await fn();
    } finally {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    }
};

test('buildResetUrl prefers APP_URL and falls back to the first ALLOWED_ORIGINS entry', async () => {
    await withEnv({ APP_URL: 'https://servigo.app/', ALLOWED_ORIGINS: 'https://other.example' }, async () => {
        assert.equal(buildResetUrl('tok 123'), 'https://servigo.app/reset-password?token=tok%20123');
    });
    await withEnv({ APP_URL: undefined, ALLOWED_ORIGINS: 'https://first.example, https://second.example' }, async () => {
        assert.equal(buildResetUrl('abc'), 'https://first.example/reset-password?token=abc');
    });
});

test('sendPasswordResetEmail skips delivery when email settings are missing', async () => {
    await withEnv({ RESEND_API_KEY: undefined, EMAIL_FROM: undefined, APP_URL: undefined }, async () => {
        const result = await sendPasswordResetEmail({ to: 'a@example.com', name: 'Ali', resetToken: 'token123' });
        assert.deepEqual(result, { delivered: false, reason: 'email_not_configured' });
    });
});

test('sendPasswordResetEmail posts to Resend API with escaped link and bearer key', async () => {
    const originalFetch = global.fetch;
    let captured;
    global.fetch = async (url, options) => {
        captured = { url, options };
        return { ok: true, status: 200 };
    };

    try {
        await withEnv({
            RESEND_API_KEY: 're_test_key',
            EMAIL_FROM: 'ServiGo <no-reply@servigo.app>',
            APP_URL: 'https://servigo.app'
        }, async () => {
            const result = await sendPasswordResetEmail({
                to: 'user@example.com',
                name: 'Rahim',
                resetToken: 'deadbeef'
            });
            assert.deepEqual(result, { delivered: true });
            assert.equal(captured.url, 'https://api.resend.com/emails');
            assert.equal(captured.options.headers.authorization, 'Bearer re_test_key');
            const body = JSON.parse(captured.options.body);
            assert.deepEqual(body.to, ['user@example.com']);
            assert.match(body.text, /https:\/\/servigo\.app\/reset-password\?token=deadbeef/);
            assert.match(body.html, /https:\/\/servigo\.app\/reset-password\?token=deadbeef/);
        });
    } finally {
        global.fetch = originalFetch;
    }
});
