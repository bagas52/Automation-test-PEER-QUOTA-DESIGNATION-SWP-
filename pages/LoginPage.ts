import { type Page, type Locator } from '@playwright/test';

export class LoginPage {
    readonly page: Page;
    readonly emailInput: Locator;
    readonly passwordInput: Locator;
    readonly signInButton: Locator;
    readonly otpInput: Locator;
    readonly submitOtpButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.emailInput = page.getByRole('textbox', { name: 'Email / Login Name' });
        this.passwordInput = page.getByRole('textbox', { name: 'Password' });
        this.signInButton = page.getByRole('button', { name: 'Sign In' });
        this.otpInput = page.locator('#otp');
        this.submitOtpButton = page.getByRole('button', { name: 'Submit' });
    }

    async navigate(url: string) {
        await this.page.goto(url);
    }

    async login(username: string, password: string, otp: string) {
        await this.emailInput.click();
        await this.emailInput.fill(username);
        await this.passwordInput.click();
        await this.passwordInput.fill(password);
        await this.signInButton.click();
        await this.otpInput.click();
        await this.otpInput.fill(otp);
        await this.submitOtpButton.click();
    }
}
