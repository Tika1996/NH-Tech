/**
 * Utility to manage offline authentication credentials.
 * Uses one-way salted SHA-256 hashing via Web Crypto API (`crypto.subtle`)
 * so plaintext or reversible passwords are never stored in localStorage.
 */

import { BRAND } from './brand';

const STORAGE_KEY = `${BRAND.storagePrefix}_offline_credentials`;

export interface OfflineUser {
    uid: string;
    staffId?: string;
    firebaseUid?: string;
    email: string;
    displayName: string;
    role: string;
    passwordHash: string; // Format: sha256$<hexSalt>$<hexDigest>
    lastLogin: number;
    phone?: string;
    isLocal?: boolean;
    needsSync?: boolean;
}

function bytesToHex(bytes: Uint8Array): string {
    return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

function generateSaltHex(byteLength = 16): string {
    const buf = new Uint8Array(byteLength);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        crypto.getRandomValues(buf);
    } else {
        for (let i = 0; i < byteLength; i++) {
            buf[i] = Math.floor(Math.random() * 256);
        }
    }
    return bytesToHex(buf);
}

async function sha256Hex(input: string): Promise<string> {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
        const encoded = new TextEncoder().encode(input);
        const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
        return bytesToHex(new Uint8Array(hashBuffer));
    }
    throw new Error('Web Crypto API (crypto.subtle) is unavailable in this environment.');
}

async function hashPassword(password: string): Promise<string> {
    const salt = generateSaltHex(16);
    const digest = await sha256Hex(`${salt}:${password}`);
    return `sha256$${salt}$${digest}`;
}

async function verifyPasswordHash(password: string, storedHash: string): Promise<boolean> {
    if (!storedHash || !storedHash.startsWith('sha256$')) return false;
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    const [, salt, expectedDigest] = parts;
    if (!salt || !expectedDigest) return false;
    const actualDigest = await sha256Hex(`${salt}:${password}`);
    // Constant-time-style comparison
    if (actualDigest.length !== expectedDigest.length) return false;
    let diff = 0;
    for (let i = 0; i < actualDigest.length; i++) {
        diff |= actualDigest.charCodeAt(i) ^ expectedDigest.charCodeAt(i);
    }
    return diff === 0;
}

export const saveOfflineCredentials = async (
    user: { uid: string; email: string; displayName: string; role: string; staffId?: string; firebaseUid?: string },
    password: string
): Promise<void> => {
    try {
        const store = localStorage.getItem(STORAGE_KEY);
        const credentials: Record<string, OfflineUser> = store ? JSON.parse(store) : {};

        const existing = credentials[user.email];
        const passwordHash = await hashPassword(password);
        credentials[user.email] = {
            ...user,
            staffId: user.staffId || user.uid,
            passwordHash,
            lastLogin: Date.now(),
            isLocal: existing?.isLocal ?? true,
            needsSync: existing?.needsSync ?? true,
        };

        localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
        console.log('[OFFLINE_AUTH] Saved salted SHA-256 credentials for', user.email);
    } catch (e) {
        console.error('[OFFLINE_AUTH] Failed to save credentials', e);
    }
};

const getStoredStore = (): string | null => {
    try {
        return localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
};

export const verifyOfflineCredentials = async (email: string, password: string): Promise<OfflineUser | null> => {
    try {
        const store = getStoredStore();
        if (!store) return null;

        const credentials: Record<string, OfflineUser> = JSON.parse(store);
        const user =
            credentials[email] ||
            Object.values(credentials).find(
                (u) => (u.email || '').trim().toLowerCase() === (email || '').trim().toLowerCase()
            );

        if (user && (await verifyPasswordHash(password, user.passwordHash))) {
            console.log('[OFFLINE_AUTH] Offline verification successful for', email);
            return user;
        }
    } catch (e) {
        console.error('[OFFLINE_AUTH] Verification failed', e);
    }
    return null;
};

/**
 * Plaintext passwords are no longer recoverable because offline credentials use one-way salted SHA-256 hashes.
 */
export const getStoredPassword = (_email?: string): string | null => {
    void _email;
    return null;
};

export const getOfflineUsers = (): OfflineUser[] => {
    try {
        const store = getStoredStore();
        if (!store) return [];
        return Object.values(JSON.parse(store));
    } catch {
        return [];
    }
};

export const getOfflineUserByEmailOrUid = (email?: string, uid?: string): OfflineUser | null => {
    const users = getOfflineUsers();
    if (uid) {
        const byUid = users.find(u => u.uid === uid || u.staffId === uid || u.firebaseUid === uid);
        if (byUid) return byUid;
    }
    if (email) {
        const norm = email.trim().toLowerCase();
        const byEmail = users.find(u => (u.email || '').trim().toLowerCase() === norm);
        if (byEmail) return byEmail;
    }
    return null;
};

export const removeOfflineCredentials = (email: string): boolean => {
    try {
        const store = localStorage.getItem(STORAGE_KEY);
        if (!store) return false;

        const credentials: Record<string, OfflineUser> = JSON.parse(store);
        const key = (email || '').trim();
        if (!key || !credentials[key]) return false;

        delete credentials[key];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
        console.log('[OFFLINE_AUTH] Removed credentials for', key);
        return true;
    } catch (e) {
        console.error('[OFFLINE_AUTH] Failed to remove credentials', e);
        return false;
    }
};

/**
 * Create a new offline user account (for when Firebase is not configured)
 * This creates credentials that can be migrated to Firebase later
 */
export const createOfflineUser = async (
    email: string,
    password: string,
    userData: { name: string; role: string; phone?: string }
): Promise<OfflineUser> => {
    const uid = 'local_' + Date.now() + '_' + Math.random().toString(36).substring(7);
    const staffId = 'staff_' + uid;
    const passwordHash = await hashPassword(password);

    const user: OfflineUser = {
        uid,
        staffId,
        email,
        displayName: userData.name,
        role: userData.role,
        passwordHash,
        lastLogin: Date.now(),
        phone: userData.phone,
        isLocal: true,
        needsSync: true
    };

    try {
        const store = localStorage.getItem(STORAGE_KEY);
        const credentials: Record<string, OfflineUser> = store ? JSON.parse(store) : {};
        credentials[user.email] = user;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
        console.log('[OFFLINE_AUTH] Created local account for', user.email, 'with uid:', uid);
    } catch (e) {
        console.error('[OFFLINE_AUTH] Failed to create local account', e);
    }

    return user;
};

/**
 * Update an offline user's data (e.g., after syncing to Firebase)
 */
export const updateOfflineUser = (email: string, updates: Partial<OfflineUser>): boolean => {
    try {
        const store = localStorage.getItem(STORAGE_KEY);
        if (!store) return false;

        const credentials: Record<string, OfflineUser> = JSON.parse(store);
        if (!credentials[email]) return false;

        credentials[email] = { ...credentials[email], ...updates };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
        console.log('[OFFLINE_AUTH] Updated offline user:', email, updates);
        return true;
    } catch (e) {
        console.error('[OFFLINE_AUTH] Failed to update user', e);
        return false;
    }
};

/**
 * Get all local users that need to be synced to Firebase
 */
export const getLocalUsersNeedingSync = (): OfflineUser[] => {
    return getOfflineUsers().filter(u => u.isLocal && u.needsSync);
};
