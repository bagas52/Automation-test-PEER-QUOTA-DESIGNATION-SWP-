import { type Page, type Locator, expect } from '@playwright/test';

const SWP_TEMPLATE_ID = '3698ee4b-0447-4e89-b475-c92284e1ff05';
const SWP_CAPTION = 'Automated SWP - Case 3';

export class SwpDetailPage {
    readonly page: Page;
    readonly addFilesButton: Locator;
    readonly captionTextbox: Locator;
    readonly signButton: Locator;
    readonly clearSignatureButton: Locator;
    readonly signatureCanvas: Locator;
    readonly confirmSignatureButton: Locator;
    readonly submitButton: Locator;
    readonly saveButton: Locator;
    readonly assessButton: Locator;
    readonly approveButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.addFilesButton = page.getByRole('button', { name: 'Add Files' });
        this.captionTextbox = page.locator('input[placeholder="Caption"]');
        this.signButton = page.getByRole('button', { name: 'Sign' });
        this.clearSignatureButton = page.getByRole('button', { name: 'Clear' });
        this.signatureCanvas = page.locator('#signature-canvas, canvas').first();
        this.confirmSignatureButton = page.getByRole('button', { name: 'Confirm' });
        this.submitButton = page.getByRole('button', { name: 'Submit' });
        this.saveButton = page.getByRole('button', { name: 'Save' });
        this.assessButton = page.getByRole('button', { name: 'Assess', exact: true });
        this.approveButton = page.getByRole('button', { name: 'Approve', exact: true });
    }

    private async sign() {
        await this.signButton.first().click();
        await expect(this.clearSignatureButton).toBeVisible();
        await this.signatureCanvas.click({
            position: {
                x: 162,
                y: 91,
            },
        });
        await this.confirmSignatureButton.click();
        await expect(this.page.getByRole('img', { name: 'signature' }).last()).toBeVisible();
    }

    private async selectUserInDialog(dialogTitle: string, userName: string) {
        const dialog = this.page.getByRole('dialog').filter({ hasText: dialogTitle });
        await expect(dialog).toBeVisible();
        await dialog.locator('input[role="combobox"]').first().click();
        await this.page.getByRole('option', { name: userName }).click();
        await this.page.keyboard.press('Escape');
        await dialog.getByRole('button', { name: 'Save' }).click();
    }

    async submitSwp(filePath: string, assessorName: string) {
        await this.page.goto(`${process.env.PLAYWRIGHT_PEER_URL}/form/swp-work/bulk?id=${SWP_TEMPLATE_ID}`);
        await this.addFilesButton.waitFor({ state: 'visible', timeout: 60_000 });

        const chooserPromise = this.page.waitForEvent('filechooser');
        await this.addFilesButton.click();
        const chooser = await chooserPromise;
        await chooser.setFiles(filePath);

        await expect(this.captionTextbox.first()).toBeVisible();
        await this.captionTextbox.first().fill(SWP_CAPTION);

        await this.sign();

        const responsePromise = this.page.waitForResponse(
            (resp) => resp.url().includes('/project/form') && resp.request().method() === 'POST');
        await this.submitButton.click();
        await this.selectUserInDialog('Select User to Assess', assessorName);
        const response = await responsePromise;

        expect(response.status()).toBe(200);
        await expect(this.page).toHaveURL(/\/form\/workspace/);
    }

    private swpRowLocator(): Locator {
        return this.page.locator(
            'tr', { has: this.page.locator('td').filter({ hasText: /^SWP$/ }) });
    }

    private outstandingSwpRowLocator(): Locator {
        const outstandingTable = this.page.locator(
            'table', { has: this.page.locator('th', { hasText: 'Status' }) });
        return outstandingTable.locator(
            'tr', { has: this.page.locator('td').filter({ hasText: /SWP/ }) });
    }

    private async extractRefNo(row: Locator): Promise<string> {
        await expect(row.locator('td').nth(2)).not.toBeEmpty();
        const refNo = (await row.locator('td').nth(2).innerText()).trim();
        expect(refNo).toMatch(/^MBS-RS-/);
        return refNo;
    }

    async getSubmittedSwpRefNo(): Promise<string> {
        const swpRow = this.swpRowLocator().first();
        await expect(swpRow).toBeVisible();
        return this.extractRefNo(swpRow);
    }

    async resolveSwpRefNo(): Promise<string> {
        await this.page.goto(`${process.env.PLAYWRIGHT_PEER_URL}/form/workspace`);
        const swpRow = this.outstandingSwpRowLocator().first();
        await swpRow.waitFor({ state: 'visible', timeout: 60_000 });
        return this.extractRefNo(swpRow);
    }

    private async openFromWorkspace(refNo?: string): Promise<string> {
        await this.page.goto(`${process.env.PLAYWRIGHT_PEER_URL}/form/workspace`);

        const row = refNo
            ? this.outstandingSwpRowLocator().filter({ hasText: refNo }).first()
            : this.outstandingSwpRowLocator().first();
        await row.waitFor({ state: 'visible', timeout: 60_000 });
        const resolvedRefNo = refNo || await this.extractRefNo(row);

        await row.locator('td').last().locator('button').first().click();
        await row.getByRole('link', { name: 'Edit', exact: true }).click();
        await expect(this.page).toHaveURL(/\/form\/daily-work\//);
        return resolvedRefNo;
    }

    async assessSwp(refNo: string | undefined, approveUserName: string): Promise<string> {
        const resolvedRefNo = await this.openFromWorkspace(refNo);
        await this.sign();

        const responsePromise = this.page.waitForResponse(
            (resp) => resp.url().includes('/project/form') &&
                (resp.request().method() === 'POST' || resp.request().method() === 'PUT'));
        await this.assessButton.click();
        await this.selectUserInDialog('Select User to Approve', approveUserName);
        const response = await responsePromise;

        expect(response.status()).toBe(200);
        await expect(this.page).toHaveURL(/\/form\/workspace/);
        return resolvedRefNo;
    }

    async approveSwp(refNo?: string): Promise<string> {
        const resolvedRefNo = await this.openFromWorkspace(refNo);
        await this.sign();

        const responsePromise = this.page.waitForResponse(
            (resp) => resp.url().includes('/project/form') &&
                (resp.request().method() === 'POST' || resp.request().method() === 'PUT'));
        await this.approveButton.click();
        const response = await responsePromise;

        expect(response.status()).toBe(200);
        await expect(this.page).toHaveURL(/\/form\/workspace/);
        return resolvedRefNo;
    }
}
