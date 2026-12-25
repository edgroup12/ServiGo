import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let vite;
let AsyncState;
let ProfileImageUpload;
let chatState;
let profileImage;
let languageContext;

before(async () => {
    vite = await createServer({
        configFile: './vite.config.js',
        server: { middlewareMode: true, hmr: false, ws: false },
        appType: 'custom',
        logLevel: 'error'
    });
    AsyncState = await vite.ssrLoadModule('/src/components/AsyncState.jsx');
    ProfileImageUpload = await vite.ssrLoadModule('/src/components/ProfileImageUpload.jsx');
    chatState = await vite.ssrLoadModule('/src/hooks/chat-state.js');
    profileImage = await vite.ssrLoadModule('/src/utils/profile-image.js');
    languageContext = await vite.ssrLoadModule('/src/context/LanguageContext.jsx');
});

after(async () => {
    await vite?.close();
});

describe('AsyncState components', () => {
    it('renders an accessible loading state with a custom message', () => {
        const html = renderToStaticMarkup(
            React.createElement(AsyncState.LoadingState, {
                message: 'Loading professionals',
                compact: true
            })
        );

        assert.match(html, /role="status"/);
        assert.match(html, /aria-live="polite"/);
        assert.match(html, /Loading professionals/);
    });

    it('renders an alert and retry control for recoverable errors', () => {
        const html = renderToStaticMarkup(
            React.createElement(AsyncState.ErrorState, {
                title: 'Unable to load',
                message: 'Check the connection.',
                onRetry: () => { }
            })
        );

        assert.match(html, /role="alert"/);
        assert.match(html, /Unable to load/);
        assert.match(html, /Check the connection\./);
        assert.match(html, /Try again/);
    });

    it('omits the retry control when an error is not retryable', () => {
        const html = renderToStaticMarkup(
            React.createElement(AsyncState.ErrorState, { message: 'Permanent failure' })
        );

        assert.doesNotMatch(html, /Try again/);
    });

    it('renders an empty-state action only when both label and handler exist', () => {
        const actionableHtml = renderToStaticMarkup(
            React.createElement(AsyncState.EmptyState, {
                title: 'No bookings',
                actionLabel: 'Explore services',
                onAction: () => { }
            })
        );
        const passiveHtml = renderToStaticMarkup(
            React.createElement(AsyncState.EmptyState, {
                title: 'No bookings',
                actionLabel: 'Explore services'
            })
        );

        assert.match(actionableHtml, /Explore services/);
        assert.doesNotMatch(passiveHtml, /Explore services/);
    });
});

describe('profile image upload UI', () => {
    const makeFile = (name, type, size) => ({ name, type, size });

    it('accepts JPG, JPEG, PNG, and WebP files up to 5 MB', () => {
        for (const [name, type] of [
            ['profile.jpg', 'image/jpeg'],
            ['profile.jpeg', 'image/jpeg'],
            ['profile.png', 'image/png'],
            ['profile.webp', 'image/webp']
        ]) {
            assert.equal(profileImage.validateProfileImage(makeFile(name, type, 1024)), '');
        }
        assert.equal(
            profileImage.validateProfileImage(makeFile('profile.png', 'image/png', profileImage.PROFILE_IMAGE_MAX_BYTES)),
            ''
        );
    });

    it('rejects spoofed formats and files larger than 5 MB', () => {
        assert.match(
            profileImage.validateProfileImage(makeFile('profile.jpg', 'application/octet-stream', 1024)),
            /JPG.*PNG.*WebP/i
        );
        assert.match(
            profileImage.validateProfileImage(makeFile('profile.exe', 'image/jpeg', 1024)),
            /JPG.*PNG.*WebP/i
        );
        assert.match(
            profileImage.validateProfileImage(makeFile('profile.webp', 'image/webp', profileImage.PROFILE_IMAGE_MAX_BYTES + 1)),
            /5 MB/i
        );
    });

    it('calculates bounded progress and exposes backend upload errors', () => {
        assert.equal(profileImage.calculateUploadProgress(25, 100), 25);
        assert.equal(profileImage.calculateUploadProgress(150, 100), 100);
        assert.equal(profileImage.calculateUploadProgress(10, 0), 0);
        assert.equal(
            profileImage.getUploadErrorMessage({ response: { data: { message: 'Backend rejected image' } } }),
            'Backend rejected image'
        );
        assert.match(profileImage.getUploadErrorMessage({}), /try again/i);
    });

    it('renders an accessible file picker, preview, constraints, and idle state', () => {
        const html = renderToStaticMarkup(
            React.createElement(ProfileImageUpload.default, {
                currentUser: { name: 'Test Customer', photoUrl: 'https://res.cloudinary.com/demo/profile.jpg' },
                onUploaded: () => { }
            })
        );

        assert.match(html, /type="file"/);
        assert.match(html, /\.jpg,\.jpeg,\.png,\.webp/);
        assert.match(html, /Profile preview/);
        assert.match(html, /Maximum 5 MB/);
        assert.match(html, /Choose image/);
        assert.match(html, /res\.cloudinary\.com/);
    });
});

describe('chat state transitions', () => {
    const message = (id, timestamp, extras = {}) => ({
        _id: id,
        bookingId: 'booking-1',
        senderId: 'customer-1',
        content: id,
        timestamp,
        ...extras
    });

    it('merges HTTP and realtime records once in chronological order', () => {
        const later = message('message-2', '2026-08-07T10:02:00.000Z');
        const earlier = message('message-1', '2026-08-07T10:01:00.000Z');
        const result = chatState.mergeChatMessages([later], [earlier, later]);

        assert.deepEqual(result.map((entry) => entry._id), ['message-1', 'message-2']);
    });

    it('replaces an optimistic record with its canonical persisted record', () => {
        const optimistic = message('message-1', '2026-08-07T10:01:00.000Z', {
            _clientId: 'client-1',
            status: 'sent',
            content: 'optimistic'
        });
        const canonical = message('message-1', '2026-08-07T10:01:01.000Z', {
            content: 'canonical'
        });

        assert.deepEqual(
            chatState.mergeChatMessages([optimistic], [canonical]),
            [canonical]
        );
    });

    it('marks only the recipient-acknowledged message as delivered', () => {
        const first = message('message-1', '2026-08-07T10:01:00.000Z', { status: 'sent' });
        const second = message('message-2', '2026-08-07T10:02:00.000Z', { status: 'sent' });
        const result = chatState.markChatMessageDelivered([first, second], 'message-1');

        assert.equal(result[0].status, 'delivered');
        assert.equal(result[1].status, 'sent');
    });
});

describe('language context category localization', () => {
    it('returns Bengali category name when language is bn and English otherwise', () => {
        const category = { name: 'Plumber', nameBn: 'প্লাম্বার' };
        assert.equal(languageContext.getCategoryLabel(category, 'en'), 'Plumber');
        assert.equal(languageContext.getCategoryLabel(category, 'bn'), 'প্লাম্বার');
        assert.equal(languageContext.getCategoryLabel({ name: 'Electrician' }, 'bn'), 'Electrician');
        assert.equal(languageContext.getCategoryLabel(null, 'bn'), '');
    });
});
