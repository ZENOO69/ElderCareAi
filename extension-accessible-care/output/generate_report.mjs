import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const OUT_DIR = path.resolve(import.meta.dirname);
const SHOT_DIR = path.join(OUT_DIR, 'screenshots');

function loadImgDataUri(filename) {
  const full = path.join(SHOT_DIR, filename);
  const b64 = fs.readFileSync(full).toString('base64');
  return `data:image/png;base64,${b64}`;
}

const imgs = {
  off: loadImgDataUri('01-default-off-safe.png'),
  myDay: loadImgDataUri('02-my-day-elder.png'),
  comms: loadImgDataUri('03-communication-board.png'),
  practice: loadImgDataUri('04-accessibility-practice.png'),
  family: loadImgDataUri('05-family-today-handover.png'),
  response: loadImgDataUri('06-response-details-timeline.png'),
  backup: loadImgDataUri('07-records-aes256-backup.png'),
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>CareSetu Implementation & Accessibility Verification Report</title>
<style>
  @page {
    size: A4;
    margin: 14mm 12mm 16mm 12mm;
  }
  * { box-sizing: border-box; }
  body {
    font-family: "Segoe UI", Arial, sans-serif;
    color: #102F3D;
    background: #FFFFFF;
    font-size: 11.5pt;
    line-height: 1.55;
    margin: 0;
  }
  h1, h2, h3 { color: #102F3D; margin-top: 0; break-after: avoid; }
  h1 { font-size: 22pt; color: #00695C; border-bottom: 3px solid #00695C; padding-bottom: 8px; }
  h2 { font-size: 15pt; border-left: 5px solid #00695C; padding-left: 10px; margin-top: 18px; }
  h3 { font-size: 12pt; margin-top: 12px; color: #102F3D; }
  p, li { font-size: 11pt; }
  code { background: #F2F8F6; padding: 1px 5px; border-radius: 4px; font-size: 9.5pt; }
  .cover {
    background: #F2F8F6;
    border: 2px solid #00695C;
    border-radius: 12px;
    padding: 18px 20px;
    margin-bottom: 16px;
  }
  .meta-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px 16px;
    margin-top: 10px;
    font-size: 10.5pt;
  }
  .toc {
    border: 1.5px solid #C4D6D2;
    border-radius: 10px;
    padding: 14px 18px;
    background: #FFFFFF;
    break-inside: avoid;
    margin-bottom: 16px;
  }
  .toc ol { margin: 6px 0 0 18px; padding: 0; }
  .toc a { color: #00695C; text-decoration: none; font-weight: 700; }
  .stat-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin: 12px 0;
    break-inside: avoid;
  }
  .stat-card {
    border: 1.5px solid #C4D6D2;
    border-radius: 10px;
    padding: 10px 12px;
    background: #F2F8F6;
  }
  .stat-num { font-size: 18pt; font-weight: 800; color: #00695C; display: block; }
  .stat-alert .stat-num { color: #B42332; }
  .card {
    border: 1.5px solid #C4D6D2;
    border-radius: 10px;
    padding: 9px 13px;
    margin-bottom: 9px;
    break-inside: avoid;
    background: #FFFFFF;
  }
  .card p { margin: 4px 0; font-size: 10.5pt; }
  .badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 9pt;
    font-weight: 700;
    background: #E0F2EE;
    color: #004D40;
  }
  .badge-red { background: #FDECEE; color: #B42332; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0 14px 0;
    font-size: 9.5pt;
  }
  th, td {
    border: 1px solid #C4D6D2;
    padding: 6px 8px;
    text-align: left;
    vertical-align: top;
  }
  th { background: #F2F8F6; color: #102F3D; font-weight: 800; }
  tr { break-inside: avoid; }
  .shot-box {
    border: 1.5px solid #C4D6D2;
    border-radius: 10px;
    padding: 10px;
    margin: 10px 0 14px 0;
    background: #FAFAFA;
    break-inside: avoid;
  }
  .shot-box img {
    width: auto;
    max-width: 100%;
    max-height: 360px;
    object-fit: contain;
    border: 1px solid #DDE7E5;
    border-radius: 6px;
    display: block;
    margin: 0 auto;
  }
  .shot-cap { font-size: 9.5pt; font-weight: 700; color: #2B4C5B; margin-top: 6px; }
  .page-break { break-before: page; }
  .svg-wrap { border: 1.5px solid #C4D6D2; border-radius: 10px; padding: 10px; background: #FFFFFF; break-inside: avoid; margin: 10px 0; }
</style>
</head>
<body>

<div class="cover">
  <h1>CareSetu (ElderCare AI) — Accessible Care Extension &amp; Sync Verification Report</h1>
  <p><strong>Plain-English Summary:</strong> Delivered a safe, default-OFF accessible extension inside <code>extension-accessible-care/</code> covering deaf, blind, non-speaking, deafblind, and motor-accessible workflows, strict family/caretaker least-privilege separation, atomic medication stock &amp; confirmation contracts, AES-256-GCM isolated backup/restore, Firestore rules verification, and review-only patches — while keeping all <strong>165 existing project files 100% unmodified</strong>.</p>
  <div class="meta-grid">
    <div><strong>Report Date:</strong> December 27, 2026</div>
    <div><strong>Git Revision:</strong> <code>main @ 4ee4d36</code> (clean)</div>
    <div><strong>Firebase Project Checked:</strong> <code>caresetu-77376</code></div>
    <div><strong>Original File Integrity:</strong> 165 / 165 SHA-256 unchanged</div>
    <div><strong>Synthetic Test Families:</strong> Sharma (Family A) &amp; Deshmukh (Family B)</div>
    <div><strong>Android Project Status:</strong> Missing from disk (Provisional specs created)</div>
  </div>
</div>

<nav class="toc" aria-label="Table of Contents">
  <h3>Clickable Contents</h3>
  <ol>
    <li><a href="#sec-status">Executive Status Totals &amp; Safety Audit</a></li>
    <li><a href="#sec-arch">Illustrated System Architecture &amp; Tactile Event Flow</a></li>
    <li><a href="#sec-before-after">Before vs After Verified Screenshots (Synthetic Data Only)</a></li>
    <li><a href="#sec-features">Step-by-Step Functionality Guide (My Day, Family Today, Board, Practice, Response, Records)</a></li>
    <li><a href="#sec-guide">First-Run Guide &amp; Role-Based Setup</a></li>
    <li><a href="#sec-patches">Review-Only Patches, Rollback &amp; Next Concrete Action</a></li>
  </ol>
</nav>

<section id="sec-status">
  <h2>1. Executive Status Totals &amp; Safety Audit</h2>
  <div class="stat-row">
    <div class="stat-card"><span class="stat-num">165 / 165</span>Original files untouched (verified via SHA-256)</div>
    <div class="stat-card"><span class="stat-num">57 Passes</span>21 Backend + 17 Web + 11 Web E2E + 8 Rules Emulator</div>
    <div class="stat-card"><span class="stat-num">10 Checks</span>5 Extension Pytest + 4 Vitest + 1 Playwright/Axe PASS</div>
  </div>
  <div class="stat-row">
    <div class="stat-card"><span class="stat-num">6 Screens</span>WCAG 2.2 AA (320px–1440px, 200% zoom, 0 Axe bugs)</div>
    <div class="stat-card stat-alert"><span class="stat-num">1 Missing Project</span>Android Kotlin repo &amp; adb absent (<code>android_provisional/</code>)</div>
    <div class="stat-card"><span class="stat-num">3 Patches</span>Review-only minimal diffs (<code>INTEGRATION PENDING</code>)</div>
  </div>
</section>

<section id="sec-arch">
  <h2>2. Illustrated System Architecture &amp; Tactile Event Flow</h2>
  <div class="svg-wrap">
    <svg viewBox="0 0 840 265" width="100%" role="img" aria-label="Architecture and event flow diagram">
      <rect x="8" y="10" width="224" height="240" rx="10" fill="#F2F8F6" stroke="#102F3D" stroke-width="2"/>
      <text x="18" y="34" font-size="12.5" font-weight="bold" fill="#102F3D">Original System (Read-Only)</text>
      <rect x="18" y="48" width="204" height="44" rx="6" fill="#FFFFFF" stroke="#00695C" stroke-width="1.5"/>
      <text x="26" y="68" font-size="10.5" font-weight="bold" fill="#102F3D">web/ React 19 + Vite</text>
      <text x="26" y="84" font-size="9.5" fill="#2B4C5B">FCM SW + MSW untouched</text>
      <rect x="18" y="102" width="204" height="44" rx="6" fill="#FFFFFF" stroke="#00695C" stroke-width="1.5"/>
      <text x="26" y="122" font-size="10.5" font-weight="bold" fill="#102F3D">backend/ FastAPI + PG/SQLite</text>
      <text x="26" y="138" font-size="9.5" fill="#2B4C5B">Fernet + SHA-256 + NIM AI</text>
      <rect x="18" y="156" width="204" height="36" rx="6" fill="#FFFFFF" stroke="#00695C" stroke-width="1.5"/>
      <text x="26" y="178" font-size="10.5" font-weight="bold" fill="#102F3D">firestore.rules (caresetu-77376)</text>
      <rect x="18" y="200" width="204" height="36" rx="6" fill="#FDECEE" stroke="#B42332" stroke-width="1.5"/>
      <text x="26" y="222" font-size="10.5" font-weight="bold" fill="#B42332">android/ MISSING (Blocked)</text>

      <line x1="238" y1="130" x2="310" y2="130" stroke="#00695C" stroke-width="2.5" stroke-dasharray="5,4"/>
      <text x="274" y="110" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#00695C">Review-Only</text>
      <text x="274" y="122" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#00695C">Patches</text>

      <rect x="316" y="10" width="514" height="240" rx="10" fill="#FFFFFF" stroke="#00695C" stroke-width="2"/>
      <text x="330" y="34" font-size="12.5" font-weight="bold" fill="#00695C">Isolated Extension Sandbox: extension-accessible-care/ (Default OFF)</text>
      <rect x="330" y="48" width="236" height="86" rx="6" fill="#F2F8F6" stroke="#C4D6D2"/>
      <text x="340" y="66" font-size="10.5" font-weight="bold" fill="#102F3D">6 Accessible UI Screens (WCAG AA)</text>
      <text x="340" y="84" font-size="9.5" fill="#2B4C5B">• My Day + A07 Two Elders + Check-in</text>
      <text x="340" y="100" font-size="9.5" fill="#2B4C5B">• Communication Board (A03) + Tactile</text>
      <text x="340" y="116" font-size="9.5" fill="#2B4C5B">• Switch Scanner F8/F9 + 200% Zoom</text>

      <rect x="578" y="48" width="238" height="86" rx="6" fill="#F2F8F6" stroke="#C4D6D2"/>
      <text x="588" y="66" font-size="10.5" font-weight="bold" fill="#102F3D">Python Adapter &amp; Crypto</text>
      <text x="588" y="84" font-size="9.5" fill="#2B4C5B">• 1-Effect Medicine Stock Lock (05/06)</text>
      <text x="588" y="100" font-size="9.5" fill="#2B4C5B">• Invite Race Lock + Caretaker RBAC</text>
      <text x="588" y="116" font-size="9.5" fill="#2B4C5B">• AES-256-GCM + HKDF Backup (V8)</text>

      <rect x="330" y="146" width="486" height="90" rx="6" fill="#E0F2EE" stroke="#00695C"/>
      <text x="340" y="166" font-size="10.5" font-weight="bold" fill="#004D40">A09 Co-Designed Two-Way Tactile Cadences (Tested Safely)</text>
      <text x="340" y="184" font-size="9.5" fill="#102F3D">1 Short Pulse (180ms) = Server recorded | 2 Short Pulses = Caregiver accepted</text>
      <text x="340" y="201" font-size="9.5" fill="#102F3D">1 Long Pulse (650ms) = Help unconfirmed | Staccato Pulse = Delivery failed</text>
      <text x="340" y="219" font-size="9" font-weight="bold" fill="#B42332">Arrival stays a separate human-verified event (sent != accepted != arrived).</text>
    </svg>
  </div>
</section>

<div class="page-break"></div>

<section id="sec-before-after">
  <h2>3. Before vs After Verified Screenshots (Synthetic Data Only)</h2>
  <div class="shot-box">
    <img src="${imgs.off}" alt="Extension Default OFF safe regression view" />
    <div class="shot-cap">Screenshot A (Before / Safe Default OFF): Core CareSetu stays unchanged with all new extension flags OFF by default and easy reactivation control.</div>
  </div>
  <div class="shot-box">
    <img src="${imgs.myDay}" alt="After Accessible My Day elder view with Two Elders binding and urgent SOS" />
    <div class="shot-cap">Screenshot B (After — My Day Screen): Displays Dadaji Arvind Sharma, A07 Two-Elders speaker selector, separated Everyday Help vs Urgent SOS controls, and Single-Switch Scanner bar.</div>
  </div>

  <div class="page-break"></div>

  <div class="shot-box">
    <img src="${imgs.comms}" alt="Communication Board with 8 picture tiles and A09 tactile feedback" />
    <div class="shot-cap">Screenshot C (Communication Board — A03 / A09): 8 large accessible tiles (Water, Food, Toilet, Pain, Change position, Feeling cold, Family, Emergency) + EN/HI/MR speech preview &amp; 1-short-pulse feedback.</div>
  </div>
  <div class="shot-box">
    <img src="${imgs.practice}" alt="Accessibility Profiles and Voice-Guided Practice Mode" />
    <div class="shot-cap">Screenshot D (Accessibility &amp; Practice — A01-A06): Separate receive vs send sensory modes, 5-step guided onboarding, and tactile signal co-design verifier.</div>
  </div>

  <div class="page-break"></div>

  <div class="shot-box">
    <img src="${imgs.family}" alt="Family Today handover view with version locking and pending state" />
    <div class="shot-cap">Screenshot E (Family Today — 02/04/17): Filters by elder/member/time, pending handover preserving original owner (Prajwalit Sharma), and Test Stale 409 button.</div>
  </div>
  <div class="shot-box">
    <img src="${imgs.response}" alt="Emergency Response Timeline with Missed Arrival reopen and Places" />
    <div class="shot-cap">Screenshot F (Response Details — V1/V2/V3): Shows Seen vs I Am Coming vs Missed Arrival follow-up reopening cleanly, plus Nearby Hospitals, Clinics &amp; Pharmacies with error fallbacks.</div>
  </div>

  <div class="page-break"></div>

  <div class="shot-box">
    <img src="${imgs.backup}" alt="Care Records, Devices, and V8 AES-256-GCM isolated backup test area" />
    <div class="shot-cap">Screenshot G (Records, Devices &amp; V8 Backup): Separated Test Area proving AES-256-GCM encryption, SHA-256 digest match, isolated restore verification, and GCM tamper rejection.</div>
  </div>
</section>

<section id="sec-features">
  <h2>4. Step-by-Step Functionality Guide (01–22, A01–A15, V1–V8)</h2>

  <div class="card">
    <h3>Feature Group 1 — My Day, Two Elders in One Room &amp; Daily Check-In (03, 07, A07, V4) <span class="badge">Implemented in Isolation</span></h3>
    <p><strong>Problem &amp; Users:</strong> Older adults need one clear next step, a calm check-in separate from SOS, and unambiguous identity when two elders share a room.</p>
    <p><strong>Web Steps:</strong> Open <em>My Day</em> → confirm speaker profile (Dadaji or Dadi) → review <em>Current Action Now</em> &amp; <em>Next Up</em> → tap <em>I Am Okay</em> for routine check-in or <em>Ask Family for Everyday Help</em> / <em>URGENT SOS EMERGENCY</em>.</p>
    <p><strong>Android Steps:</strong> <span class="badge badge-red">PROVISIONAL</span> Compose <code>MyDay</code> &amp; Check-In notification schedule via WorkManager targeting exact FastAPI routes.</p>
    <p><strong>Failure Recovery &amp; Privacy:</strong> Offline writes queue visibly as pending; uncertain dual-voice speech warns family without changing records or delaying SOS.</p>
  </div>

  <div class="card">
    <h3>Feature Group 2 — Family Today, Invites &amp; Scoped Caretaker Handovers (02, 04, 17, V7) <span class="badge">Web Verified / Android Blocked</span></h3>
    <p><strong>Problem &amp; Users:</strong> Prevents dropped responsibilities during caregiver handoffs, invite-code race bugs, and caretaker over-exposure to medical records.</p>
    <p><strong>Web &amp; Backend Steps:</strong> Owner clicks <em>Offer Handover</em> (passes <code>expectedVersion</code>) → recipient clicks <em>Accept</em> or <em>Decline</em> → original owner remains responsible until acceptance; stale edits return <code>409</code>. Concurrent invite tests yield 1 creation (<code>201</code>) and 1 <code>409</code>.</p>
    <p><strong>Privacy Boundary:</strong> Caretaker login restricts visible data solely to assigned tasks and returns <code>403</code> on medical cards, vitals, and diary.</p>
  </div>

  <div class="card">
    <h3>Feature Group 3 — Communication Board &amp; Accessibility Modes (A01–A06, A09, 13, V6) <span class="badge">Axe WCAG 2.2 AA PASS</span></h3>
    <p><strong>Problem &amp; Users:</strong> Serves blind, deaf, non-speaking, deafblind, tremor-affected, and low-literacy elders across English, Hindi, and Marathi.</p>
    <p><strong>Steps &amp; Recovery:</strong> Choose receive/send modes separately → practice tactile cadences → press large board tiles or switch scan (<code>F8</code>/<code>F9</code>) → edit ordinary requests or tap Emergency directly for SOS. Mic denial and missing voice packs preserve selected language and keep text/tile fallbacks active.</p>
  </div>

  <div class="card">
    <h3>Feature Group 4 — Response Details, Fall Protection &amp; Places (08–11, V1–V3) <span class="badge">Web &amp; API Verified / Hardware Blocked</span></h3>
    <p><strong>Problem &amp; Users:</strong> Prevents equating "Opened Alert" with "Someone Is Coming", keeps the 10-second fall prompt intact, and handles Places quotas gracefully.</p>
    <p><strong>Steps &amp; Recovery:</strong> Caregivers log <em>Seen</em>, <em>Acknowledge</em>, <em>I Am Coming</em>, or <em>Arrived</em>; missed arrival reopens follow-up preserving all responders. Offline emergency panel keeps local alarm and opens user-initiated <code>tel:112</code> / prefilled minimal SMS composer. Places test toggles prove Hospital/Clinic/Pharmacy directory degradation never blocks SOS.</p>
  </div>

  <div class="card">
    <h3>Feature Group 5 — Medicines, Stock, Vitals, Medical Card, Safety Devices, Scam &amp; AES-256 Backup (05, 06, 14, 15, 18, A08, A10–A15, V5, V8) <span class="badge">Pytest &amp; WebCrypto PASS</span></h3>
    <p><strong>Key Guarantees:</strong> (1) Concurrent two-device dose confirmations deduct inventory once; skips deduct zero. (2) <code>[SIMULATED]</code> vitals are excluded from real clinical summaries. (3) Revoking medical card or communication passport consent immediately blocks reads (<code>403</code>); no public medical QR is generated. (4) Paired Bluetooth button simulator enforces a 2500ms tremor guard and explicitly flags lack of cellular modem. (5) OCR drafts require human approval; hospital integration is marked Unavailable. (6) Redacted scam check strips numbers/links without reading SMS inboxes. (7) Separated <code>AES-256-GCM + HKDF-SHA256</code> backup supports key rotation and rejects ciphertext tampering (<code>403</code>).</p>
  </div>
</section>

<section id="sec-guide">
  <h2>5. First-Run Guide &amp; Role-Based Manual Setup</h2>
  <table>
    <thead>
      <tr><th>Role</th><th>Steps in Extension Sandbox (http://localhost:5179)</th><th>Verification Expectation</th></tr>
    </thead>
    <tbody>
      <tr><td><strong>Older Adult</strong></td><td>Click <em>Activate Accessible Care Tools</em> → select <em>Accessibility &amp; Practice</em> → pick receive/send channels &amp; test pulses → use <em>My Day</em> &amp; <em>Communication</em>.</td><td>Large 48px+ touch controls, distinct urgent red SOS, EN/HI/MR preserved cleanly.</td></tr>
      <tr><td><strong>Caregiver</strong></td><td>Select <em>Prajwalit Sharma (caregiver)</em> → test <em>Family Today</em> handovers, invite races, medicine confirmations, medical card revocation, and AES-256 backup.</td><td>Atomic single-stock deduction, tamper/cross-family rejection (<code>403</code>).</td></tr>
      <tr><td><strong>Caretaker</strong></td><td>Select <em>Suresh Verma (caretaker)</em> → view <em>Family Today</em> and <em>Care Records &amp; Devices</em>.</td><td>Sees assigned duties only; receives clear <code>Access Restricted</code> / <code>403</code> on medical data.</td></tr>
    </tbody>
  </table>
</section>

<section id="sec-patches">
  <h2>6. Review-Only Patches, Rollback &amp; Next Concrete Action</h2>
  <p>Zero edits were made to original files. Authorize and test on a branch only when ready:</p>
  <ul>
    <li><code>proposed_patches/01-backend-mount-extension-router.patch</code> — Mounts <code>/api/v1/ext</code> behind <code>APP_ENABLE_ACCESSIBLE_EXTENSION=false</code>.</li>
    <li><code>proposed_patches/02-web-opt-in-route.patch</code> — Adds optional lazy route behind <code>VITE_ENABLE_ACCESSIBLE_EXTENSION=false</code>.</li>
    <li><code>proposed_patches/03-firestore-rules-scoped-caretaker-and-invites.patch</code> — Scopes <code>caretaker</code> rules and locks client writes on <code>invitations/{code}</code>.</li>
  </ul>
  <p><strong>Rollback Plan:</strong> Delete <code>extension-accessible-care/</code>. No core cleanup or reset needed.</p>
  <p><strong>Next Concrete Action:</strong> Supply the missing Kotlin Android repository (<code>android/</code> with <code>google-services.json</code> pointing to <code>caresetu-77376</code>), authorize review patches on a staging branch, and execute physical dual-device Galaxy A35 tests (<code>V1</code> locked screen, <code>09</code> accelerometer fall vs phone drop, TalkBack, and BLE switch hardware).</p>
</section>

</body>
</html>`;

const htmlPath = path.join(OUT_DIR, 'CareSetu_Implementation_Report.html');
const pdfPath = path.join(OUT_DIR, 'CareSetu_Implementation_Report.pdf');
fs.writeFileSync(htmlPath, html, 'utf-8');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`file://${htmlPath.replace(/\\/g, '/')}`, { waitUntil: 'networkidle' });
await page.pdf({
  path: pdfPath,
  format: 'A4',
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: `<div style="font-size:8px;color:#2B4C5B;width:100%;padding:0 14mm;display:flex;justify-content:space-between;"><span>CareSetu · Accessible Extension Implementation Report</span><span>December 27, 2026 · Synthetic Data Only</span></div>`,
  footerTemplate: `<div style="font-size:8px;color:#2B4C5B;width:100%;padding:0 14mm;display:flex;justify-content:space-between;"><span>Original Repository Verified Unmodified (165/165 SHA-256)</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`,
  margin: { top: '18mm', bottom: '18mm', left: '12mm', right: '12mm' },
});
await browser.close();

console.log(`Generated HTML (${fs.statSync(htmlPath).size} bytes) and PDF (${fs.statSync(pdfPath).size} bytes)`);
