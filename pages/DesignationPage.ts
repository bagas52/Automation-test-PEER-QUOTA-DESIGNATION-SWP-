import { type Page, type Locator, expect } from '@playwright/test';

export class DesignationPage {
    readonly page: Page;
    readonly registerDesignationFabButton: Locator;
    readonly addDesignationModal: Locator;
    readonly designationNameTextbox: Locator;
    readonly saveButton: Locator;
    readonly searchDesignationInput: Locator;
    readonly deleteDesignationModal: Locator;

    constructor(page: Page) {
        this.page = page;
        this.registerDesignationFabButton = page.locator('button.fixed.bottom-8.right-4');
        this.addDesignationModal = page.getByRole('dialog').filter({ hasText: 'Add Designation' });
        this.designationNameTextbox = page.locator('input[placeholder="fill name"]');
        this.saveButton = page.getByRole('button', { name: 'Save' });
        this.searchDesignationInput = page.locator('input[placeholder="Search Designation"]');
        this.deleteDesignationModal = page.getByRole('dialog').filter({ hasText: 'Delete Designation' });
    }

    async navigate() {
        await this.page.goto(`${process.env.PLAYWRIGHT_PEER_URL}/admin/data-setup/designation`);
        await this.page.waitForLoadState('networkidle');
    }

    async createDesignation(classification: string, name: string, types: Array<'company' | 'project'>) {
        await this.registerDesignationFabButton.click();
        await expect(this.addDesignationModal).toBeVisible();

        await this.addDesignationModal.locator('input[role="combobox"]').first().click();
        await this.page.getByRole('option', { name: classification, exact: true }).click();

        await this.designationNameTextbox.click();
        await this.designationNameTextbox.fill(name);

        await this.addDesignationModal.locator('input[role="combobox"]').nth(1).click();
        for (let i = 0; i < types.length; i++) {
            await this.page.keyboard.press('ArrowDown');
            await this.page.keyboard.press('Enter');
        }

        const responsePromise = this.page.waitForResponse(
            (resp) => resp.url().includes('/admin/designations') && resp.request().method() === 'POST');
        await this.saveButton.click();
        const response = await responsePromise;

        await expect(this.page.getByText('Designation Created Successfully')).toBeVisible();
        await expect(this.addDesignationModal).toBeHidden();
        return response;
    }

    async deleteDesignation(name: string) {
        await this.searchDesignationInput.click();
        await this.searchDesignationInput.fill(name);
        await expect(this.page.getByText(name, { exact: true })).toBeVisible();

        const deleteButton = this.page.locator(
            'button:has(svg path[d^="M9 3v1H4v2h1v13a2"])').first();
        await deleteButton.click();

        await expect(this.deleteDesignationModal).toBeVisible();
        const responsePromise = this.page.waitForResponse(
            (resp) => resp.url().includes('/admin/designations') && resp.request().method() === 'DELETE');
        await this.deleteDesignationModal.getByRole('button', { name: 'Delete' }).click();
        const response = await responsePromise;

        await expect(this.page.getByText('Designation Deleted Successfully')).toBeVisible();
        return response;
    }
}
