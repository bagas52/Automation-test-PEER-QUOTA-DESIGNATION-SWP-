import { test as setup } from '@playwright/test';
import { Authenticate, shouldSkipAuth } from '../helpers/auth';


const url = `${process.env.PLAYWRIGHT_PEER_URL}`;
const username = `${process.env.PLAYWRIGHT_ENDORSER_USERNAME || process.env.PLAYWRIGHT_USERNAME}`;
const password = `${process.env.PLAYWRIGHT_ENDORSER_PASSWORD || process.env.PLAYWRIGHT_PASSWORD}`;
const otpKey = `${process.env.PLAYWRIGHT_ENDORSER_OTP_KEY || process.env.PLAYWRIGHT_OTP_KEY}`;

setup('authenticate as endorser', async ({ page, browserName }) => {
    const actor = "endorser"
    if (await shouldSkipAuth(browserName, actor)) {
        setup.skip(true, 'Cached session masih fresh');
    }
    await Authenticate({ page, username, password, otpKey, url, actor, browserName });
});
