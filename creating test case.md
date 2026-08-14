# Membuat Test Case — Panduan & Dokumentasi

Dokumen ini berisi: (1) gambaran arsitektur proyek, (2) dokumentasi 7 test case yang
sudah ada, (3) catatan penting dari bug yang pernah terjadi, (4) panduan langkah-demi-
langkah menulis test case baru, (5) template skeleton, dan (6) troubleshooting singkat.

---

## 1. Gambaran Arsitektur Proyek

Teknologi: Playwright 1.56 + TypeScript (ESM), `dotenv`, `otpauth` (generasi OTP 2FA otomatis).

```
D:\test case 3\
├── playwright.config.ts      # konfigurasi proyek & browser
├── .env                      # kredensial (URL, user, password, OTP key) — jangan commit
├── tests/
│   └── case3.spec.ts         # semua skenario test (serial)
├── pages/
│   ├── LoginPage.ts          # login UI (email + password + OTP)
│   ├── QuotaPage.ts          # halaman quota / export report
│   ├── DesignationPage.ts    # halaman designation
│   └── SwpDetailPage.ts      # alur SWP (submit, assess, approve, workspace)
├── helpers/
│   ├── auth.ts               # Authenticate + session caching (storageState)
│   └── otp.ts                # generateOTP(secret) -> 6 digit TOTP
├── auth/
│   ├── approver.setup.ts     # setup project: login approver (skip jika cache fresh)
│   ├── submitter.setup.ts
│   └── endorser.setup.ts
├── fixtures/
│   └── case3.fixture.ts      # custom fixtures (quotaPage, designationPage, swpDetailPage)
├── test-assets/
│   └── swp-document.pdf      # file lampiran yang di-upload saat submit SWP
└── test_cache/.auth/         # session login tersimpan (git-ignored)
```

Alur kerja:

1. `playwright.config.ts` membuat **project setup** per role (`approver/submitter/endorser`)
   dan satu **project workflow** (`case3-workflow-<browser>` yang menjalankan `tests/case3.spec.ts`).
2. Spec memanggil helper `loginViaUi` di `beforeEach` (login UI penuh) — setup projects
   tidak dipakai oleh spec, melainkan contoh pola session caching di `helpers/auth.ts`.
3. Interaksi UI dibungkus di **Page Object** (`pages/*`), sehingga spec hanya menyebut
   langkah bisnis (mis. `assessSwp(...)`), bukan selector.
4. Verifikasi ringkas: `npx playwright test --list` berfungsi sebagai cek kompilasi.

---

## 2. Dokumentasi Test Case yang Ada

Semua test berada di `tests/case3.spec.ts` di dalam satu
`test.describe.serial('Case 3: Quota, Designation, SWP')` dengan timeout `5 * 60 * 1000`
(5 menit). `beforeEach` login: **approver** selalu; **submitter + endorser** hanya bila
judul test mengandung `SWP`. `afterEach` menyimpan video tiap browser sebagai attachment.

### 2.1 Generate Quota

#### TC-01 Quota Export - Submission Summary (`case3.spec.ts:140`)
| Item | Isi |
|---|---|
| Role | Approver |
| Prasyarat | Sudah login sebagai approver |
| Langkah | Navigasi ke halaman quota → `quotaPage.exportQuota('Submission Summary')` |
| Ekspektasi | File report Submission Summary berhasil di-export/download |

#### TC-02 Quota Export - Manpower Summary (`case3.spec.ts:147`)
| Item | Isi |
|---|---|
| Role | Approver |
| Langkah | `quotaPage.exportQuota('Manpower Summary')` |
| Ekspektasi | File report Manpower Summary berhasil di-export/download |

### 2.2 Designation

#### TC-03 Create Designation (`case3.spec.ts:156`)
| Item | Isi |
|---|---|
| Role | Approver |
| Data | Klasifikasi `Site Management Team - Site Management Team`, nama `Manager <acak>`, scope `['company', 'project']` |
| Langkah | `designationPage.createDesignation(...)` |
| Ekspektasi | Response API **200** |

#### TC-04 Delete Designation (`case3.spec.ts:173`)
| Item | Isi |
|---|---|
| Role | Approver |
| Langkah | Buat designation baru → lalu `deleteDesignation(nama)` |
| Ekspektasi | Response API **200** |

### 2.3 SWP Workflow (serial)

Alur ini berurutan (Submit → Assess → Approve) dan berbagi `swpRefNo`.

#### TC-05 Submit SWP (`case3.spec.ts:197`)
| Item | Isi |
|---|---|
| Role | Submitter |
| Data | File `test-assets/swp-document.pdf`, assessor `doni eka PPN`, caption `Automated SWP - Case 3` |
| Langkah | `submitSwp(filePath, 'doni eka PPN')` → upload file, isi caption, tanda tangan (Sign), klik Submit, pilih user assess di dialog |
| Ekspektasi | Response POST `/project/form` = 200, kembali ke `/form/workspace` |
| Output | `swpRefNo` diambil dari tracking list (`getSubmittedSwpRefNo`), dicetak ke console |

#### TC-06 Assess SWP (`case3.spec.ts:209`)
| Item | Isi |
|---|---|
| Role | Endorser (assessor) |
| Data | Approver tujuan: `Bagas PPN` |
| Langkah | `assessSwp(swpRefNo, 'Bagas PPN')` — buka SWP dari **Outstanding Tasks**, tanda tangan, klik **Assess**, pilih user approve di dialog |
| Ekspektasi | Response `POST/PUT /project/form` = 200, kembali ke `/form/workspace` |
| Catatan | `swpRefNo` bisa kosong saat dijalankan terpisah (`--grep`) → di-resolve otomatis dari baris SWP pertama di Outstanding Tasks |

#### TC-07 Approve SWP (`case3.spec.ts:217`)
| Item | Isi |
|---|---|
| Role | Approver |
| Langkah | `approveSwp(swpRefNo)` — buka SWP dari Outstanding Tasks, tanda tangan, klik **Approve** |
| Ekspektasi | Response `POST/PUT /project/form` = 200, kembali ke `/form/workspace` |

---

## 3. Catatan Penting (Pelajaran dari Bug)

1. **Jangan bergantung pada state antar-test di memori.**
   Test sering dijalankan terpisah dengan `--grep` (mis. hanya "Assess SWP"). Variabel
   closure (`swpRefNo`, `designationName`, dst.) di dalam `describe` akan hilang di
   worker baru. Solusi: metode menerima `refNo` opsional dan **resolve saat runtime**
   dari baris yang benar bila kosong (`assessSwp`/`approveSwp`).

2. **Halaman `/form/workspace` punya dua tabel yang berbeda:**
   - **Outstanding Tasks** (Today / This Week) — kolom: Date Created, Document Name,
     Ref No., Sent By, **Status**, Actions. Menu baris: **Edit / Route To / Print / Remove**.
   - **Tracking List** — kolom: Type, Document Name, Ref No., Pending, Actions.
     Menu baris: **View / Print**.
   
   Selector lama `tr:has(td:has-text(/^SWP$/))` cocok dengan baris **Tracking List**
   (kolom Type = "SWP") → baris yang salah, dan menu **Edit tidak pernah muncul** →
   test hang. Selector yang benar (`outstandingSwpRowLocator`) membatasi ke tabel yang
   punya header **Status** lalu memfilter baris yang nama dokumennya mengandung "SWP".

3. **Menu "Edit" adalah `<a>` (link), bukan `<button>`.**
   Item "Edit" dirender sebagai `<a href="/form/daily-work/<submissionId>?...">`,
   sedangkan Route To / Print / Remove adalah `<button>`. Karena itu gunakan
   `row.getByRole('link', { name: 'Edit', exact: true })`, bukan
   `getByText('Edit')` / `button`. Dropdown dibuka lewat tombol aksi di sel terakhir:
   `row.locator('td').last().locator('button').first()`.

4. **Hindari `waitForLoadState('networkidle')`.**
   Playwright menandainya *discouraged* dan bisa menggantung pada aplikasi SPA dengan
   websocket/streaming. Ganti dengan tunggu elemen:
   `locator.waitFor({ state: 'visible', timeout: 60_000 })`.

5. **Waktu login bukan penyebab lambat.**
   3× login UI di `beforeEach` hanya ±15 detik total. Jika test terasa menggantung,
   periksa langkah interaksi (selector/menu), bukan login.

---

## 4. Panduan Membuat Test Case Baru

### Langkah 1 — Buat Page Object di `pages/`
Bungkus semua interaksi dengan halaman terkait:

```ts
import { type Page, type Locator, expect } from '@playwright/test';

export class MyFeaturePage {
    readonly page: Page;
    readonly saveButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.saveButton = page.getByRole('button', { name: 'Save' });
    }

    async createSomething(name: string): Promise<void> {
        await this.page.goto(`${process.env.PLAYWRIGHT_PEER_URL}/my-feature`);
        await this.saveButton.waitFor({ state: 'visible', timeout: 60_000 });
        // ...aksi...
        await expect(this.page).toHaveURL(/\/my-feature/);
    }
}
```

### Langkah 2 — (Opsional) Daftarkan Fixture di `fixtures/case3.fixture.ts`
```ts
import { MyFeaturePage } from '../pages/MyFeaturePage';

type MyFixtures = { myFeaturePage: MyFeaturePage };
// tambahkan: myFeaturePage: async ({ page }, run) => { await run(new MyFeaturePage(page)); }
```

### Langkah 3 — Tulis Spec di `tests/*.spec.ts`
Ikuti pola yang ada: `describe.serial` + `beforeEach` login role yang dibutuhkan +
`test.step` untuk tiap tahap + `expect`.

### Langkah 4 — Tambahkan Role Baru (bila perlu)
1. Tambahkan env var di `.env` (`PLAYWRIGHT_<ROLE>_USERNAME/PASSWORD/OTP_KEY`).
2. Buat `auth/<role>.setup.ts` (contoh: `auth/approver.setup.ts`).
3. Tambahkan `'<role>'` ke array `roles` di `playwright.config.ts` dan isi kredensial
   di `beforeEach` spec.

### Langkah 5 — Jalankan & Verifikasi
```sh
# cek kompilasi / daftar test
npx playwright test --list --project=case3-workflow-chromium

# jalankan satu test
npx playwright test --project=case3-workflow-chromium --grep "Nama Test"

# jalankan semua browser
npx playwright test

# buka laporan HTML
npx playwright show-report

 # mode visual
 npx playwright test --ui

```

### Checklist Best Practices
- [ ] Gunakan locator semantik (`getByRole`, `getByText`, `getByLabel`) — hindari XPath/selector fragil.
- [ ] Tunggu elemen spesifik, bukan `networkidle`.
- [ ] Jangan hardcode kredensial — selalu lewat `process.env.*`.
- [ ] Jika test bisa dijalankan terpisah, pastikan data tidak bergantung state memori
      (resolve runtime).
- [ ] Verifikasi dengan `--list` setelah menulis/perubahan kode.

---

## 5. Template Skeleton Test Case Baru

```ts
/// <reference types="node" />
import * as process from 'node:process';
import { test, expect } from '../fixtures/case3.fixture';
import { MyFeaturePage } from '../pages/MyFeaturePage';

const url = process.env.PLAYWRIGHT_PEER_URL;

test.describe.serial('My Feature', () => {
    test.describe.configure({ timeout: 5 * 60 * 1000 });

    test('Create something', async ({ browser }) => {
        // login role yang dibutuhkan (lihat beforeEach di case3.spec.ts)
        const ctx = await browser.newContext({ locale: 'en-SG', timezoneId: 'Asia/Singapore' });
        const page = await ctx.newPage();
        const myFeaturePage = new MyFeaturePage(page);

        await test.step('Navigate & create', async () => {
            await myFeaturePage.createSomething(`Item ${Date.now() % 100000}`);
        });

        await test.step('Assert result', async () => {
            await expect(page.getByText('created successfully')).toBeVisible();
        });

        await ctx.close();
    });
});
```

---


