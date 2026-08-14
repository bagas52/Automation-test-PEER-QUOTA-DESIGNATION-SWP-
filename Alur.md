# Alur Pembuatan & Proses — Designation, Quota, SWP

Dokumen ini menjelaskan alur bisnis (proses) dari tiga modul yang diuji secara otomatis
pada aplikasi PEER: **Quota**, **Designation**, dan **SWP (Safe Work Procedure)**.
Materi ini bersumber dari implementasi test otomasi Playwright pada `tests/case3.spec.ts`
beserta page object di folder `pages/`.

---

## Daftar Isi

1. [Ringkasan Modul & Role](#1-ringkasan-modul--role)
2. [Alur Quota](#2-alur-quota)
3. [Alur Designation](#3-alur-designation)
4. [Alur SWP Workflow](#4-alur-swp-workflow)
5. [Ringkasan Role, Status, & Endpoint](#5-ringkasan-role-status--endpoint)
6. [Catatan Perilaku UI](#6-catatan-perilaku-ui)

---

## 1. Ringkasan Modul & Role

| Modul | Halaman | Role yang terlibat | Tujuan |
|---|---|---|---|
| Quota | `/admin/quota` | Approver (Admin) | Ekspor laporan ringkasan quota |
| Designation | `/admin/data-setup/designation` | Approver (Admin) | Membuat & menghapus data designation |
| SWP Workflow | `/form/swp-work/bulk`, `/form/workspace`, `/form/daily-work/<id>` | Submitter, Assessor, Approver | Alur persetujuan dokumen Safe Work Procedure |

---

## 2. Alur Quota

### 2.1 Diagram Alur

```
[Login Approver] → [Buka /admin/quota]
        │
        ▼
[Klik FAB (kanan bawah)] → [Dialog "Quota Export"]
        │
        ▼
[Pilih tipe laporan: Submission Summary / Manpower Summary]
        │
        ▼
[Klik Submit] → [Proses export] → [Notifikasi "Quota Exported Successfully"] → [Selesai]
```

### 2.2 Tabel Langkah

| No | Langkah | Input/Data | Validasi / Hasil |
|---|---|---|---|
| 1 | Login sebagai Approver (admin) | Kredensial approver | Masuk ke aplikasi |
| 2 | Buka halaman quota | URL `/admin/quota` | Halaman quota tampil |
| 3 | Klik tombol FAB (kanan bawah) | Tombol `button.fixed.bottom-8.right-4` | Dialog **"Quota Export"** terbuka |
| 4 | Pilih tipe laporan pada combobox | **Submission Summary** atau **Manpower Summary** | Teks tipe terpilih tampil di dialog |
| 5 | Klik tombol submit/export | `#quota-export-submit-btn` | Report diekspor |
| 6 | Verifikasi notifikasi | — | Toast **"Quota Exported Successfully"** tampil |

---

## 3. Alur Designation

### 3.1 Diagram Alur — Create Designation

```
[Login Approver] → [Buka /admin/data-setup/designation]
        │
        ▼
[Klik FAB] → [Dialog "Add Designation"]
        │
        ▼
[Pilih Klasifikasi: Site Management Team - Site Management Team]
        │
        ▼
[Isi Nama: Manager <random>]
        │
        ▼
[Pilih Tipe lingkup: company, project]
        │
        ▼
[Klik Save] → [POST /admin/designations → 200]
        │
        ▼
[Notifikasi "Designation Created Successfully"] → [Dialog tertutup] → [Selesai]
```

### 3.2 Diagram Alur — Delete Designation

```
[Buka /admin/data-setup/designation]
        │
        ▼
[Cari nama designation di input "Search Designation"]
        │
        ▼
[Klik tombol hapus (ikon trash) pada baris hasil]
        │
        ▼
[Dialog "Delete Designation"]
        │
        ▼
[Klik Delete] → [DELETE /admin/designations → 200]
        │
        ▼
[Notifikasi "Designation Deleted Successfully"] → [Selesai]
```

### 3.3 Tabel Langkah

#### Create Designation

| No | Langkah | Input/Data | Validasi / Hasil |
|---|---|---|---|
| 1 | Buka halaman designation | URL `/admin/data-setup/designation` | Halaman tampil |
| 2 | Klik FAB (kanan bawah) | Tombol `button.fixed.bottom-8.right-4` | Dialog **"Add Designation"** terbuka |
| 3 | Pilih klasifikasi pada combobox pertama | `Site Management Team - Site Management Team` | Opsi terpilih |
| 4 | Isi nama designation | `Manager <angka acak>` (input `placeholder="fill name"`) | Nama terisi |
| 5 | Pilih tipe lingkup pada combobox kedua | `company`, `project` (via ArrowDown + Enter) | Tipe terpilih |
| 6 | Klik Save | Tombol `Save` | `POST /admin/designations` = **200** |
| 7 | Verifikasi notifikasi | — | **"Designation Created Successfully"**, dialog tertutup |

#### Delete Designation

| No | Langkah | Input/Data | Validasi / Hasil |
|---|---|---|---|
| 1 | Cari designation | Isi `Search Designation` dengan nama | Nama tampil di hasil |
| 2 | Klik tombol hapus | Tombol ikon trash pada baris | Dialog **"Delete Designation"** terbuka |
| 3 | Konfirmasi hapus | Tombol `Delete` | `DELETE /admin/designations` = **200** |
| 4 | Verifikasi notifikasi | — | **"Designation Deleted Successfully"** tampil |

---

## 4. Alur SWP Workflow

Alur SWP merupakan **workflow 3 tahap** yang melibatkan 3 role berbeda, dengan status
yang bergulir:

```
Pending Assessment  → (di-Assess) →  Pending Approval  → (di-Approve) →  Approved (Completed)
```

### 4.1 Diagram Alur End-to-End

```
┌─ ROLE 1: SUBMITTER ─────────────────────────────────────────────┐
│  [Login] → [/form/swp-work/bulk?id=<templateId>]                │
│      │                                                          │
│      ▼                                                          │
│  [Add Files → upload swp-document.pdf]                          │
│      │                                                          │
│      ▼                                                          │
│  [Isi Caption: "Automated SWP - Case 3"]                        │
│      │                                                          │
│      ▼                                                          │
│  [Sign → gambar tanda tangan → Confirm]                         │
│      │                                                          │
│      ▼                                                          │
│  [Submit] → [Dialog "Select User to Assess" → pilih assessor → Save]│
│      │                                                          │
│      ▼                                                          │
│  POST /project/form → 200  →  [kembali ke /form/workspace]      │
│  Status: PENDING ASSESSMENT  →  capture RefNo (MBS-RS-03A-...)  │
└──────────────────────────────────────────────────────────────────┘
                               │ (masuk Outstanding Tasks assessor)
                               ▼
┌─ ROLE 2: ASSESSOR (ENDORSER) ───────────────────────────────────┐
│  [Login] → [/form/workspace → Outstanding Tasks]                │
│      │                                                          │
│      ▼                                                          │
│  [Menu aksi baris SWP → klik "Edit" (link → /form/daily-work/<id>)]│
│      │                                                          │
│      ▼                                                          │
│  [Sign → gambar tanda tangan → Confirm]                         │
│      │                                                          │
│      ▼                                                          │
│  [Assess] → [Dialog "Select User to Approve" → pilih approver → Save]│
│      │                                                          │
│      ▼                                                          │
│  POST/PUT /project/form → 200  →  [kembali ke /form/workspace]  │
│  Status: PENDING APPROVAL  →  (masuk Outstanding Tasks approver)│
└──────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─ ROLE 3: APPROVER ──────────────────────────────────────────────┐
│  [Login] → [/form/workspace → Outstanding Tasks]                │
│      │                                                          │
│      ▼                                                          │
│  [Menu aksi baris SWP → klik "Edit" → /form/daily-work/<id>]    │
│      │                                                          │
│      ▼                                                          │
│  [Sign → gambar tanda tangan → Confirm]                         │
│      │                                                          │
│      ▼                                                          │
│  [Approve]                                                      │
│      │                                                          │
│      ▼                                                          │
│  POST/PUT /project/form → 200  →  [kembali ke /form/workspace]  │
│  Status: APPROVED (COMPLETED)  →  alur selesai                  │
└──────────────────────────────────────────────────────────────────┘
```

### 4.2 Tabel Langkah Terperinci

#### Tahap 1 — Submit (Submitter/Applicant)

| No | Langkah | Input/Data | Validasi / Hasil |
|---|---|---|---|
| 1 | Buka form bulk SWP | URL `/form/swp-work/bulk?id=<templateId>` (template *Safe Work Procedure (SWP) - attachment*) | Halaman form tampil |
| 2 | Upload dokumen | `swp-document.pdf` via tombol **Add Files** | File terlampir |
| 3 | Isi caption | `Automated SWP - Case 3` (input `placeholder="Caption"`) | Caption terisi |
| 4 | Tanda tangan | Klik **Sign** → gambar di canvas → **Confirm** | Gambar signature muncul |
| 5 | Submit & pilih assessor | Dialog **"Select User to Assess"** → pilih `doni eka` → **Save** | `POST /project/form` = **200** |
| 6 | Capture nomor ref | Ambil RefNo dari tracking list | Contoh: `MBS-RS-03A-102a3-14082026-000010` |

#### Tahap 2 — Assess (Assessor/Endorser)

| No | Langkah | Input/Data | Validasi / Hasil |
|---|---|---|---|
| 1 | Buka workspace | `/form/workspace` → bagian **Outstanding Tasks** | Baris SWP tampil (kolom Status) |
| 2 | Buka form detail | Menu aksi baris → klik **Edit** (link `/form/daily-work/<submissionId>`) | URL `/form/daily-work/` |
| 3 | Tanda tangan | **Sign** → canvas → **Confirm** | Signature muncul |
| 4 | Assess & pilih approver | Dialog **"Select User to Approve"** → pilih `Bagas PPN` → **Save** | `POST/PUT /project/form` = **200** |
| 5 | Kembali ke workspace | — | URL `/form/workspace`, status **Pending Approval** |

#### Tahap 3 — Approve (Approver)

| No | Langkah | Input/Data | Validasi / Hasil |
|---|---|---|---|
| 1 | Buka workspace | `/form/workspace` → **Outstanding Tasks** | Baris SWP tampil |
| 2 | Buka form detail | Menu aksi baris → klik **Edit** | URL `/form/daily-work/` |
| 3 | Tanda tangan | **Sign** → canvas → **Confirm** | Signature muncul |
| 4 | Approve | Klik tombol **Approve** | `POST/PUT /project/form` = **200** |
| 5 | Kembali ke workspace | — | URL `/form/workspace`, status **Approved/Completed** |

---

## 5. Ringkasan Role, Status, & Endpoint

| Tahap | Role | Aksi | Status awal → akhir | Endpoint |
|---|---|---|---|---|
| Submit | Submitter | Upload dokumen, isi caption, tanda tangan, pilih assessor | → **Pending Assessment** | `POST /project/form` |
| Assess | Assessor (Endorser) | Tanda tangan, pilih approver | **Pending Assessment → Pending Approval** | `POST/PUT /project/form` |
| Approve | Approver | Tanda tangan | **Pending Approval → Approved (Completed)** | `POST/PUT /project/form` |

Nomor referensi SWP: format `MBS-RS-03A-102a3-<DDMMYYYY>-<nomor urut>`, contoh:
`MBS-RS-03A-102a3-14082026-000010`.

---

## 6. Catatan Perilaku UI

- Halaman `/form/workspace` ("My Tasks") memiliki **dua tabel berbeda**:
  - **Outstanding Tasks** (Today / This Week) — kolom: Date Created, Document Name,
    Ref No., Sent By, **Status**, Actions. Baris berisi dokumen yang menunggu aksi
    pengguna saat ini. Menu aksi: **Edit / Route To / Print / Remove**.
  - **Tracking List** — kolom: Type, Document Name, Ref No., Pending, Actions.
    Berisi seluruh dokumen yang pernah terkait dengan pengguna. Menu aksi: **View / Print**.
- Item menu **"Edit"** pada baris Outstanding Tasks dirender sebagai **link**
  (`<a href="/form/daily-work/<submissionId>">`), bukan tombol — sehingga dibuka
  dengan klik link.
- Notifikasi keberhasilan pada aplikasi menggunakan *toast*, contoh: "Quota Exported
  Successfully", "Designation Created Successfully", "Designation Deleted Successfully".
