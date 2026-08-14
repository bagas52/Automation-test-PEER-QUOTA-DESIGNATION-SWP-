import { Page } from '@playwright/test';
import { generateOTP } from './otp';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

type Auth = {
    page: Page;
    username: string;
    password: string;
    otpKey: string;
    url: string;
    browserName?: string;
    actor?: string;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rawMaxAge = Number(process.env.PLAYWRIGHT_AUTH_MAX_AGE_MS);
const AUTH_MAX_AGE_MS = Number.isNaN(rawMaxAge) ? 24 * 60 * 60 * 1000 : rawMaxAge;

function authFilePath(browserName: string, actor: string): string {
    return path.join(__dirname, `../test_cache/.auth/${browserName}-${actor}.json`);
}

export async function shouldSkipAuth(browserName: string, actor: string, maxAgeMs: number = AUTH_MAX_AGE_MS): Promise<boolean> {
    const file = authFilePath(browserName, actor);
    try {
        const stat = fs.statSync(file);
        return Date.now() - stat.mtimeMs < maxAgeMs;
    } catch {
        return false;
    }
}

export async function Authenticate(auth: Auth) {
    await auth.page.goto(`${auth.url}`);

    await auth.page.getByRole('textbox', { name: 'Email / Login Name' }).click();
    await auth.page.getByRole('textbox', { name: 'Email / Login Name' }).fill(auth.username);
    await auth.page.getByRole('textbox', { name: 'Password' }).click();
    await auth.page.getByRole('textbox', { name: 'Password' }).fill(auth.password);
    await auth.page.getByRole('button', { name: 'Sign In' }).click();
    await auth.page.locator('#otp').click();
    await auth.page.locator('#otp').fill(generateOTP(`${auth.otpKey}`));
    const submit2fa = auth.page.waitForRequest('**/tfa*');
    const getSync = auth.page.waitForRequest('**/sync');
    await auth.page.getByRole('button', { name: 'Submit' }).click();
    await submit2fa;
    await getSync;

    const authFile = authFilePath(`${auth.browserName}`, `${auth.actor}`);
    await auth.page.context().storageState({ path: authFile });
}
