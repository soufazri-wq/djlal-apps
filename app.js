"use strict";
const $ = (s, el) => (el || document).querySelector(s);
const app = $("#app");
const state = { q: "", cat: "all", platform: "all", sort: "featured", downloads: {}, total: null };
const VISIBLE = window.PROGRAMS.filter((p) => !p.hidden);

const esc = (s) => String(s == null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmt = (n) => Number(n).toLocaleString("en-US");
const catName = (id) => (window.CATEGORIES.find((c) => c.id === id) || {}).name || id;
const downloadsOf = (p) =>
  p.statsSlug && state.downloads[p.statsSlug] != null ? state.downloads[p.statsSlug]
  : (p.fallbackDownloads != null ? p.fallbackDownloads : null);


// شارة الجديد البرتقالية: الجديد أو المحدّث منذ آخر زيارة، بلا حسابات وبلا خادم.
// لكل برنامج في data.js تاريخا added وupdated؛ عند تحديث برنامج غيّر version
// وupdated معًا فتظهر الشارة تلقائيًا، وفتح تفاصيله يعلّمه مقروءًا.
const SEEN_KEY = "djlal-apps-seen-v1";
const stampOf = (p) => (p.version || "") + "|" + (p.updated || p.added || "");
let seen = (() => {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (raw) return JSON.parse(raw) || {};
  } catch (e) { /* متصفح بلا حفظ: تُعامل كل زيارة كأولى */ }
  // أول زيارة: لا يُغرق الزائر بعدد كل البرامج؛ يُعلَّم الكل مقروءًا إلا
  // أحدث إضافة للموقع (حاسبة الدوال الآن) فتظهر له شارة بعدد واحد.
  const latest = VISIBLE.reduce((m, p) => ((p.added || "") > m ? p.added : m), "");
  const seed = {};
  VISIBLE.forEach((p) => { if (p.added !== latest) seed[p.id] = stampOf(p); });
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(seed)); } catch (e) {}
  return seed;
})();
function saveSeen() { try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) {} }
function unreadKind(p) {
  if (seen[p.id] === undefined) return "جديد";
  if (seen[p.id] !== stampOf(p)) return "محدّث";
  return null;
}
const unreadCount = () => VISIBLE.filter((p) => unreadKind(p)).length;
function markSeen(p) {
  if (seen[p.id] === stampOf(p)) return;
  seen[p.id] = stampOf(p); saveSeen(); updateBadge();
}
function markAllSeen() {
  VISIBLE.forEach((p) => { seen[p.id] = stampOf(p); });
  saveSeen(); updateBadge();
}
const faviconLink = document.querySelector('link[rel="icon"]');
const faviconOrig = faviconLink ? faviconLink.getAttribute("href") : null;
let faviconImg = null;
function updateFavicon(n) {
  if (!faviconLink) return;
  if (!n) { faviconLink.href = faviconOrig; return; }
  const draw = () => {
    const c = document.createElement("canvas"); c.width = c.height = 192;
    const x = c.getContext("2d");
    x.drawImage(faviconImg, 0, 0, 192, 192);
    x.beginPath(); x.arc(146, 46, 42, 0, Math.PI * 2);
    x.fillStyle = "#f97316"; x.fill();
    x.lineWidth = 7; x.strokeStyle = "#081320"; x.stroke();
    x.fillStyle = "#fff"; x.font = "bold 52px sans-serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(String(n), 146, 50);
    faviconLink.href = c.toDataURL("image/png");
  };
  if (faviconImg && faviconImg.complete) draw();
  else { faviconImg = new Image(); faviconImg.onload = draw; faviconImg.src = faviconOrig; }
}
function updateBadge() {
  const n = unreadCount();
  const b = document.getElementById("unreadBadge");
  if (b) {
    b.hidden = !n;
    b.textContent = n ? String(n) : "";
    b.title = n ? n + " جديد أو محدّث لم تره بعد" : "";
  }
  document.title = document.title.replace(/^\(\d+\) /, "");
  if (n) document.title = "(" + n + ") " + document.title;
  updateFavicon(n);
}

function mediaHTML(p, detail) {
  const grad = `background:linear-gradient(150deg,${p.accent}55,${p.accent}18 55%,rgba(255,255,255,.03))`;
  if (!detail && p.hero) {
    return `<div class="card-media hero-img${p.fit === "contain" ? " contain" : ""}${p.tall ? " tall" : ""}" style="${grad}"><img src="${esc(p.hero)}" alt="${esc(p.name)}" loading="lazy">
      ${p.icon && p.fit !== "contain" ? `<img class="mini-icon" src="${esc(p.icon)}" alt="">` : ""}
      <div class="badge-row"><span class="badge">${esc(catName(p.cat))}</span>${unreadKind(p) ? `<span class="badge new">${unreadKind(p)}</span>` : ""}</div></div>`;
  }
  const inner = p.icon
    ? `<img class="app-icon" src="${esc(p.icon)}" alt="أيقونة ${esc(p.name)}" loading="lazy">`
    : `<div class="glyph" style="background:${esc(p.accent)}">${esc(p.glyph || p.name.slice(0, 4))}</div>`;
  return `<div class="card-media" style="${grad}">${inner}
    <div class="badge-row"><span class="badge">${esc(catName(p.cat))}</span>${unreadKind(p) ? `<span class="badge new">${unreadKind(p)}</span>` : ""}
    ${p.badge ? `<span class="badge plain">رواية ${esc(p.badge)}</span>` : ""}</div></div>`;
}

function actionHTML(p) {
  if (p.download) return `<a class="btn gold" href="${esc(p.download)}">⬇ تحميل</a>`;
  if (p.site) return `<a class="btn primary" href="${esc(p.site)}" target="_blank" rel="noopener">${esc(p.siteLabel || "فتح")}</a>`;
  return `<span class="btn disabled">غير منشور للتحميل العام بعد</span>`;
}

function cardHTML(p) {
  const d = downloadsOf(p);
  const meta = [
    p.version ? `<span>النسخة <b>${esc(p.version)}</b></span>` : "",
    p.platforms.map((x) => `<span>${esc(window.PLATFORM_NAMES[x] || x)}</span>`).join(""),
    d != null ? `<span>⬇ <b>${fmt(d)}</b> تحميل</span>` : "",
    p.size ? `<span>${esc(p.size)}</span>` : ""
  ].join("");
  return `<article class="card">${mediaHTML(p)}
    <div class="card-body"><h2>${esc(p.name)}</h2><p class="desc">${esc(p.desc)}</p>
    <div class="meta">${meta}</div>
    <div class="card-actions">${p.readWeb ? `<a class="btn primary read-web" href="${esc(p.readWeb)}" target="_blank" rel="noopener">📖 القراءة المباشرة من الويب</a>` : ""}<a class="btn ghost" href="#/app/${esc(p.id)}">التفاصيل</a>${actionHTML(p)}</div>
    </div></article>`;
}

function filtered() {
  let list = VISIBLE.filter((p) =>
    (state.cat === "all" || p.cat === state.cat) &&
    (state.platform === "all" || p.platforms.includes(state.platform)) &&
    (!state.q || (p.name + " " + p.desc + " " + catName(p.cat)).includes(state.q)));
  if (state.sort === "downloads") list = [...list].sort((a, b) => (downloadsOf(b) || 0) - (downloadsOf(a) || 0));
  if (state.sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "ar"));
  return list;
}

function homeHTML() {
  const published = VISIBLE.filter((p) => p.download).length;
  const total = VISIBLE.reduce((s, p) => s + (downloadsOf(p) || 0), 0);
  return `
  <section class="hero">
    <img class="hero-logo" src="icons/icon-512.png" alt="شعار عزري سفيان" width="132" height="132">
    <h1>موقع <span class="gold">عزري سفيان</span></h1>
    <p>أحد عشر برنامجًا عربيًا مختارًا: المصحف الشريف مع اختبار الحفظ وقراءته المباشرة من الويب، مواقيت الصلاة، صلاتي للأطفال، صانع الشهادات، حروفنا العربية للأطفال، مواقيت المسجد لشاشات التلفزيون، مكتبتي الإسلامية، وخلفياتي، وتعلّم العربية بالمستويات، وحاسبة الدوال، وتعبئة الصك البريدي — كلها في مكان واحد مع التفاصيل وروابط التحميل.</p>
    <div class="hero-actions"><a class="btn telegram-btn" href="https://t.me/azrisoufyane" target="_blank" rel="noopener">✈ قناة تيليغرام — تابع الإصدارات الجديدة</a></div>
    <div class="hero-stats">
      <div class="stat"><b>${fmt(VISIBLE.length)}</b><span>برامج منشورة</span></div>
      <div class="stat"><b id="totalDownloads">${fmt(total)}</b><span>مرة تحميل من GitHub</span></div>
      <div class="stat"><b>${fmt(published)}</b><span>برامج منشورة للتحميل</span></div>
    </div>
  </section>
  <section class="tools" id="programs">
    <div class="search">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>
      <input id="searchInput" type="search" placeholder="ابحث عن برنامج…" value="${esc(state.q)}" aria-label="بحث">
    </div>
    <div class="chips" id="catChips">${window.CATEGORIES.filter((c) => c.id === "all" || VISIBLE.some((p) => p.cat === c.id)).map((c) =>
      `<button type="button" class="chip${state.cat === c.id ? " active" : ""}" data-cat="${c.id}">${c.name}</button>`).join("")}</div>
    <div class="chips platforms" id="platformChips">${window.PLATFORMS.filter((c) => c.id === "all" || VISIBLE.some((p) => p.platforms.includes(c.id))).map((c) =>
      `<button type="button" class="chip${state.platform === c.id ? " active" : ""}" data-platform="${c.id}">${c.name}</button>`).join("")}</div>
  </section>
  <div class="sort-row">
    <span class="count" id="resultCount"></span>
    ${unreadCount() ? `<button type="button" class="mark-all" id="markAllBtn">تعليم الكل كمقروء</button>` : ""}
    <label>الترتيب:
      <select id="sortSelect">
        <option value="featured"${state.sort === "featured" ? " selected" : ""}>المميزة أولًا</option>
        <option value="downloads"${state.sort === "downloads" ? " selected" : ""}>الأكثر تحميلًا</option>
        <option value="name"${state.sort === "name" ? " selected" : ""}>حسب الاسم</option>
      </select>
    </label>
  </div>
  <section class="grid" id="grid"></section>`;
}

function renderGrid() {
  const list = filtered();
  $("#grid").innerHTML = list.length ? list.map(cardHTML).join("")
    : `<div class="empty">لا يوجد برنامج يطابق بحثك.<br>جرّب كلمة أخرى أو اختر «الكل».</div>`;
  $("#resultCount").textContent = `يظهر ${fmt(list.length)} من ${fmt(VISIBLE.length)}`;
}

function renderHome() {
  document.title = "موقع عزري سفيان — برامجه في مكان واحد";
  app.innerHTML = homeHTML();
  renderGrid();
  $("#searchInput").addEventListener("input", (e) => { state.q = e.target.value.trim(); renderGrid(); });
  $("#catChips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]"); if (!b) return;
    state.cat = b.dataset.cat;
    document.querySelectorAll("#catChips .chip").forEach((c) => c.classList.toggle("active", c === b));
    renderGrid();
  });
  $("#platformChips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-platform]"); if (!b) return;
    state.platform = b.dataset.platform;
    document.querySelectorAll("#platformChips .chip").forEach((c) => c.classList.toggle("active", c === b));
    renderGrid();
  });
  $("#sortSelect").addEventListener("change", (e) => { state.sort = e.target.value; renderGrid(); });
  const markAll = $("#markAllBtn");
  if (markAll) markAll.addEventListener("click", () => { markAllSeen(); renderHome(); updateBadge(); });
}

function detailHTML(p) {
  const d = downloadsOf(p);
  const tags = [`<span class="tag gold">${esc(catName(p.cat))}</span>`,
    ...p.platforms.map((x) => `<span class="tag">${esc(window.PLATFORM_NAMES[x] || x)}</span>`),
    p.version ? `<span class="tag">النسخة ${esc(p.version)}</span>` : "",
    d != null ? `<span class="tag">⬇ ${fmt(d)} تحميل</span>` : ""].join("");
  const icon = p.icon
    ? `<img class="app-icon" src="${esc(p.icon)}" alt="أيقونة ${esc(p.name)}">`
    : `<div class="glyph" style="background:${esc(p.accent)}">${esc(p.glyph || "")}</div>`;
  const gallery = (p.gallery && p.gallery.length) ? `
    <div class="gallery">
      <div class="gallery-main"><img id="galleryMain" src="${esc(p.gallery[0])}" alt="${esc(p.name)}"></div>
      ${p.gallery.length > 1 ? `<div class="gallery-thumbs">${p.gallery.map((g, i) =>
        `<button type="button" class="${i === 0 ? "active" : ""}" data-src="${esc(g)}"><img src="${esc(g)}" alt=""></button>`).join("")}</div>` : ""}
    </div>` : "";
  const actions = [
    p.readWeb ? `<a class="btn primary" href="${esc(p.readWeb)}" target="_blank" rel="noopener">📖 القراءة المباشرة من الويب</a>` : "",
    p.download ? `<a class="btn gold" href="${esc(p.download)}">⬇ تحميل البرنامج</a>` : "",
    p.site ? `<a class="btn ${p.readWeb ? "ghost" : "primary"}" href="${esc(p.site)}" target="_blank" rel="noopener">${esc(p.siteLabel || "فتح الموقع")}</a>` : "",
    p.repo ? `<a class="btn ghost" href="${esc(p.repo)}" target="_blank" rel="noopener">صفحة البرنامج على GitHub</a>` : "",
    `<button type="button" class="btn ghost" id="shareBtn">مشاركة</button>`
  ].join("");
  const info = [
    ["التصنيف", catName(p.cat)],
    ["المنصة", p.platforms.map((x) => window.PLATFORM_NAMES[x] || x).join(" + ")],
    p.version ? ["أحدث نسخة", p.version] : null,
    p.size ? ["الحجم", p.size] : null,
    d != null ? ["مرات التحميل", fmt(d)] : null,
    ["حالة النشر", p.download ? "منشور للتحميل العام" : p.site ? "متاح على الويب" : "غير منشور للتحميل العام بعد"]
  ].filter(Boolean).map(([k, v]) =>
    `<div class="info-cell"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("");
  const related = VISIBLE.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 3);
  return `<div class="detail">
    <button type="button" class="back-btn" id="backBtn">→ رجوع إلى كل البرامج</button>
    <div class="detail-head">${icon}<div><h1>${esc(p.name)}</h1><p class="desc">${esc(p.desc)}</p>
      <div class="detail-tags">${tags}</div></div></div>
    ${!p.download && !p.site ? `<div class="not-published">هذا البرنامج غير منشور للتحميل العام بعد، وهذه صفحته للتعريف به. إن أردت نشره لاحقًا فسيظهر زر التحميل هنا.</div>` : ""}
    <div class="detail-actions">${actions}</div>
    ${gallery}
    <section class="section"><h2>عن البرنامج</h2><p>${esc(p.long)}</p></section>
    <section class="section"><h2>المزايا</h2><ul class="features">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>
    <section class="section"><h2>طريقة الاستعمال باختصار</h2>
      <ol class="steps">${p.usage.map((u) => `<li>${esc(u)}</li>`).join("")}</ol></section>
    <section class="section"><h2>معلومات البرنامج</h2><div class="info-grid">${info}</div>
      ${p.requirements ? `<p style="margin-top:14px">${esc(p.requirements)}</p>` : ""}</section>
    ${related.length ? `<section class="section related"><h2>برامج قريبة</h2>
      <div class="grid">${related.map(cardHTML).join("")}</div></section>` : ""}
  </div>`;
}

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 3200);
}

function renderDetail(p) {
  document.title = `${p.name} — موقع عزري سفيان`;
  markSeen(p);
  app.innerHTML = detailHTML(p);
  window.scrollTo({ top: 0 });
  $("#backBtn").addEventListener("click", () => {
    if (history.length > 1) history.back(); else location.hash = "#/";
  });
  const thumbs = $(".gallery-thumbs");
  if (thumbs) thumbs.addEventListener("click", (e) => {
    const b = e.target.closest("[data-src]"); if (!b) return;
    $("#galleryMain").src = b.dataset.src;
    thumbs.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
  });
  $("#shareBtn").addEventListener("click", async () => {
    const url = location.href;
    try {
      if (navigator.share) { await navigator.share({ title: p.name + " — موقع عزري سفيان", text: p.desc, url }); return; }
      throw 0;
    } catch (e) {
      try { await navigator.clipboard.writeText(url); toast("نُسخ رابط البرنامج، الصقه أين تريد"); }
      catch (_) { toast(url); }
    }
  });
}

function route() {
  const m = location.hash.match(/^#\/app\/([\w-]+)/);
  if (m) {
    const p = VISIBLE.find((x) => x.id === m[1]);
    if (p) { renderDetail(p); updateBadge(); return; }
  }
  const keepY = window.scrollY;
  renderHome();
  updateBadge();
  if (location.hash === "#/" || location.hash === "") window.scrollTo({ top: 0 });
  else window.scrollTo({ top: keepY });
}
window.addEventListener("hashchange", route);
document.querySelector("[data-scroll]").addEventListener("click", () => {
  setTimeout(() => { const el = $("#programs"); if (el) el.scrollIntoView({ behavior: "smooth" }); }, 60);
});
route();

// أعداد التحميل الحية من ملف التجميع، مع بقاء الأعداد الاحتياطية عند تعذر الجلب
fetch(window.STATS_URL, { cache: "no-cache" })
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((data) => {
    (data.repos || []).forEach((r) => { state.downloads[r.slug] = r.total; });
    if (typeof data.grandTotal === "number") state.total = data.grandTotal;
    route();
  })
  .catch(() => { /* تبقى الأعداد الاحتياطية المكتوبة في data.js */ });

// زر تثبيت الموقع PWA
let installPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); installPrompt = e; $("#installBtn").hidden = false;
});
$("#installBtn").addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null; $("#installBtn").hidden = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
