/// <reference types="node" />
import * as path from 'node:path';
import * as process from 'node:process';
import { test, expect } from '../fixtures/case3.fixture';
import { QuotaPage } from '../pages/QuotaPage';
import { DesignationPage } from '../pages/DesignationPage';
import { SwpDetailPage } from '../pages/SwpDetailPage';
import { LoginPage } from '../pages/LoginPage';
import { generateOTP } from '../helpers/otp';
import { fileURLToPath } from 'node:url';
import type { Browser, BrowserContext, Page } from '@playwright/test';

const url = process.env.PLAYWRIGHT_PEER_URL;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SWP_FILE_PATH = path.join(__dirname, '../test-assets/swp-document.pdf');
const DESIGNATION_CLASSIFICATION = 'Site Management Team - Site Management Team';

const approverUser = process.env.PLAYWRIGHT_APPROVER_USERNAME || process.env.PLAYWRIGHT_USERNAME;
const approverPass = process.env.PLAYWRIGHT_APPROVER_PASSWORD || process.env.PLAYWRIGHT_PASSWORD;
const approverOtpKey = process.env.PLAYWRIGHT_APPROVER_OTP_KEY || process.env.PLAYWRIGHT_OTP_KEY;
const submitterUser = process.env.PLAYWRIGHT_SUBMITTER_USERNAME || process.env.PLAYWRIGHT_USERNAME;
const submitterPass = process.env.PLAYWRIGHT_SUBMITTER_PASSWORD || process.env.PLAYWRIGHT_PASSWORD;
const submitterOtpKey = process.env.PLAYWRIGHT_SUBMITTER_OTP_KEY || process.env.PLAYWRIGHT_OTP_KEY;
const endorserUser = process.env.PLAYWRIGHT_ENDORSER_USERNAME || process.env.PLAYWRIGHT_USERNAME;
const endorserPass = process.env.PLAYWRIGHT_ENDORSER_PASSWORD || process.env.PLAYWRIGHT_PASSWORD;
const endorserOtpKey = process.env.PLAYWRIGHT_ENDORSER_OTP_KEY || process.env.PLAYWRIGHT_OTP_KEY;

async function loginViaUi(browser: Browser, username: string, password: string, otpKey: string) {
    const ctx = await browser.newContext({ locale: 'en-SG', timezoneId: 'Asia/Singapore' });
    const page = await ctx.newPage();
    const loginPage = new LoginPage(page);
    await loginPage.navigate(`${url}`);
    await loginPage.login(username, password, generateOTP(otpKey));
    await page.waitForURL('**/form/workspace', { timeout: 60_000 });
    const state = await ctx.storageState();
    await ctx.close();
    return state;
}

test.describe.serial('Case 3: Quota, Designation, SWP', () => {
    test.describe.configure({ timeout: 5 * 60 * 1000 });

    let approverContext: BrowserContext, submitterContext: BrowserContext, endorserContext: BrowserContext;
    let approverBrowser: Page, submitterBrowser: Page, endorserBrowser: Page;
    let approverState: Awaited<ReturnType<BrowserContext['storageState']>>;
    let submitterState: Awaited<ReturnType<BrowserContext['storageState']>>;
    let endorserState: Awaited<ReturnType<BrowserContext['storageState']>>;
    let designationName = '';
    let swpRefNo = '';

    test.beforeEach(async ({ browser }, testInfo) => {
        const needsSwp = testInfo.title.includes('SWP');
        const record = {
            dir: testInfo.outputPath('videos'),
            size: {
                width: 1920,
                height: 1080,
            },
        };

        approverState ??= await loginViaUi(browser, approverUser, approverPass, approverOtpKey);
        approverContext = await browser.newContext(
            {
                storageState: approverState,
                recordVideo: record,
                locale: 'en-SG',
                timezoneId: 'Asia/Singapore',
            }
        );
        approverBrowser = await approverContext.newPage();

        if (needsSwp) {
            submitterState ??= await loginViaUi(browser, submitterUser, submitterPass, submitterOtpKey);
            submitterContext = await browser.newContext(
                {
                    storageState: submitterState,
                    recordVideo: record,
                    locale: 'en-SG',
                    timezoneId: 'Asia/Singapore',
                }
            );
            submitterBrowser = await submitterContext.newPage();

            endorserState ??= await loginViaUi(browser, endorserUser, endorserPass, endorserOtpKey);
            endorserContext = await browser.newContext(
                {
                    storageState: endorserState,
                    recordVideo: record,
                    locale: 'en-SG',
                    timezoneId: 'Asia/Singapore',
                }
            );
            endorserBrowser = await endorserContext.newPage();
        }
    });

    test.afterEach(async ({ }, testInfo) => {
        test.slow();
        if (approverBrowser) {
            const approverVidPath = testInfo.outputPath('approver_video.webm');
            await Promise.all([approverBrowser.video()?.saveAs(approverVidPath), approverBrowser.close()]);
            testInfo.attachments.push({
                name: 'approver_video',
                path: approverVidPath,
                contentType: 'video/webm',
            });
            approverBrowser = undefined!;
        }
        if (submitterBrowser) {
            const submitterVidPath = testInfo.outputPath('submitter_video.webm');
            await Promise.all([submitterBrowser.video()?.saveAs(submitterVidPath), submitterBrowser.close()]);
            testInfo.attachments.push({
                name: 'submitter_video',
                path: submitterVidPath,
                contentType: 'video/webm',
            });
            submitterBrowser = undefined!;
        }
        if (endorserBrowser) {
            const endorserVidPath = testInfo.outputPath('endorser_video.webm');
            await Promise.all([endorserBrowser.video()?.saveAs(endorserVidPath), endorserBrowser.close()]);
            testInfo.attachments.push({
                name: 'endorser_video',
                path: endorserVidPath,
                contentType: 'video/webm',
            });
            endorserBrowser = undefined!;
        }
    });

    test.describe('Generate Quota', () => {
        test.beforeEach(async () => {
            await approverBrowser.goto(`${url}`);
            const quotaPage = new QuotaPage(approverBrowser);
            await quotaPage.navigate();
        });

        test('Quota Export - Submission Summary', async () => {
            const quotaPage = new QuotaPage(approverBrowser);
            await test.step('Export quota submission summary report', async () => {
                await quotaPage.exportQuota('Submission Summary');
            });
        });

        test('Quota Export - Manpower Summary', async () => {
            const quotaPage = new QuotaPage(approverBrowser);
            await test.step('Export quota manpower summary report', async () => {
                await quotaPage.exportQuota('Manpower Summary');
            });
        });
    });

    test.describe('Designation', () => {
        test('Create Designation', async () => {
            await approverBrowser.goto(`${url}`);
            const designationPage = new DesignationPage(approverBrowser);
            await test.step('Navigate to designation page', async () => {
                await designationPage.navigate();
            });
            await test.step('Create a new designation', async () => {
                designationName = `Manager ${Date.now() % 100000}`;
                const response = await designationPage.createDesignation(
                    DESIGNATION_CLASSIFICATION,
                    designationName,
                    ['company', 'project'],
                );
                expect(response.status()).toBe(200);
            });
        });

        test('Delete Designation', async () => {
            await approverBrowser.goto(`${url}`);
            const designationPage = new DesignationPage(approverBrowser);
            await test.step('Navigate to designation page', async () => {
                await designationPage.navigate();
            });
            await test.step('Create a designation to delete', async () => {
                designationName = `Manager ${Date.now() % 100000}`;
                const response = await designationPage.createDesignation(
                    DESIGNATION_CLASSIFICATION,
                    designationName,
                    ['company', 'project'],
                );
                expect(response.status()).toBe(200);
            });
            await test.step('Delete the created designation', async () => {
                expect(designationName).not.toBe('');
                const response = await designationPage.deleteDesignation(designationName);
                expect(response.status()).toBe(200);
            });
        });
    });

    test.describe('SWP Workflow', () => {
        test('Submit SWP', async () => {
            await submitterBrowser.goto(`${url}`);
            const swpDetailPage = new SwpDetailPage(submitterBrowser);
            await test.step('Submit SWP document', async () => {
                await swpDetailPage.submitSwp(SWP_FILE_PATH, 'doni eka PPN');
            });
            await test.step('Capture SWP reference number from tracking list', async () => {
                swpRefNo = await swpDetailPage.getSubmittedSwpRefNo();
                console.log(`Captured SWP ref no: ${swpRefNo}`);
            });
        });

        test('Assess SWP', async () => {
            await endorserBrowser.goto(`${url}`);
            const swpDetailPage = new SwpDetailPage(endorserBrowser);
            await test.step('Assess the submitted SWP', async () => {
                swpRefNo = await swpDetailPage.assessSwp(swpRefNo, 'Bagas PPN');
            });
        });

        test('Approve SWP', async () => {
            await approverBrowser.goto(`${url}`);
            const swpDetailPage = new SwpDetailPage(approverBrowser);
            await test.step('Approve the assessed SWP', async () => {
                swpRefNo = await swpDetailPage.approveSwp(swpRefNo);
            });
        });
    });
});
