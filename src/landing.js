import { ADDON_NAME, ADDON_VERSION } from "./config.js";
import { loadStats } from "./data.js";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatCount(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat("en-US").format(number);
}

export async function renderLanding(origin) {
  let stats = {};
  try {
    stats = await loadStats();
  } catch (error) {
    console.error("Unable to load stats for landing page", error);
  }

  const manifestUrl = `${origin.replace(/\/+$/, "")}/manifest.json`;
  const installUrl = manifestUrl.replace(/^https?:\/\//, "stremio://");
  const updated = stats.last_updated || stats.generated_at || "";

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>آرا ستريميو | ${escapeHtml(ADDON_NAME)}</title>
  <meta name="description" content="Stremio catalog and metadata addon for Arabic and English movies, series, and programs." />
  <style>
    :root {
      --bg: #0b1020;
      --panel: #141b31;
      --line: #2a3558;
      --text: #f4f1ea;
      --muted: #b7bfd6;
      --accent: #e2b15a;
      --accent-2: #7dd3c7;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Segoe UI", Tahoma, "Noto Naskh Arabic", sans-serif;
      background:
        radial-gradient(circle at top right, rgba(226,177,90,.16), transparent 32%),
        radial-gradient(circle at bottom left, rgba(125,211,199,.12), transparent 28%),
        var(--bg);
      color: var(--text);
      min-height: 100vh;
    }
    main {
      width: min(920px, calc(100% - 32px));
      margin: 0 auto;
      padding: 32px 0 64px;
    }
    header {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      align-items: center;
      margin-bottom: 28px;
    }
    h1 { margin: 0 0 8px; font-size: clamp(2rem, 5vw, 3rem); }
    p { line-height: 1.7; color: var(--muted); }
    .badge {
      display: inline-block;
      border: 1px solid var(--line);
      border-radius: 999px;
      padding: 4px 10px;
      color: var(--accent);
      font-size: .85rem;
    }
    .toggle {
      background: transparent;
      color: var(--text);
      border: 1px solid var(--line);
      border-radius: 999px;
      padding: 8px 14px;
      cursor: pointer;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 12px;
      margin: 24px 0;
    }
    .card, .panel {
      background: color-mix(in srgb, var(--panel) 92%, black);
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 16px;
    }
    .card strong { display: block; font-size: 1.5rem; color: var(--accent-2); }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin: 20px 0; }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      border: 0;
      border-radius: 12px;
      padding: 12px 18px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-primary { background: var(--accent); color: #1a1408; }
    .btn-secondary { background: #223056; color: var(--text); }
    .url-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    input {
      flex: 1 1 280px;
      min-width: 0;
      background: #0d1428;
      color: var(--text);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 12px;
      font: inherit;
    }
    ul { padding-inline-start: 1.2rem; color: var(--muted); }
    footer { margin-top: 28px; color: var(--muted); font-size: .92rem; }
    html[dir="ltr"] ul { padding-inline-start: 1.2rem; }
  </style>
</head>
<body>
  <main>
    <header>
      <div>
        <span class="badge">Stremio Addon · v${escapeHtml(ADDON_VERSION)}</span>
        <h1 data-ar="آرا ستريميو" data-en="${escapeHtml(ADDON_NAME)}">آرا ستريميو</h1>
        <p data-ar="إضافة فهرس وبيانات وصفية للأفلام والمسلسلات والبرامج العربية والإنجليزية. لا تستضيف أي بث فيديو."
           data-en="Catalog and metadata addon for Arabic and English movies, series, and programs. No video streams are hosted.">
          إضافة فهرس وبيانات وصفية للأفلام والمسلسلات والبرامج العربية والإنجليزية. لا تستضيف أي بث فيديو.
        </p>
      </div>
      <button class="toggle" id="langToggle" type="button">English</button>
    </header>

    <section class="grid" aria-label="Catalog counts">
      <div class="card"><span data-ar="العناوين" data-en="Titles">العناوين</span><strong>${formatCount(stats.total_titles)}</strong></div>
      <div class="card"><span data-ar="أفلام" data-en="Movies">أفلام</span><strong>${formatCount(stats.movies)}</strong></div>
      <div class="card"><span data-ar="مسلسلات" data-en="Series">مسلسلات</span><strong>${formatCount(stats.series)}</strong></div>
      <div class="card"><span data-ar="برامج" data-en="Programs">برامج</span><strong>${formatCount(stats.programs)}</strong></div>
      <div class="card"><span data-ar="حلقات" data-en="Episodes">حلقات</span><strong>${formatCount(stats.episodes)}</strong></div>
      <div class="card"><span data-ar="أعمال أصلية" data-en="Originals">أعمال أصلية</span><strong>${formatCount(stats.shahid_originals)}</strong></div>
    </section>

    <section class="panel">
      <h2 data-ar="التثبيت" data-en="Install">التثبيت</h2>
      <div class="actions">
        <a class="btn btn-primary" href="${escapeHtml(installUrl)}" data-ar="تثبيت في Stremio" data-en="Install in Stremio">تثبيت في Stremio</a>
        <a class="btn btn-secondary" href="${escapeHtml(manifestUrl)}">manifest.json</a>
      </div>
      <div class="url-row">
        <input id="manifestUrl" readonly value="${escapeHtml(manifestUrl)}" />
        <button class="btn btn-secondary" id="copyBtn" type="button" data-ar="نسخ الرابط" data-en="Copy URL">نسخ الرابط</button>
      </div>
      <p data-ar="آخر تحديث للفهرس: ${escapeHtml(updated || "غير متاح")}" data-en="Catalog last updated: ${escapeHtml(updated || "unavailable")}">
        آخر تحديث للفهرس: ${escapeHtml(updated || "غير متاح")}
      </p>
    </section>

    <section class="panel" style="margin-top:16px">
      <h2 data-ar="الفهارس" data-en="Catalogs">الفهارس</h2>
      <ul>
        <li data-ar="مسلسلات — بحث، نوع، وترقيم" data-en="Series — search, genre, and pagination">مسلسلات — بحث، نوع، وترقيم</li>
        <li data-ar="أعمال أصلية — بحث وترقيم" data-en="Originals — search and pagination">أعمال أصلية — بحث وترقيم</li>
        <li data-ar="برامج — بحث، نوع، وترقيم" data-en="Programs — search, genre, and pagination">برامج — بحث، نوع، وترقيم</li>
        <li data-ar="أفلام — بحث، نوع، وترقيم" data-en="Movies — search, genre, and pagination">أفلام — بحث، نوع، وترقيم</li>
        <li data-ar="أحدث المسلسلات والأفلام" data-en="Recently added series and movies">أحدث المسلسلات والأفلام</li>
      </ul>
    </section>

    <footer data-ar="إضافة غير رسمية. البيانات والصور مملوكة لأصحابها. الكود برخصة MIT."
            data-en="Unofficial addon. Metadata and artwork belong to their owners. Code is MIT licensed.">
      إضافة غير رسمية. البيانات والصور مملوكة لأصحابها. الكود برخصة MIT.
    </footer>
  </main>
  <script>
    const root = document.documentElement;
    const toggle = document.getElementById("langToggle");
    const copyBtn = document.getElementById("copyBtn");
    const manifestInput = document.getElementById("manifestUrl");
    let lang = "ar";

    function applyLang(next) {
      lang = next;
      root.lang = lang;
      root.dir = lang === "ar" ? "rtl" : "ltr";
      toggle.textContent = lang === "ar" ? "English" : "العربية";
      document.querySelectorAll("[data-ar]").forEach((node) => {
        node.textContent = node.getAttribute(lang === "ar" ? "data-ar" : "data-en");
      });
    }

    toggle.addEventListener("click", () => applyLang(lang === "ar" ? "en" : "ar"));
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(manifestInput.value);
        copyBtn.textContent = lang === "ar" ? "تم النسخ" : "Copied";
        setTimeout(() => {
          copyBtn.textContent = lang === "ar" ? "نسخ الرابط" : "Copy URL";
        }, 1500);
      } catch {
        manifestInput.select();
      }
    });
  </script>
</body>
</html>`;
}
