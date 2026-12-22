(function () {
  const A = ASSOCIATION, DUES = A.duesAmount;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => Number(n || 0).toLocaleString("en-GH", { maximumFractionDigits: 2 });
  const yearOf = (d) => Number(String(d).slice(0, 4));
  const fmtDate = (d) => { const t = new Date(d); return isNaN(t) ? esc(d) : t.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };

  const thisYear = new Date().getFullYear();
  const defaultYear = Math.max(thisYear, A.duesStartYear);
  const years = []; for (let y = A.duesStartYear; y <= defaultYear; y++) years.push(y);

  const paidIn = (m, y) => Number((m.paid || {})[y] || 0);
  const statusOf = (m, y) => { const p = paidIn(m, y); return p >= DUES ? "paid" : p > 0 ? "part" : "unpaid"; };
  const statusLabel = { paid: "Paid", part: "Part paid", unpaid: "Not paid" };
  const duesStarted = (y) => thisYear >= y;
  const pill = (st, y) => (st === "unpaid" && !duesStarted(y)) ? `<span class="pill p-na">Not yet due</span>` : `<span class="pill p-${st}">${statusLabel[st]}</span>`;

  function yearSummary(y) {
    const expected = MEMBERS.length * DUES;
    const collected = MEMBERS.reduce((s, m) => s + paidIn(m, y), 0);
    const paidCount = MEMBERS.filter((m) => statusOf(m, y) === "paid").length;
    const partCount = MEMBERS.filter((m) => statusOf(m, y) === "part").length;
    const spent = EXPENSES.filter((e) => yearOf(e.date) === y).reduce((s, e) => s + Number(e.amount), 0);
    const other = OTHER_INCOME.filter((e) => yearOf(e.date) === y).reduce((s, e) => s + Number(e.amount), 0);
    return { expected, collected, outstanding: Math.max(0, expected - collected), paidCount, partCount, unpaidCount: MEMBERS.length - paidCount - partCount, spent, other };
  }
  function balanceToDate() {
    const dues = MEMBERS.reduce((s, m) => s + Object.values(m.paid || {}).reduce((a, b) => a + Number(b), 0), 0);
    const other = OTHER_INCOME.reduce((s, e) => s + Number(e.amount), 0);
    const spent = EXPENSES.reduce((s, e) => s + Number(e.amount), 0);
    return { income: dues + other, spent, balance: dues + other - spent };
  }
  const spentOn = (name) => EXPENSES.filter((e) => e.project === name).reduce((s, e) => s + Number(e.amount), 0);
  const stat = (k, v, s) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ""}</div>`;
  const bar = (pct) => `<div class="bar"><i style="width:${Math.min(100, Math.max(0, pct)).toFixed(1)}%"></i></div>`;

  // Phone layout: ?layout=a|b|c overrides the default in data.js
  const lay = (new URLSearchParams(location.search).get("layout") || (typeof PHONE_LAYOUT !== "undefined" ? PHONE_LAYOUT : "")).toLowerCase();
  if (["a", "b", "c"].includes(lay)) document.body.classList.add("layout-" + lay);
  $("menuBtn").addEventListener("click", () => { const o = document.body.classList.toggle("menu-open"); $("menuBtn").setAttribute("aria-expanded", o); });

  // Admin unlock: phone numbers are encrypted in private.js and decrypted only in the browser.
  let PRIVATE = null; // { pid: {phone, whatsapp_name} }
  const unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  async function decryptPrivate(pass) {
    const E = PRIVATE_ENC, enc = new TextEncoder();
    const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb64(E.salt), iterations: E.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(E.iv) }, key, unb64(E.data));
    const map = {}; JSON.parse(new TextDecoder().decode(plain)).forEach((r) => (r.config ? (map.config = r) : (map[r.pid ? "pid:" + r.pid : "name:" + r.name] = r)));
    return map;
  }
  const privOf = (m) => (PRIVATE && PRIVATE[m.pid ? "pid:" + m.pid : "name:" + m.name]) || {};
  const phoneOf = (m) => privOf(m).phone || "";
  async function unlock(pass, quiet) {
    try {
      PRIVATE = await decryptPrivate(pass);
      sessionStorage.setItem("konleraAdmin", pass);
      renderAll();
    } catch (e) {
      PRIVATE = null; sessionStorage.removeItem("konleraAdmin");
      if (!quiet) { $("adminErr").textContent = "That passphrase is not right."; $("adminErr").hidden = false; }
    }
  }
  $("adminForm").addEventListener("submit", async (e) => {
    e.preventDefault(); $("adminErr").hidden = true; $("adminBtn").disabled = true; $("adminBtn").textContent = "Unlocking…";
    await unlock($("adminPass").value);
    $("adminBtn").disabled = false; $("adminBtn").textContent = "Unlock"; $("adminPass").value = "";
  });
  $("adminLock").addEventListener("click", () => { PRIVATE = null; sessionStorage.removeItem("konleraAdmin"); renderAll(); });
  let adminFilter = "owing";
  const reminderText = (m, y) => {
    const owe = Math.max(0, DUES - paidIn(m, y));
    const hello = m.pid ? "Hello neighbour" : `Hello ${m.name}`;
    return `${hello}, this is a friendly reminder from ${A.short} (${A.name}). ` +
      (paidIn(m, y) > 0 ? `You have paid GH₵ ${money(paidIn(m, y))} of your ${y} annual dues, so GH₵ ${money(owe)} is still unpaid. ` : `Your ${y} annual dues of GH₵ ${money(DUES)} are still unpaid. `) +
      `You can pay part or full to ${A.payTo || (PRIVATE && PRIVATE.config && PRIVATE.config.payTo) || "the Treasurer"}. You can also check the dues list at https://preps233.com/konlera/#finance. Thank you!`;
  };
  const groupText = (y) => {
    const owing = MEMBERS.filter((m) => statusOf(m, y) !== "paid").length;
    return `${A.short} dues reminder: the ${y} annual dues are GH₵ ${money(DUES)} per member${A.duesDeadline ? ", due by " + A.duesDeadline : ""}. ` +
      `${MEMBERS.length - owing} of ${MEMBERS.length} members have paid so far. See who has paid and how the money is used: https://preps233.com/konlera/#finance. Thank you!`;
  };
  function renderAdmin() {
    $("adminLocked").hidden = !!PRIVATE; $("adminOpen").hidden = !PRIVATE;
    $("adminLink").textContent = PRIVATE ? "Admin (unlocked)" : "Admin";
    if (!PRIVATE) { $("adminBody").innerHTML = ""; return; }
    const y = defaultYear;
    const list = MEMBERS.filter((m) => adminFilter === "all" || statusOf(m, y) !== "paid");
    $("adminCount").textContent = `${MEMBERS.filter((m) => statusOf(m, y) !== "paid").length} still owing, ${MEMBERS.filter((m) => !phoneOf(m)).length} without a number`;
    $("adminBody").innerHTML = list.map((m) => {
      const r = privOf(m), st = statusOf(m, y), digits = String(r.phone || "").replace(/\D/g, "");
      const remind = digits && st !== "paid" ? `<a class="pill p-paid" target="_blank" rel="noopener" href="https://wa.me/${digits}?text=${encodeURIComponent(reminderText(m, y))}">Send reminder</a>` : "";
      return `<tr><td data-l="Member" class="nm-cell">${esc(m.name)}${r.whatsapp_name ? `<span class="ph">WhatsApp: ${esc(r.whatsapp_name)}</span>` : ""}</td><td data-l="Phone">${digits ? `<a href="tel:+${digits}">${esc(r.phone)}</a>` : "–"}</td><td data-l="Dues">${pill(st, y)}</td><td data-l="Remind">${remind}</td></tr>`;
    }).join("") || `<tr><td class="empty" colspan="4">Everyone has paid.</td></tr>`;
  }
  $("adminFilter").addEventListener("click", (e) => {
    const f = e.target.dataset.f; if (!f) return; adminFilter = f;
    document.querySelectorAll("#adminFilter button").forEach((b) => b.classList.toggle("on", b.dataset.f === f));
    renderAdmin();
  });
  const namesText = (y) => {
    const owing = MEMBERS.filter((m) => statusOf(m, y) !== "paid" && !m.pid);
    const unnamed = MEMBERS.filter((m) => statusOf(m, y) !== "paid" && m.pid).length;
    return groupText(y) + `\n\nStill to pay for ${y}:\n` + owing.map((m, i) => `${i + 1}. ${m.name}`).join("\n") + (unnamed ? `\n…and ${unnamed} member(s) listed by number only.` : "") +
      `\n\nPay part or full to ${A.payTo || (PRIVATE && PRIVATE.config && PRIVATE.config.payTo) || "the Treasurer"}.`;
  };
  const copyBtn = (id, label, fn) => $(id).addEventListener("click", async () => {
    const t = fn(defaultYear);
    try { await navigator.clipboard.writeText(t); $(id).textContent = "Copied. Paste it in the WhatsApp group"; }
    catch { window.prompt("Copy this message:", t); }
    setTimeout(() => ($(id).textContent = label), 3000);
  });
  copyBtn("copyGroup", "Copy group reminder", groupText);
  copyBtn("copyNames", "Copy group reminder with names", namesText);

  // Static bits
  $("sample").hidden = !SAMPLE_DATA;
  if (typeof SAMPLE_NOTICE !== "undefined" && SAMPLE_NOTICE) $("sample").textContent = SAMPLE_NOTICE;
  $("duesAmt").textContent = money(DUES);
  $("duesNote").textContent = `Starting ${A.duesStartYear}. Every member pays GH₵ ${money(DUES)} each year` + (A.duesDeadline ? `, due by ${A.duesDeadline}.` : ".") + (A.payTo ? ` Pay part or full to ${A.payTo}.` : "");
  document.querySelectorAll(".yr").forEach((e) => (e.textContent = defaultYear));
  $("foot").innerHTML = `${esc(A.name)} (${esc(A.short)}) · ${esc(A.location)}` + (A.contact ? ` · ${esc(A.contact)}` : "") + ` · Last updated ${esc(A.lastUpdated)}`;

  // Dashboard
  function renderOverview() {
    const y = defaultYear, s = yearSummary(y), b = balanceToDate();
    const active = PROJECTS.filter((p) => p.status === "Ongoing").length;
    $("stats").innerHTML =
      stat("Members", MEMBERS.length, `${EXECUTIVES.length} executives`) +
      stat(`Dues collected ${y}`, "GH₵ " + money(s.collected), `of GH₵ ${money(s.expected)} expected`) +
      stat("Money spent to date", "GH₵ " + money(b.spent), `on ${new Set(EXPENSES.map((e) => e.project)).size} project(s)`) +
      stat("Balance in hand", "GH₵ " + money(b.balance), "income less spending") +
      stat("Projects", PROJECTS.length, `${active} ongoing`);
    $("ovProjects").innerHTML = PROJECTS.length ? PROJECTS.map((p) =>
      `<div class="row"><span><b>${esc(p.name)}</b></span><span class="pill p-${esc(p.status)}">${esc(p.status)}</span></div>`).join("")
      : `<p class="s">No projects yet.</p>`;
    const pct = s.expected ? (s.collected / s.expected) * 100 : 0;
    $("ovDues").innerHTML = (duesStarted(y) ? "" : `<p class="s" style="margin:0 0 6px;color:var(--muted)">Dues collection starts in January ${y}.</p>`) +
      `<div style="font:800 24px Bricolage Grotesque,Figtree,sans-serif">${pct.toFixed(0)}% collected</div>${bar(pct)}
       <div class="legend"><span><b>${s.paidCount}</b> paid</span><span><b>${s.partCount}</b> part paid</span><span><b>${s.unpaidCount}</b> not paid</span></div>`;
  }

  // Members
  function renderMembers() {
    const q = $("memSearch").value.trim().toLowerCase();
    const list = MEMBERS.map((m, i) => ({ m, i })).filter(({ m }) => !q || (m.name + " " + (m.house || "")).toLowerCase().includes(q));
    $("memCount").textContent = `(${MEMBERS.length})`;
    $("memBody").innerHTML = list.length ? list.map(({ m, i }) => {
      const st = statusOf(m, defaultYear);
      return `<tr><td data-l="#">${i + 1}</td><td data-l="Name" class="nm-cell">${esc(m.name)}${phoneOf(m) ? `<span class="ph">${esc(phoneOf(m))}</span>` : ""}</td><td data-l="House">${esc(m.house) || "–"}</td><td data-l="Dues">${pill(st, defaultYear)}</td></tr>`;
    }).join("") : `<tr><td class="empty" colspan="4">No member matches “${esc(q)}”.</td></tr>`;
  }
  $("memSearch").addEventListener("input", renderMembers);

  // Executives
  function renderExecs() {
    const initials = (n) => String(n).split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
    $("execGrid").innerHTML = EXECUTIVES.map((e) =>
      `<div class="exec"><div class="av">${esc(initials(e.name))}</div><div><div class="role">${esc(e.role)}</div><div class="nm">${esc(e.name)}</div>${e.phone ? `<div class="s">${esc(e.phone)}</div>` : ""}</div></div>`).join("");
  }

  // Projects
  function renderProjects() {
    $("projGrid").innerHTML = PROJECTS.map((p) => {
      const sp = spentOn(p.name), pct = p.budget ? (sp / p.budget) * 100 : 0;
      return `<div class="proj"><div style="display:flex;justify-content:space-between;gap:8px;align-items:start"><h3>${esc(p.name)}</h3><span class="pill p-${esc(p.status)}">${esc(p.status)}</span></div>
        <p>${esc(p.description)}</p>${bar(pct)}
        <div class="meta"><span>Spent GH₵ ${money(sp)}</span><span>Budget GH₵ ${money(p.budget)}</span></div>
        ${p.start ? `<div class="meta" style="margin-top:4px"><span>Start: ${esc(p.start)}</span></div>` : ""}</div>`;
    }).join("");
  }

  // Finance
  let filter = "all";
  $("yearSel").innerHTML = years.map((y) => `<option ${y === defaultYear ? "selected" : ""}>${y}</option>`).join("");
  $("yearSel").addEventListener("change", renderFinance);
  $("payFilter").addEventListener("click", (e) => {
    const f = e.target.dataset.f; if (!f) return;
    filter = f;
    document.querySelectorAll("#payFilter button").forEach((b) => b.classList.toggle("on", b.dataset.f === f));
    renderFinance();
  });

  function renderFinance() {
    const y = Number($("yearSel").value), s = yearSummary(y), b = balanceToDate();
    $("finStats").innerHTML =
      stat(`Expected dues ${y}`, "GH₵ " + money(s.expected), `${MEMBERS.length} members × GH₵ ${money(DUES)}`) +
      stat(`Collected ${y}`, "GH₵ " + money(s.collected), `${s.paidCount} paid in full, ${s.partCount} part paid`) +
      stat(`Still owing ${y}`, "GH₵ " + money(s.outstanding), `${s.unpaidCount + s.partCount} member(s)`) +
      stat(`Amount used ${y}`, "GH₵ " + money(s.spent), s.other ? `Other income GH₵ ${money(s.other)}` : "") +
      stat("Amount remaining", "GH₵ " + money(b.balance), `Total received GH₵ ${money(b.income)}, used GH₵ ${money(b.spent)}`);

    const rows = MEMBERS.filter((m) => filter === "all" || statusOf(m, y) === filter);
    $("payBody").innerHTML = rows.length ? rows.map((m) => {
      const p = paidIn(m, y), st = statusOf(m, y);
      return `<tr><td data-l="Name" class="nm-cell">${esc(m.name)}</td><td data-l="House">${esc(m.house) || "–"}</td><td data-l="Paid" class="r">${money(p)}</td><td data-l="Owing" class="r">${money(Math.max(0, DUES - p))}</td><td data-l="Status">${pill(st, y)}</td></tr>`;
    }).join("") : `<tr><td class="empty" colspan="5">No members in this list.</td></tr>`;

    const names = [...new Set([...PROJECTS.map((p) => p.name), ...EXPENSES.map((e) => e.project)])];
    $("useBody").innerHTML = names.map((n) => {
      const p = PROJECTS.find((x) => x.name === n) || {}, sp = spentOn(n), pct = p.budget ? (sp / p.budget) * 100 : 0;
      return `<tr><td data-l="Project" class="nm-cell">${esc(n)}</td><td data-l="Budget" class="r">${p.budget ? money(p.budget) : "–"}</td><td data-l="Spent" class="r">${money(sp)}</td><td data-l="Used">${p.budget ? bar(pct) : ""}</td></tr>`;
    }).join("") || `<tr><td class="empty" colspan="4">No projects yet.</td></tr>`;

    const ex = EXPENSES.filter((e) => yearOf(e.date) === y).sort((a, b) => String(a.date).localeCompare(b.date));
    $("expBody").innerHTML = ex.length ? ex.map((e) =>
      `<tr><td data-l="Date">${fmtDate(e.date)}</td><td data-l="Project" class="nm-cell">${esc(e.project)}</td><td data-l="Description">${esc(e.description)}</td><td data-l="Amount" class="r">${money(e.amount)}</td></tr>`).join("") +
      `<tr class="tot"><td colspan="3" data-l=""><b>Total</b></td><td data-l="Total" class="r"><b>${money(s.spent)}</b></td></tr>`
      : `<tr><td class="empty" colspan="4">No spending recorded for ${y}.</td></tr>`;

    const oi = OTHER_INCOME.filter((e) => yearOf(e.date) === y);
    $("otherIncome").innerHTML = oi.length ? `<h3>Other income</h3><div class="table-wrap"><table><thead><tr><th>Date</th><th>Source</th><th class="r">Amount (GH₵)</th></tr></thead><tbody>` +
      oi.map((e) => `<tr><td>${fmtDate(e.date)}</td><td>${esc(e.source)}</td><td class="r">${money(e.amount)}</td></tr>`).join("") + `</tbody></table></div>` : "";
  }

  // Tabs
  const views = ["overview", "members", "executives", "projects", "finance", "admin"];
  function show() {
    const v = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : "overview";
    views.forEach((id) => ($("v-" + id).hidden = id !== v));
    document.body.classList.remove("menu-open");
    document.querySelectorAll("#tabs a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + v));
  }
  window.addEventListener("hashchange", () => { show(); window.scrollTo({ top: 0 }); });

  function renderAll() { renderOverview(); renderMembers(); renderExecs(); renderProjects(); renderFinance(); renderAdmin(); }
  renderAll(); show();
  const saved = sessionStorage.getItem("konleraAdmin");
  if (saved && typeof PRIVATE_ENC !== "undefined") unlock(saved, true);
})();
