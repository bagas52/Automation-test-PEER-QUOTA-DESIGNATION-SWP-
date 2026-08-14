import { test as base } from '@playwright/test';
import { QuotaPage } from '../pages/QuotaPage';
import { DesignationPage } from '../pages/DesignationPage';
import { SwpDetailPage } from '../pages/SwpDetailPage';

type MyFixtures = {
    quotaPage: QuotaPage;
    designationPage: DesignationPage;
    swpDetailPage: SwpDetailPage;
};

export const test = base.extend<MyFixtures>({
    quotaPage: async ({ page }, run) => {
        await run(new QuotaPage(page));
    },
    designationPage: async ({ page }, run) => {
        await run(new DesignationPage(page));
    },
    swpDetailPage: async ({ page }, run) => {
        await run(new SwpDetailPage(page));
    },
});

export { expect } from '@playwright/test';
