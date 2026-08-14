import { type Page, type Locator, expect } from '@playwright/test';

export const QUOTA_REPORT_TYPES = {
    SUBMISSION_SUMMARY: 'Submission Summary',
    MANPOWER_SUMMARY: 'Manpower Summary',
} as const;

export class QuotaPage {
    readonly page: Page;
    readonly exportQuotaFabButton: Locator;
    readonly quotaExportModal: Locator;
    readonly quotaExportTypeSelect: Locator;
    readonly quotaExportSubmitButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.exportQuotaFabButton = page.locator('button.fixed.bottom-8.right-4');
        this.quotaExportModal = page.getByRole('dialog').filter({ hasText: 'Quota Export' });
        this.quotaExportTypeSelect = page.locator('#quota-export-type-select-element');
        this.quotaExportSubmitButton = page.locator('#quota-export-submit-btn');
    }

    async navigate() {
        await this.page.goto(`${process.env.PLAYWRIGHT_PEER_URL}/admin/quota`);
        await this.page.waitForLoadState('networkidle');
    }

    async exportQuota(reportType: 'Submission Summary' | 'Manpower Summary') {
        await this.exportQuotaFabButton.click();
        await expect(this.quotaExportModal).toBeVisible();

        await this.quotaExportTypeSelect.click();
        await this.page.getByRole('option', { name: reportType, exact: true }).click();
        await expect(this.quotaExportModal).toContainText(reportType);

        await this.quotaExportSubmitButton.click();
        await expect(this.page.getByText('Quota Exported Successfully')).toBeVisible();
    }
}
