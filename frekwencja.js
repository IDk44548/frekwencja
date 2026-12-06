/* Frekwencja ZPiT Suszanie — wspólny moduł dla strony frekwencji i kroniki.
   Użycie: wczytaj https://idk44548.github.io/frekwencja/frekwencja.js i wywołaj
           Frekwencja.mount(element)
   Kolory bierze z --fq-* (jeśli są), inaczej z kolorów kroniki (--green, --paper, ...). */
window.Frekwencja = (() => {
  const API = "https://script.google.com/macros/s/AKfycbwOXRa02uQgtUBHbOS53PyoY35du9R74QDKKh159u8rFhBU6L9B2D9GGm276j1p1F9a/exec";
  const PDFMAKE = "https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/pdfmake.min.js";
  const PDFFONTS = "https://cdn.jsdelivr.net/npm/pdfmake@0.2.10/build/vfs_fonts.js";
  const GROUPS = {male: "Chłopcy", female: "Dziewczyny", kapela: "Kapela", mlodziez: "Młodzież"};
  const VIEWS = ["razem", "chlopcy", "dziewczyny", "grupy", "lista"];

  const CSS = `
.fq{--a:var(--fq-accent,var(--green,#2f6b3d));--pp:var(--fq-paper,var(--paper,#fff));--fqi:var(--fq-ink,var(--ink,#1f2a23));--mu:var(--fq-muted,var(--muted,#66715f));--ln:var(--fq-line,var(--line,#e6e0d2));--tr:var(--fq-track,#f1ede3);--ctl:var(--fq-control,var(--paper,#fff));
  --boy:var(--fq-boy,var(--green,#2f6b3d));--girl:var(--fq-girl,#c9564b);--kap:var(--fq-kapela,var(--gold,#c4932f));--mlo:var(--fq-mlodziez,#6f7fa8);color:var(--fqi)}
.fq [hidden]{display:none!important}
.fq button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
.fq-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 4px 14px}
.fq-head h2{margin:0;font-size:var(--fq-title-size,40px);color:var(--fq-title,var(--a));line-height:1}
.fq-actions{display:flex;gap:8px}
.fq .fq-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;background:var(--ctl);border:1px solid var(--ln);font-weight:600;font-size:14px;color:var(--fqi);min-height:38px}
.fq-btn svg{width:17px;height:17px}
.fq .fq-btn.icon{padding:8px 10px}
.fq-btn:disabled{opacity:.6;cursor:default}
.fq-btn.spin svg{animation:fq-spin .8s linear infinite}
@keyframes fq-spin{to{transform:rotate(360deg)}}
.fq-line{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.fq-seg{display:flex;gap:2px;padding:3px;border-radius:999px;background:var(--ctl);border:1px solid var(--ln)}
.fq .fq-seg button{flex:1;padding:7px 13px;border-radius:999px;font-weight:600;font-size:14px;color:var(--mu);white-space:nowrap;transition:background .2s,color .2s}
.fq .fq-seg button[aria-pressed="true"]{background:var(--a);color:#fff}
.fq-tabs{margin-bottom:10px}
.fq-sub{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 4px 10px;min-height:30px}
.fq-legend{display:flex;gap:14px;font-size:13px;color:var(--mu)}
.fq-legend span{display:inline-flex;align-items:center;gap:6px}
.fq-legend i{width:10px;height:10px;border-radius:3px;display:inline-block}
.fq-sort{font-size:13px}
.fq .fq-sort button{padding:4px 10px;font-size:13px}
.fq-sort.off{visibility:hidden}
.fq-list{background:var(--pp);border-radius:var(--fq-radius,var(--radius,16px));box-shadow:var(--fq-shadow,var(--shadow,none));padding:4px 16px}
.fq-row{display:grid;grid-template-columns:1.75rem minmax(0,11rem) 1fr 2.25rem;align-items:center;gap:10px;min-height:42px;border-bottom:1px solid var(--ln)}
.fq-list>.fq-row:last-child,.fq-list>details:last-child{border-bottom:0}
.fq-rank{color:var(--mu);font-size:13px;font-variant-numeric:tabular-nums;text-align:right}
.fq-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fq-track{height:12px;border-radius:2px 4px 4px 2px;overflow:hidden;display:flex;gap:2px}
.fq-track.plain{display:block;background:var(--tr)}
.fq-rest{flex:1;background:var(--tr)}
.fq-bar{height:100%;width:0;border-radius:2px 4px 4px 2px;transition:width .5s cubic-bezier(.2,.8,.2,1);flex:0 1 auto;min-width:0}
.fq-bar.male{background:var(--boy)}.fq-bar.female{background:var(--girl)}.fq-bar.kapela{background:var(--kap)}.fq-bar.mlodziez{background:var(--mlo)}
.fq-count{text-align:right;font-weight:650;font-variant-numeric:tabular-nums}
.fq-list details{border-bottom:1px solid var(--ln)}
.fq-list details>summary{list-style:none;cursor:pointer;border-bottom:0}
.fq-list details>summary::-webkit-details-marker{display:none}
.fq-list details[open]>summary .fq-name{white-space:normal}
.fq-list details[open]>summary{padding:8px 0}
.fq-who{padding:0 0 12px calc(1.75rem + 10px);font-size:14px;color:var(--mu);line-height:1.5}
.fq-who p{margin:0 0 6px}
.fq-who b{color:var(--fqi);font-weight:600}
.fq-skel .fq-track{background:var(--tr)}
.fq-skel .fq-name span{display:inline-block;height:10px;width:70%;background:var(--tr);border-radius:4px}
.fq-msg{padding:28px 0;text-align:center;color:var(--mu)}
.fq-msg .fq-btn{margin-top:12px}
.fq-dialog{border:0;border-radius:18px;padding:22px;width:min(380px,calc(100% - 32px));background:var(--fq-paper,var(--paper,#fff));color:var(--fq-ink,var(--ink,#1f2a23));box-shadow:0 10px 40px rgba(0,0,0,.25)}
.fq-dialog::backdrop{background:rgba(0,0,0,.35)}
.fq-dialog h3{font-size:20px;margin:0 0 12px}
.fq-dialog ul{margin:0 0 18px;padding-left:18px}
.fq-dialog li{margin:4px 0}
.fq-dialog .fq-dactions{display:flex;justify-content:flex-end;gap:8px}
.fq-dialog .fq-btn{display:inline-flex;align-items:center;padding:8px 16px;border-radius:999px;border:1px solid var(--fq-line,var(--line,#e6e0d2));background:transparent;font:inherit;font-weight:600;font-size:14px;color:inherit;cursor:pointer}
.fq-dialog .fq-btn.primary{background:var(--fq-accent,var(--green,#2f6b3d));border-color:transparent;color:#fff}
.fq-dialog .fq-btn:disabled{opacity:.6}
.fq-dialog .fq-err{color:#c0392b;margin:-8px 0 14px}
.fq-dialog .fq-err:empty{display:none}
@media (max-width:480px){
  .fq-head h2{font-size:var(--fq-title-size-m,32px)}
  .fq-long{display:none}
  .fq-row{grid-template-columns:1.5rem minmax(0,8.5rem) 1fr 2rem;gap:8px}
  .fq .fq-seg button{padding:7px 10px;font-size:13.5px}
  .fq-who{padding-left:calc(1.5rem + 8px)}
}
@media (prefers-reduced-motion:reduce){.fq-bar{transition:none}}`;

  const store = {
    get: k => { try { return localStorage.getItem("fq-" + k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem("fq-" + k, v); } catch (e) {} }
  };
  const state = {
    view: VIEWS.includes(store.get("view")) ? store.get("view") : "razem",
    sort: store.get("sort") === "asc" ? "asc" : "desc",
    mode: store.get("mode") === "wystepy" ? "wystepy" : "proby",
    season: store.get("season") || "",
    seasons: null, raw: "", root: null, timer: 0
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  const ones = s => (s || "").split("1").length - 1;
  const byName = (a, b) => a.name.localeCompare(b.name, "pl");
  const isMember = p => p.group === "male" || p.group === "female";
  const q = s => state.root.querySelector(s);
  const qa = s => state.root.querySelectorAll(s);
  const ICON_REFRESH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5"/></svg>`;
  const ICON_DOWN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14"/></svg>`;

  /* ---------- dane ---------- */

  function normSeason(s, updated) {
    const people = (s.people || []).map(p => ({name: p.name.trim(), group: p.group, rs: p.r || "", ps: p.p || "", r: ones(p.r), p: ones(p.p)}));
    people.forEach(p => { p.total = p.r + p.p; });
    return {season: s.season || "", updated, rehearsals: s.rehearsals || [], performances: s.performances || [], people};
  }
  const normalize = d => (d.seasons || [d]).map(s => normSeason(s, d.updated));

  function current() {
    const list = state.seasons || [];
    return list.find(s => s.season === state.season) || list[list.length - 1] || null;
  }

  function withRanks(rows, key) {
    const desc = [...rows].sort((a, b) => b[key] - a[key] || byName(a, b));
    desc.forEach((r, i) => { r.rank = i > 0 && r[key] === desc[i - 1][key] ? desc[i - 1].rank : i + 1; });
    return desc;
  }

  const attendees = (key, i, rows) => rows.filter(p => (p[key] || "")[i] === "1").map(p => p.name).sort((a, b) => a.localeCompare(b, "pl"));

  /* ---------- widok ---------- */

  function shell() {
    return `<section class="fq">
      <div class="fq-head"><h2>Frekwencja</h2>
        <div class="fq-actions">
          <button type="button" class="fq-btn icon" data-fq-refresh aria-label="Odśwież" title="Odśwież">${ICON_REFRESH}</button>
          <button type="button" class="fq-btn" data-fq-export hidden>${ICON_DOWN}<span class="fq-long">Pobierz </span>PDF</button>
        </div>
      </div>
      <div class="fq-line">
        <div class="fq-seg" data-fq-years role="group" aria-label="Rok"></div>
        <div class="fq-seg" data-fq-modes role="group" aria-label="Rodzaj">
          <button type="button" data-fq-mode="proby">Próby</button><button type="button" data-fq-mode="wystepy">Występy</button>
        </div>
      </div>
      <div class="fq-seg fq-tabs" role="group" aria-label="Widok">
        <button type="button" data-fq-view="razem">Razem</button><button type="button" data-fq-view="chlopcy">Chłopcy</button><button type="button" data-fq-view="dziewczyny">Dziewczyny</button><button type="button" data-fq-view="grupy">Grupy</button><button type="button" data-fq-view="lista">Lista</button>
      </div>
      <div class="fq-sub">
        <div class="fq-legend" data-fq-legend><span><i style="background:var(--boy)"></i>Chłopcy</span><span><i style="background:var(--girl)"></i>Dziewczyny</span></div>
        <div class="fq-seg fq-sort" role="group" aria-label="Sortowanie">
          <button type="button" data-fq-sort="desc">Najwięcej</button><button type="button" data-fq-sort="asc">Najmniej</button>
        </div>
      </div>
      <div class="fq-list" data-fq-list></div>
    </section>`;
  }

  function rowsFor(d) {
    const key = state.mode === "wystepy" ? "p" : "r";
    let rows = d.people;
    if (state.view === "chlopcy") rows = rows.filter(p => p.group === "male");
    else if (state.view === "dziewczyny") rows = rows.filter(p => p.group === "female");
    else if (state.view === "grupy") rows = rows.filter(p => !isMember(p)).map(p => ({...p, name: GROUPS[p.group] || p.name}));
    else rows = rows.filter(isMember);
    return rows.map(p => ({name: p.name, group: p.group, count: p[key]}));
  }

  function animate(list) {
    requestAnimationFrame(() => requestAnimationFrame(() => list.querySelectorAll(".fq-bar").forEach(b => { b.style.width = b.dataset.w + "%"; })));
  }

  function render() {
    if (!state.root || !state.root.isConnected) return;
    const d = current();
    const hasPerf = !!(d && d.performances.length), hasReh = !d || d.rehearsals.length > 0;
    if (!hasPerf) state.mode = "proby";
    if (!hasReh && hasPerf) state.mode = "wystepy";
    const perf = state.mode === "wystepy";
    const hasGroups = !!(d && d.people.some(p => !isMember(p)));
    if (perf && state.view === "grupy") state.view = "lista";
    if (!perf && state.view === "lista") state.view = hasGroups ? "grupy" : "razem";
    if (!perf && state.view === "grupy" && !hasGroups) state.view = "razem";

    const years = state.seasons || [];
    q("[data-fq-years]").hidden = years.length < 2;
    q("[data-fq-years]").innerHTML = years.map(s => `<button type="button" data-fq-season="${esc(s.season)}" aria-pressed="${s === d}">${esc(s.season)}</button>`).join("");
    q("[data-fq-modes]").hidden = !(hasPerf && hasReh);
    q("[data-fq-export]").hidden = !d;
    q('[data-fq-view="grupy"]').hidden = perf || !hasGroups;
    q('[data-fq-view="lista"]').hidden = !perf;
    q(".fq-sort").classList.toggle("off", state.view === "lista");
    qa("[data-fq-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.fqMode === state.mode));
    qa("[data-fq-view]").forEach(b => b.setAttribute("aria-pressed", b.dataset.fqView === state.view));
    qa("[data-fq-sort]").forEach(b => b.setAttribute("aria-pressed", b.dataset.fqSort === state.sort));
    q("[data-fq-legend]").style.visibility = state.view === "razem" || state.view === "lista" ? "visible" : "hidden";
    if (!d) return;

    const list = q("[data-fq-list]");
    if (state.view === "lista") return renderEvents(list, d);
    let rows = withRanks(rowsFor(d), "count");
    if (state.sort === "asc") rows = [...rows].sort((a, b) => a.count - b.count || byName(a, b));
    const max = Math.max(1, ...rows.map(r => r.count));
    list.innerHTML = rows.map(r => `<div class="fq-row"><span class="fq-rank">${r.rank}</span><span class="fq-name">${esc(r.name)}</span><div class="fq-track plain"><div class="fq-bar ${r.group}" data-w="${(r.count / max * 100).toFixed(1)}"></div></div><span class="fq-count">${r.count}</span></div>`).join("");
    animate(list);
  }

  // występy po kolei: pasek = chłopcy + dziewczyny, po kliknięciu kto był
  function renderEvents(list, d) {
    const boys = d.people.filter(p => p.group === "male"), girls = d.people.filter(p => p.group === "female");
    const evs = d.performances.map((ev, i) => ({...ev, b: attendees("ps", i, boys), g: attendees("ps", i, girls)}));
    const max = Math.max(1, ...evs.map(e => e.b.length + e.g.length));
    const w = n => (n / max * 100).toFixed(1);
    const open = new Set([...list.querySelectorAll("details[open]")].map(el => el.dataset.fqEv));
    list.innerHTML = evs.map((e, i) => `<details data-fq-ev="${d.season}-${i}"${open.has(`${d.season}-${i}`) ? " open" : ""}>
      <summary class="fq-row"><span class="fq-rank">${i + 1}</span><span class="fq-name">${esc(e.name)}</span>
        <div class="fq-track">${e.b.length ? `<div class="fq-bar male" data-w="${w(e.b.length)}"></div>` : ""}${e.g.length ? `<div class="fq-bar female" data-w="${w(e.g.length)}"></div>` : ""}<div class="fq-rest"></div></div>
        <span class="fq-count">${e.b.length + e.g.length}</span></summary>
      <div class="fq-who">${e.program ? `<p><b>Program:</b> ${esc(e.program)}</p>` : ""}${e.reward ? `<p><b>Dostali:</b> ${esc(e.reward)}</p>` : ""}
        <p><b>Chłopcy (${e.b.length}):</b> ${esc(e.b.join(", ") || "–")}</p><p><b>Dziewczyny (${e.g.length}):</b> ${esc(e.g.join(", ") || "–")}</p></div>
    </details>`).join("");
    animate(list);
  }

  function skeleton() {
    q("[data-fq-list]").innerHTML = Array.from({length: 8}, () => `<div class="fq-row fq-skel"><span class="fq-rank"></span><span class="fq-name"><span></span></span><div class="fq-track plain"></div><span class="fq-count"></span></div>`).join("");
  }

  function error() {
    q("[data-fq-list]").innerHTML = `<div class="fq-msg">Nie udało się wczytać danych.<br><button type="button" class="fq-btn" data-fq-retry>Spróbuj ponownie</button></div>`;
  }

  async function load(fresh) {
    try {
      const res = await fetch(fresh ? API + "?fresh=1" : API, {cache: "no-store"});
      const text = await res.text();
      const data = JSON.parse(text);
      if (!data.ok) throw new Error(data.error);
      const same = text.replace(/"updated":"[^"]*"/, "");
      if (same === state.raw) return;
      state.raw = same;
      state.seasons = normalize(data);
      render();
    } catch (e) {
      console.error(e);
      if (!state.seasons && state.root && state.root.isConnected) error();
    }
  }

  async function refresh() {
    const btn = q("[data-fq-refresh]");
    if (btn.classList.contains("spin")) return;
    btn.classList.add("spin");
    await load(true);
    btn.classList.remove("spin");
  }

  /* ---------- PDF ---------- */

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error("Nie można pobrać " + src));
      document.head.appendChild(s);
    });
  }

  async function ensurePdfMake() {
    if (!window.pdfMake) await loadScript(PDFMAKE);
    if (!window.pdfMake.vfs) await loadScript(PDFFONTS);
  }

  function best(rows, key) {
    if (!rows.length) return {names: ["–"], value: 0};
    const top = Math.max(...rows.map(r => r[key]));
    return {names: rows.filter(r => r[key] === top).sort(byName).map(r => r.name), value: top};
  }

  const pct = (n, of) => of ? Math.round(n / of * 100) + "%" : "–";

  function buildPdf(d) {
    const nR = d.rehearsals.length, nP = d.performances.length;
    const members = d.people.filter(isMember);
    const boys = members.filter(p => p.group === "male"), girls = members.filter(p => p.group === "female");
    const groups = d.people.filter(p => !isMember(p));
    const date = new Date(d.updated || Date.now()).toLocaleDateString("pl-PL");
    const GRAY = "#66715f", GREEN = "#2f6b3d";
    const h1 = text => ({text, style: "h1"});
    const winnerLine = (label, w, extra) => [{text: label, color: GRAY}, {text: [{text: w.names.join(", "), bold: true}, "  " + w.value + (extra || "")]}];
    const overall = best(members, "total");
    const od = members.filter(p => p.total === overall.value).map(p => `próby ${p.r} + występy ${p.p}`);
    const th = (t, i, right) => ({text: t, style: "th", alignment: i >= right ? "right" : "left"});

    const summary = {
      table: {widths: [150, "*"], body: [
        [{text: "Próby", color: GRAY}, String(nR)],
        [{text: "Występy", color: GRAY}, String(nP)],
        winnerLine("Zwycięzca ogólny", overall, od.length === 1 ? `  (${od[0]})` : ""),
        winnerLine("Najwięcej prób", best(members, "r")),
        winnerLine("Najwięcej występów", best(members, "p")),
        winnerLine("Najlepszy z chłopców", best(boys, "total")),
        winnerLine("Najlepsza z dziewczyn", best(girls, "total"))
      ]},
      layout: {hLineWidth: () => 0, vLineWidth: () => 0, paddingTop: () => 3, paddingBottom: () => 3, paddingLeft: () => 0},
      margin: [0, 0, 0, 6]
    };

    const rankTable = rows => ({
      table: {headerRows: 1, widths: [18, "*", 38, 38, 44, 52, 40], body: [
        ["#", "Imię i nazwisko", "Próby", "% prób", "Występy", "% występów", "Razem"].map((t, i) => th(t, i, 2)),
        ...withRanks(rows, "total").map(p => [
          {text: String(p.rank), color: GRAY}, p.name,
          {text: String(p.r), alignment: "right"}, {text: pct(p.r, nR), alignment: "right", color: GRAY},
          {text: String(p.p), alignment: "right"}, {text: pct(p.p, nP), alignment: "right", color: GRAY},
          {text: String(p.total), alignment: "right", bold: true}
        ])
      ]},
      layout: "lightHorizontalLines"
    });

    const groupTable = {
      table: {headerRows: 1, widths: ["*", 60, 60], body: [
        ["Grupa", "Próby", "% prób"].map((t, i) => th(t, i, 1)),
        ...groups.map(g => [GROUPS[g.group] || g.name, {text: String(g.r), alignment: "right"}, {text: pct(g.r, nR), alignment: "right", color: GRAY}])
      ]},
      layout: "lightHorizontalLines"
    };

    const rehearsalTable = {
      table: {headerRows: 1, widths: [18, "*", 55, 65, 45], body: [
        ["#", "Próba", "Chłopcy", "Dziewczyny", "Razem"].map((t, i) => th(t, i, 2)),
        ...d.rehearsals.map((name, i) => {
          const b = attendees("rs", i, boys).length, g = attendees("rs", i, girls).length;
          return [{text: String(i + 1), color: GRAY}, name, {text: String(b), alignment: "right"}, {text: String(g), alignment: "right"}, {text: String(b + g), alignment: "right", bold: true}];
        })
      ]},
      layout: "lightHorizontalLines"
    };

    const performanceBlocks = d.performances.map((ev, i) => {
      const b = attendees("ps", i, boys), g = attendees("ps", i, girls);
      const lines = [{text: [{text: ev.name, bold: true}, {text: `   ${b.length + g.length} os.`, color: GRAY}], fontSize: 10.5}];
      if (ev.program) lines.push({text: [{text: "Program: ", color: GRAY}, ev.program]});
      if (ev.reward) lines.push({text: [{text: "Dostali: ", color: GRAY}, ev.reward]});
      lines.push({text: [{text: `Chłopcy (${b.length}): `, color: GRAY}, b.join(", ") || "–"]});
      lines.push({text: [{text: `Dziewczyny (${g.length}): `, color: GRAY}, g.join(", ") || "–"]});
      return {stack: lines, unbreakable: true, margin: [0, 0, 0, 10]};
    });

    const content = [
      {text: "Frekwencja ZPiT Suszanie" + (d.season ? " " + d.season : ""), style: "title"},
      {text: "Stan na " + date, color: GRAY, margin: [0, 0, 0, 14]},
      h1("Podsumowanie"), summary,
      h1("Ranking ogólny"), rankTable(members),
      h1("Chłopcy"), rankTable(boys),
      h1("Dziewczyny"), rankTable(girls)
    ];
    if (groups.length) content.push(h1("Kapela i Młodzież"), groupTable);
    if (nR) content.push({...h1("Próby"), pageBreak: "before"}, rehearsalTable);
    if (nP) content.push({...h1("Występy"), pageBreak: "before"}, ...performanceBlocks);

    return {
      pageSize: "A4", pageMargins: [40, 40, 40, 48], info: {title: "Frekwencja ZPiT Suszanie " + d.season}, content,
      footer: (page, pages) => ({text: `${page} / ${pages}`, alignment: "center", fontSize: 8, color: GRAY, margin: [0, 16, 0, 0]}),
      styles: {title: {fontSize: 22, bold: true, color: GREEN}, h1: {fontSize: 14, bold: true, color: GREEN, margin: [0, 14, 0, 6]}, th: {bold: true, color: GRAY, fontSize: 8.5}},
      defaultStyle: {fontSize: 9.5, lineHeight: 1.15}
    };
  }

  function dialog() {
    let dlg = document.getElementById("fqDialog");
    if (dlg) return dlg;
    dlg = document.createElement("dialog");
    dlg.id = "fqDialog"; dlg.className = "fq-dialog";
    dlg.innerHTML = `<h3></h3>
      <ul>
        <li>Zwycięzca ogólny i najlepsi w każdej kategorii</li>
        <li>Ranking wszystkich: próby, występy, razem i % frekwencji</li>
        <li>Chłopcy i dziewczyny osobno</li>
        <li>Kapela i Młodzież</li>
        <li>Każda próba: ilu chłopców i dziewczyn</li>
        <li>Każdy występ: kto był, program, co my dostali</li>
      </ul>
      <p class="fq-err"></p>
      <div class="fq-dactions"><button type="button" class="fq-btn" data-x="cancel">Anuluj</button><button type="button" class="fq-btn primary" data-x="go">Pobierz</button></div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('[data-x="cancel"]').onclick = () => dlg.close();
    dlg.querySelector('[data-x="go"]').onclick = async e => {
      const go = e.currentTarget, err = dlg.querySelector(".fq-err"), d = current();
      go.disabled = true; go.textContent = "Przygotowuję…"; err.textContent = "";
      try {
        await ensurePdfMake();
        pdfMake.createPdf(buildPdf(d)).download(`frekwencja-${d.season || new Date().toISOString().slice(0, 10)}.pdf`);
        dlg.close();
      } catch (x) {
        console.error(x);
        err.textContent = "Nie udało się utworzyć pliku. Spróbuj ponownie.";
      } finally {
        go.disabled = false; go.textContent = "Pobierz";
      }
    };
    return dlg;
  }

  /* ---------- wejście ---------- */

  function onClick(e) {
    const t = e.target.closest("button");
    if (!t || !state.root.contains(t)) return;
    const ds = t.dataset;
    if (ds.fqSeason) { state.season = ds.fqSeason; store.set("season", state.season); render(); }
    else if (ds.fqMode) { state.mode = ds.fqMode; store.set("mode", state.mode); render(); }
    else if (ds.fqView) { state.view = ds.fqView; store.set("view", state.view); render(); }
    else if (ds.fqSort) { state.sort = ds.fqSort; store.set("sort", state.sort); render(); }
    else if ("fqRefresh" in ds) refresh();
    else if ("fqExport" in ds) { const dlg = dialog(); dlg.querySelector("h3").textContent = `Eksport do PDF – ${current().season}`; dlg.showModal(); }
    else if ("fqRetry" in ds) { skeleton(); load(); }
  }

  function mount(el) {
    if (!document.getElementById("fqStyle")) {
      const st = document.createElement("style");
      st.id = "fqStyle"; st.textContent = CSS;
      document.head.appendChild(st);
    }
    el.innerHTML = shell();
    state.root = el.querySelector(".fq");
    state.root.addEventListener("click", onClick);
    render();
    if (!state.seasons) skeleton();
    load();
    clearInterval(state.timer);
    state.timer = setInterval(() => { if (state.root && state.root.isConnected) load(); else clearInterval(state.timer); }, 60000);
  }

  document.addEventListener("visibilitychange", () => { if (!document.hidden && state.root && state.root.isConnected) load(); });

  return {mount, state, buildPdf: () => buildPdf(current())};
})();
