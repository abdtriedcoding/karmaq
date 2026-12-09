// Builds ONE self-contained HTML proof page (docs/v2-proof.html) with all
// v2 feature screenshots embedded as base64, in build sequence F1..F6.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const shots = join(root, "docs", "screenshots-v2");
const img = (name) =>
  "data:image/png;base64," + readFileSync(join(shots, name)).toString("base64");
const icon = (name) =>
  "data:image/png;base64," +
  readFileSync(join(root, "public", "icons", name)).toString("base64");

const css = `
:root{--bg:#f4f4f8;--card:#fff;--ink:#17131f;--mut:#5c5570;--indigo:#4b3cc9;--line:#e3e0ee;--ok:#0a7d4f;--okbg:#e7f6ef;--violet:#6d28d9}
*{box-sizing:border-box}body{margin:0;font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--ink)}
.wrap{max-width:980px;margin:0 auto;padding:32px 18px 64px}
header{background:linear-gradient(135deg,#4b3cc9,#6d28d9);color:#fff;border-radius:18px;padding:30px 28px;margin-bottom:22px}
header h1{margin:0 0 6px;font-size:30px}header p{margin:0;opacity:.92}
.stats{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.stat{background:rgba(255,255,255,.16);border-radius:12px;padding:10px 14px;font-size:14px}
.stat b{display:block;font-size:20px}
section{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:24px 24px 18px;margin:22px 0}
.step{display:inline-block;background:var(--indigo);color:#fff;font-weight:700;font-size:12px;letter-spacing:.06em;padding:4px 10px;border-radius:999px}
h2{margin:10px 0 4px;font-size:23px}.sub{color:var(--mut);margin:0 0 12px}
ul{margin:8px 0 14px;padding-left:20px}li{margin:3px 0}
.verify{background:var(--okbg);border:1px solid #bfe6d3;border-radius:10px;padding:10px 14px;font-size:14px;margin:12px 0}
.verify b{color:var(--ok)}code{background:#efedf8;border-radius:5px;padding:1px 5px;font-size:13px}
figure{margin:14px 0 4px}figcaption{font-size:13px;color:var(--mut);margin-top:6px}
img.shot{width:100%;height:auto;border:1px solid var(--line);border-radius:12px;cursor:zoom-in;background:#fff}
img.icon{width:120px;height:120px;border-radius:24px;border:1px solid var(--line)}
.row{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}
.note{background:#fff8e6;border:1px solid #f0dfa8;border-radius:10px;padding:12px 14px;font-size:14px;margin-top:16px}
footer{color:var(--mut);font-size:13px;text-align:center;margin-top:28px}
#lb{position:fixed;inset:0;background:rgba(10,6,24,.92);display:none;align-items:center;justify-content:center;z-index:99;cursor:zoom-out;padding:18px}
#lb img{max-width:100%;max-height:100%;border-radius:10px}
@media(max-width:640px){section{padding:18px 14px}header h1{font-size:24px}}
`;

const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>KarmaQ v2 — Proof of Work (all new features, in sequence)</title>
<style>${css}</style></head><body>
<div class="wrap">
<header>
  <h1>KarmaQ v2 — Proof of Working Features</h1>
  <p>Every feature that was <b>out of scope for v1</b>, built one-by-one in sequence and verified with Playwright + screenshots. Open this single page and scroll top → bottom to confirm each one.</p>
  <div class="stats">
    <div class="stat"><b>6 / 6</b>features built</div>
    <div class="stat"><b>38 passed</b>Playwright (28 v1 + 10 v2)</div>
    <div class="stat"><b>8</b>screenshots below</div>
    <div class="stat"><b>Clean</b>typecheck + lint</div>
  </div>
</header>

<section>
  <span class="step">FEATURE 1 · NESTED THREADS</span>
  <h2>Nested comment threads</h2>
  <p class="sub">Comments on questions <i>and</i> answers, with replies to replies (true nesting, indentation capped for mobile).</p>
  <ul>
    <li>Create / edit / delete your own comments; admins can delete</li>
    <li>Reply to any comment — depth 1, 2, … (screenshot shows edited top comment + nested reply)</li>
    <li>Notifications to question author, answer author, and parent-comment author</li>
    <li>Deleting a question/answer cascades its comments</li>
  </ul>
  <div class="verify">✅ <b>Verified:</b> <code>tests/e2e/07-v2-comments-ai.spec.ts</code> — comment on question → nested reply → reply-to-reply → comment on answer → edit → delete; helper receives “commented on your post” notification; outsider (non-member) blocked. Click screenshot to zoom.</div>
  <figure><img class="shot zoom" src="${img("01-nested-comments.png")}" alt="Nested comment threads on a question and answer">
  <figcaption>Screenshot 1 — Question comments (edited comment + nested reply) and a comment on the answer below.</figcaption></figure>
</section>

<section>
  <span class="step">FEATURE 2 · PUBLIC GROUPS</span>
  <h2>Public groups + Discover</h2>
  <p class="sub">Groups can be private (invite-only, v1 behaviour) or public (discoverable + joinable by any signed-in user, no invite code). Content always stays members-only.</p>
  <ul>
    <li>Visibility chosen at group creation; admins can flip it in Settings</li>
    <li><code>/groups/discover</code> — search public groups, see member/question counts, one-click Join</li>
    <li>Private groups never appear in Discover (asserted in test, incl. seeded private Watson)</li>
  </ul>
  <div class="verify">✅ <b>Verified:</b> <code>tests/e2e/08-v2-public-dm.spec.ts</code> (public groups) — admin creates public + private groups; outsider discovers/joins the public one with no code; settings-flip test also passes.</div>
  <figure><img class="shot zoom" src="${img("02-public-groups-discover.png")}" alt="Discover public groups page with a joined public group">
  <figcaption>Screenshot 2 — Discover page: public group found by search, “Public” + “Joined” badges, Open group button.</figcaption></figure>
</section>

<section>
  <span class="step">FEATURE 3 · CHAT / DMS</span>
  <h2>Direct messages between group members</h2>
  <p class="sub">Members who share a group can DM each other — from the Members list, a member profile, or the Messages inbox.</p>
  <ul>
    <li>Inbox <code>/messages</code> with last-message preview + unread counts; header DM badge</li>
    <li>Thread auto-refreshes (4s poll) — new messages appear live; read receipts (Sent → Read)</li>
    <li>Opening a thread marks messages read; “sent you a message” notification links to the thread</li>
    <li>Users sharing no group cannot see or start a conversation (asserted)</li>
  </ul>
  <div class="verify">✅ <b>Verified:</b> <code>tests/e2e/08-v2-public-dm.spec.ts</code> (chat/DMs) — member DMs helper from Members list → helper sees badge + inbox preview → opens (badge clears) → replies → member receives live in open thread → read receipt flips.</div>
  <figure><img class="shot zoom" src="${img("03-dm-inbox-unread.png")}" alt="DM inbox with unread conversation">
  <figcaption>Screenshot 3 — Helper’s inbox: conversation preview with unread indicator.</figcaption></figure>
  <figure><img class="shot zoom" src="${img("04-dm-thread.png")}" alt="DM thread between member and helper with read receipts">
  <figcaption>Screenshot 4 — The thread itself: both sides, timestamps, “Read” receipts on sent messages.</figcaption></figure>
</section>

<section>
  <span class="step">FEATURE 4 · AI</span>
  <h2>AI summaries + suggested tags</h2>
  <p class="sub">One-click “Generate AI summary” on every question, persisted per question and regenerable as answers change.</p>
  <ul>
    <li>Two engines: built-in <b>offline extractive</b> summarizer (works with zero keys — ranks sentences by question-keyword overlap, upvotes, accepted status), or an <b>LLM</b> via any OpenAI-compatible API when <code>AI_API_KEY</code> is set; UI labels which engine ran</li>
    <li>Suggested tags extracted from the question text, one-click apply (author/admin, max 3)</li>
    <li>Honest labelling: “Draft — verify against the answers below”; works with zero answers too</li>
  </ul>
  <div class="verify">✅ <b>Verified:</b> <code>tests/e2e/07-v2-comments-ai.spec.ts</code> (AI) — summary contains the accepted answer’s key points, mode badge “Extractive · offline · 1 answer”, regenerate + persists after reload, applying suggested tags adds #css to the question; no-answer summary also tested.</div>
  <figure><img class="shot zoom" src="${img("05-ai-summary.png")}" alt="AI summary panel on a solved question with suggested tags applied">
  <figcaption>Screenshot 5 — Solved question with AI summary (key points + trusted accepted answer), tags #css #div #center applied.</figcaption></figure>
</section>

<section>
  <span class="step">FEATURE 5 · PAYMENTS</span>
  <h2>Payments &amp; subscriptions (Free / Pro)</h2>
  <p class="sub"><code>/billing</code> — Free vs Pro ($6/mo). Free creators own up to 3 groups; Pro is unlimited.</p>
  <ul>
    <li>Stripe Checkout (REST, no SDK) when <code>STRIPE_SECRET_KEY</code> + price ID are set; activation via signature-verified webhook <code>/api/stripe/webhook</code> (bad signature → 400, signed <code>checkout.session.completed</code> → Pro + paid payment)</li>
    <li><b>Demo mode without keys</b> (banner in screenshot): records a clearly-labelled demo payment and unlocks Pro — no silent fake charging</li>
    <li>Cancel keeps Pro until period end, then Reactivate; full payment history ledger</li>
  </ul>
  <div class="verify">✅ <b>Verified:</b> <code>tests/e2e/09-v2-billing-pwa.spec.ts</code> (payments) — 4th group blocked on Free (“error=limit”) → demo subscribe → Pro + $6.00 paid/demo payment → 4th group works → cancel → reactivate; webhook signature tests pass against the real endpoint.</div>
  <div class="note">⏸ <b>Update (10 Dec 2026): payments have been DISABLED by owner decision — KarmaQ is now completely free</b> (no group cap, no purchase UI). The Stripe/demo code above remains in the repo behind <code>PAYMENTS_ENABLED=false</code> for future re-enabling. Full handover: <code>docs/PAYMENTS-DISABLED.md</code>. Screenshot 6 below is the historical demo-mode capture.</div>
  <figure><img class="shot zoom" src="${img("06-billing-pro.png")}" alt="Billing page showing Pro plan active and demo payment history">
  <figcaption>Screenshot 6 (historical, demo mode) — Billing page on Pro: plan cards, demo-mode banner, payment history with paid demo payment.</figcaption></figure>
</section>

<section>
  <span class="step">FEATURE 6 · NATIVE APPS → PWA</span>
  <h2>Installable PWA (native-app experience)</h2>
  <p class="sub">A native store binary requires Capacitor + Apple/Google accounts, so v2 ships the installable PWA — KarmaQ installs to the home screen like a native app.</p>
  <ul>
    <li><code>manifest.webmanifest</code>: standalone display, theme color, 192/512/maskable icons (generated app icon below)</li>
    <li>Service worker: caches only static assets — never authenticated pages/APIs; offline fallback page</li>
    <li>Install prompt: Chromium “Install app” button via <code>beforeinstallprompt</code>; iOS Safari gets “Add to Home Screen” guidance (screenshot)</li>
  </ul>
  <div class="verify">✅ <b>Verified:</b> <code>tests/e2e/09-v2-billing-pwa.spec.ts</code> (PWA) — manifest fields/icons served (PNG signatures checked), <code>/sw.js</code> + <code>/offline</code> served, iPhone user-agent sees the install hint; plus <code>scripts/verify-pwa-prod.mjs</code> confirmed the worker is <b>registered and active</b> on production builds.</div>
  <div class="row">
    <figure><img class="icon" src="${icon("icon-512.png")}" alt="KarmaQ app icon"><figcaption>Generated app icon (512)</figcaption></figure>
  </div>
  <figure><img class="shot zoom" src="${img("07-pwa-install-ios.png")}" alt="iOS install hint on My Groups page">
  <figcaption>Screenshot 7 — “Add KarmaQ to your home screen” prompt on iOS Safari.</figcaption></figure>
  <figure><img class="shot zoom" src="${img("08-pwa-offline-page.png")}" alt="Offline fallback page">
  <figcaption>Screenshot 8 — Offline fallback page served by the service worker when there is no network.</figcaption></figure>
</section>

<section>
  <span class="step">FINAL GATE</span>
  <h2>Full-suite result</h2>
  <div class="verify">✅ <b><code>npm run test:e2e</code> → 38 passed</b> (28 pre-existing v1 tests + 10 new v2 tests) on the production build · <code>npm run typecheck</code> clean · <code>npm run lint</code> clean. Specs: <code>01-auth</code> … <code>06-profiles-leaderboard</code> (v1), <code>07-v2-comments-ai</code>, <code>08-v2-public-dm</code>, <code>09-v2-billing-pwa</code> (v2). Full detail: <code>docs/V2-PROGRESS.md</code>.</div>
  <div class="note">⚠️ <b>One deploy step remains (not code):</b> the production Neon schema push could not be run from the build machine (endpoint unreachable from here). The Vercel build command already runs <code>prisma db push</code>, so the next deploy applies the v2 tables/columns automatically. Add <code>STRIPE_*</code> / <code>AI_*</code> env keys (see <code>.env.example</code>) to switch payments from demo mode to live Stripe and AI summaries from offline-extractive to LLM.</div>
</section>

<footer>KarmaQ v2 proof page · generated by <code>scripts/build-v2-proof.mjs</code> · screenshots captured by Playwright during each feature’s verification loop · 9 Dec 2026</footer>
</div>
<div id="lb"><img alt="Zoomed screenshot"></div>
<script>
document.querySelectorAll("img.zoom").forEach(function(el){
  el.addEventListener("click",function(){
    var lb=document.getElementById("lb");
    lb.querySelector("img").src=el.src;
    lb.style.display="flex";
  });
});
document.getElementById("lb").addEventListener("click",function(){this.style.display="none";});
</script>
</body></html>`;

const out = join(root, "docs", "v2-proof.html");
writeFileSync(out, page);
console.log("wrote", out, page.length, "bytes");
