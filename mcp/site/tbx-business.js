/* PromptCraft Toolbox: business documents & file tools (our own code).
   Libraries (lazy, already in vendor/tbx): JSZip (MIT) for ZIP tools, qrcode-generator (MIT) for the
   business-card vCard QR. MD5 and CRC32 are implemented here; SHA-* use the browser's WebCrypto.
   Everything runs locally; nothing is uploaded. */
(() => {
  const { cat, add, U } = window.TBX;
  const tr = U.tr, esc = U.esc;
  const N = (k, l, v, min, max, step) => ({ k, t: 'n', l, v, min, max, step });
  const S = (k, l, o, v) => ({ k, t: 'sel', l, o, v: v ?? (Array.isArray(o[0]) ? o[0][0] : o[0]) });
  const C = (k, l, v = false) => ({ k, t: 'chk', l, v });
  const I = (k, l, v = '', ph) => ({ k, t: 's', l, v, ph });
  const A = (k, l, v = '', h) => ({ k, t: 'a', l, v, h });
  const RG = (k, l, v, min, max, step) => ({ k, t: 'range', l, v, min, max, step });
  const R = (...f) => ({ t: 'row', f });
  const FL = (k, l, multi = false, accept) => ({ k, t: 'file', l, multi, accept });

  cat('business', '💼', ['ბიზნესი და დოკუმენტები', 'Business & documents'], 19);
  cat('files', '🗂', ['ფაილები', 'Files'], 32);

  /* ---------------- shared CSS for the tool UIs ---------------- */
  const CSS = `
.bz{display:grid;grid-template-columns:minmax(280px,440px) minmax(0,1fr);gap:18px;align-items:start}
@media(max-width:1000px){.bz{grid-template-columns:minmax(0,1fr)}}
@media(min-width:1001px){.bz-pv{position:sticky;top:90px}}
.bz details{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:0 0 10px}
.bz summary{cursor:pointer;font-weight:600;font-size:13.5px;color:var(--text)}
.bz details[open] summary{margin-bottom:10px}
.bz-it{display:grid;gap:5px;align-items:center;padding:5px 0;border-bottom:1px dashed var(--line)}
.bz-it input{min-width:0;width:100%;box-sizing:border-box;padding:7px 7px;border-radius:8px;border:1px solid var(--line-2);background:var(--bg-2);color:var(--text);font:13px var(--sans)}
.bz-it input:focus{outline:none;border-color:var(--accent)}
.bz-it .x{border:0;background:none;color:var(--muted);cursor:pointer;font-size:14px;padding:0}
.bz-ih{font-size:11px;color:var(--muted);border:0}
@media(max-width:560px){.bz-it{grid-template-columns:1fr 1fr 24px!important}.bz-it .w2{grid-column:1/3}.bz-ih{display:none}}
.bz-frame{overflow:hidden;border-radius:10px;background:#d9d9d4;border:1px solid var(--line)}
.bz-frame iframe{border:0;display:block;background:#e8e8e4;transform-origin:0 0}
.bz-img{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 10px;font-size:12.5px;color:var(--muted)}
.bz-img img{height:40px;max-width:110px;object-fit:contain;background:#fff;border-radius:6px}
.bz-img input[type=file]{max-width:100%;font-size:12px;padding:6px!important}
.bz-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}
.bz-bar select{height:36px;border-radius:999px;border:1px solid var(--line-2);background:var(--bg-2);color:var(--text);padding:0 10px;max-width:220px}
.bz-st{font-size:12px;color:var(--accent)}
.bz-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.bz-cal>div{border:1px solid var(--line);border-radius:8px;padding:3px;text-align:center;font-size:11px;color:var(--muted)}
.bz-cal>div.we{background:rgba(255,255,255,.03)}
.bz-cal>b{font-size:10.5px;color:var(--muted);text-align:center;font-weight:600}
.bz-cal input{width:100%;box-sizing:border-box;border:0;background:var(--bg-2);color:var(--text);text-align:center;border-radius:6px;padding:4px 0;font:13px var(--sans)}
.fx-hex{font:12px/1.55 var(--mono);white-space:pre;overflow:auto;background:var(--bg-2);border:1px solid var(--line);border-radius:12px;padding:12px;max-height:600px}
.fx-hex mark,.fx-txt mark{background:var(--accent);color:#0d0d10;border-radius:2px}
.fx-hex .o{color:var(--muted)}
.fx-txt{white-space:pre-wrap;word-break:break-word;font:12.5px/1.55 var(--mono);background:var(--bg-2);border:1px solid var(--line);border-radius:12px;padding:12px;max-height:620px;overflow:auto;margin:0}
.fx-row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:0 0 10px}
.fx-row .tb-f{margin:0;flex:1 1 140px}
.fx-hit{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);background:none;color:var(--text);padding:6px 8px;font:12px var(--mono);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fx-hit:hover{background:var(--bg-2)}.fx-hit i{color:var(--muted);font-style:normal;margin-right:8px}
.fx-diff{font:12px/1.5 var(--mono);white-space:pre-wrap;word-break:break-all;background:var(--bg-2);border:1px solid var(--line);border-radius:12px;padding:10px;max-height:560px;overflow:auto}
.fx-diff .a{background:rgba(120,255,120,.12);color:#b6ffb0;display:block}.fx-diff .d{background:rgba(255,110,110,.12);color:#ffb3b3;display:block}.fx-diff .s{color:var(--muted);display:block}
.fx-grp{border:1px solid var(--line);border-radius:12px;padding:10px;margin:0 0 8px;font-size:12.5px}.fx-grp b{color:var(--accent)}.fx-grp div{font-family:var(--mono);color:var(--text);word-break:break-all}
`;
  const ensureCSS = () => { if (typeof document === 'undefined' || !document.head || document.getElementById('tbx-business-css')) return; const s = document.createElement('style'); s.id = 'tbx-business-css'; s.textContent = CSS; document.head.append(s); };

  /* ---------------- small helpers ---------------- */
  const LSK = 'pc.tbx.biz.';
  const lsGet = (k, d) => { try { const v = localStorage.getItem(LSK + k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(LSK + k, JSON.stringify(v)); return true; } catch { return false; } };
  const getP = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const setP = (o, p, v) => { const ks = p.split('.'); let a = o; for (const k of ks.slice(0, -1)) a = a[k] = a[k] || {}; a[ks[ks.length - 1]] = v; };
  const num = v => { const x = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(x) ? x : 0; };
  const fm = v => { const [i, d] = Math.abs(v).toFixed(2).split('.'); return (v < -0.004 ? '-' : '') + i.replace(/\B(?=(\d{3})+$)/g, ' ') + '.' + d; };
  const fq = v => String(Math.round(v * 1000) / 1000);
  const fd = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? `${m[3]}.${m[2]}.${m[1]}` : (s || ''); };
  const dAdd = n => { const d = new Date(); d.setDate(d.getDate() + n); return U.d2s(d); };
  const FONT = `'Noto Sans Georgian','BPG Arial','Sylfaen','Segoe UI','DejaVu Sans',Arial,sans-serif`;
  const CUR = { GEL: ['₾', 'ლარი', 'თეთრი', 'lari', 'tetri'], USD: ['$', 'აშშ დოლარი', 'ცენტი', 'US dollars', 'cents'], EUR: ['€', 'ევრო', 'ცენტი', 'euro', 'cents'], GBP: ['£', 'გირვანქა სტერლინგი', 'პენსი', 'pounds', 'pence'] };
  const EO = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), ET = ',,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(',');
  const en3 = n => { const h = Math.floor(n / 100), r = n % 100, s = []; if (h) s.push(EO[h] + ' hundred'); if (r) s.push(r < 20 ? EO[r] : ET[Math.floor(r / 10)] + (r % 10 ? '-' + EO[r % 10] : '')); return s.join(' '); };
  const enWords = n => { n = Math.floor(Math.abs(n)); if (!n) return 'zero'; const o = []; for (const [v, w] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) { const q = Math.floor(n / v); if (q) { o.push(en3(q) + ' ' + w); n %= v; } } if (n) o.push(en3(n)); return o.join(' '); };
  const kaW = n => (window.TBX.kaWords ? window.TBX.kaWords(n) : String(n));
  function words(x, cur, L) { x = Math.round(Math.abs(x) * 100) / 100; const i = Math.floor(x), t = Math.round((x - i) * 100), c = CUR[cur] || CUR.GEL; return L ? `${enWords(i)} ${c[3]} and ${U.pad(t)} ${c[4]}` : `${kaW(i)} ${c[1]} და ${U.pad(t)} ${c[2]}`; }
  async function imgURL(file, max = 700) {
    const src = await U.readURL(file); if (/svg/.test(file.type)) return src;
    const im = await U.img(src), k = Math.min(1, max / Math.max(im.width, im.height)); const c = U.canvas(Math.max(1, Math.round(im.width * k)), Math.max(1, Math.round(im.height * k)));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/png');
  }

  /* A4 preview inside an iframe: scaled to fit, printed with real (selectable) text */
  function paperView(host) {
    const wrap = U.el('div', { class: 'bz-frame' }), fr = U.el('iframe', { title: 'preview' }); wrap.append(fr); host.append(wrap);
    const W = 830; let html = '', tms = [];
    const fit = () => { const d = fr.contentDocument; if (!d || !d.documentElement) return; fr.style.width = W + 'px'; fr.style.height = '10px'; const h = Math.max(420, d.documentElement.scrollHeight); const sc = Math.min(1, (wrap.clientWidth || W) / W); fr.style.height = h + 'px'; fr.style.transform = `scale(${sc})`; wrap.style.height = Math.ceil(h * sc) + 'px'; };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => fit()) : null; if (ro) ro.observe(wrap);
    return {
      set(h) { if (h === html) return; html = h; const d = fr.contentDocument; if (!d) return; d.open(); d.write(h); d.close(); fit(); tms.forEach(clearTimeout); tms = [setTimeout(fit, 80), setTimeout(fit, 500)]; },
      print() { const w = fr.contentWindow; if (!w) return; w.focus(); w.print(); },
      get html() { return html; },
      destroy() { if (ro) ro.disconnect(); tms.forEach(clearTimeout); },
    };
  }
  const PRINT_HINT = ['ბეჭდვის ფანჯარაში აირჩიე „Save as PDF“ — ტექსტი PDF-ში მოინიშნება. ლამაზი შედეგისთვის გამორთე „Headers and footers“ და ჩართე „Background graphics“.', 'In the print dialog choose “Save as PDF” — the text stays selectable. Turn off “Headers and footers” and turn on “Background graphics” for the cleanest result.'];
  const BASE_CSS = acc => `*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;background:#e8e8e4;font:10.5pt/1.45 ${FONT};color:#1a1a1a}
.page{width:210mm;min-height:297mm;margin:12px auto;padding:14mm 15mm;box-sizing:border-box;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.15)}
@page{size:A4;margin:12mm 13mm}
@media print{body{background:#fff}.page{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}}
h1{font-size:19pt;margin:0;color:${acc};line-height:1.15}`;

  /* ---------------- shared form bits for custom UIs ---------------- */
  const fI = (p, l, type = 'text', ph = '') => `<label class="tb-f">${esc(tr(l))}<input type="${type}" data-p="${p}" placeholder="${esc(tr(ph))}" autocomplete="off"></label>`;
  const fA = (p, l, h = 80, ph = '') => `<label class="tb-f">${esc(tr(l))}<textarea data-p="${p}" style="min-height:${h}px;font:13px/1.5 var(--sans)" placeholder="${esc(tr(ph))}"></textarea></label>`;
  const fS = (p, l, o) => `<label class="tb-f">${esc(tr(l))}<select data-p="${p}">${o.map(([v, t]) => `<option value="${esc(v)}">${esc(tr(t))}</option>`).join('')}</select></label>`;
  const fC = (p, l) => `<label class="tb-f chk"><input type="checkbox" data-p="${p}">${esc(tr(l))}</label>`;
  const fImg = (k, l) => `<div class="bz-img"><span style="min-width:90px">${esc(tr(l))}</span><img data-th="${k}" alt="" hidden><input type="file" accept="image/*" data-img="${k}"><button class="tb-btn" data-clr="${k}" type="button">✕</button></div>`;
  const row2 = (...x) => `<div class="tb-row2">${x.join('')}</div>`;
  function fillForm(box, st) {
    box.querySelectorAll('[data-p]').forEach(e => { const v = getP(st, e.dataset.p); if (e.type === 'checkbox') e.checked = !!v; else e.value = v ?? ''; });
    box.querySelectorAll('[data-th]').forEach(im => { const v = st[im.dataset.th]; im.hidden = !v; if (v) im.src = v; else im.removeAttribute('src'); });
  }
  /* binds inputs to state; calls ch() on every change */
  function bindForm(box, st, ch) {
    box.addEventListener('input', e => { const p = e.target.dataset && e.target.dataset.p; if (p) { setP(st, p, e.target.type === 'checkbox' ? e.target.checked : e.target.value); ch(p); } });
    box.addEventListener('change', async e => {
      const t = e.target; if (t.dataset && t.dataset.p && (t.type === 'checkbox' || t.tagName === 'SELECT')) { setP(st, t.dataset.p, t.type === 'checkbox' ? t.checked : t.value); ch(t.dataset.p); }
      if (t.dataset && t.dataset.img && t.files && t.files[0]) { try { st[t.dataset.img] = await imgURL(t.files[0]); } catch { } t.value = ''; fillForm(box, st); ch(t.dataset.img); }
    });
    box.addEventListener('click', e => { const c = e.target.closest('[data-clr]'); if (c) { st[c.dataset.clr] = ''; fillForm(box, st); ch(c.dataset.clr); } });
  }

  /* ================= DOCUMENT ENGINE ================= */
  const PF = { name: ['დასახელება / სახელი, გვარი', 'Name / company'], code: ['ს/კ ან პ/ნ', 'ID / tax code'], addr: ['მისამართი', 'Address'], phone: ['ტელეფონი', 'Phone'], email: ['ელ-ფოსტა', 'Email'], bank: ['ბანკი', 'Bank'], iban: ['ანგარიში (IBAN)', 'Account (IBAN)'] };
  const PFD = { code: ['ს/კ', 'ID'], phone: ['ტელ.', 'Tel.'], bank: ['ბანკი', 'Bank'], iban: ['IBAN', 'IBAN'] };
  const COL = { dt: { l: ['თარიღი', 'Date'], t: 'date' }, x: { l: ['კოდი', 'Code'] }, n: { l: ['დასახელება', 'Description'] }, q: { l: ['რაოდ.', 'Qty'], num: 1 }, u: { l: ['ერთ.', 'Unit'] }, p: { l: ['ფასი', 'Price'], num: 1 }, d: { l: ['ფასდ.%', 'Disc.%'], num: 1 } };
  const DEF_A = ['გამყიდველი', 'Seller'], DEF_B = ['მყიდველი', 'Buyer'];

  function calc(st, cfg) {
    const cols = cfg.cols || [], r = num(st.vatRate) / 100; let sum = 0, disc = 0;
    const rows = (st.items || []).filter(it => cols.some(k => String(it[k] ?? '').trim())).map(it => {
      const q = cols.includes('q') ? num(it.q) : 1, p = num(it.p), g = q * p, dd = cols.includes('d') ? g * num(it.d) / 100 : 0;
      sum += g - dd; disc += dd; return { ...it, qn: q, pn: p, a: g - dd };
    });
    let net = sum, vat = 0, total = sum; const vOn = cfg.vat && st.vatOn;
    if (vOn && st.vatMode === 'incl') { net = sum / (1 + r); vat = sum - net; } else if (vOn) { vat = sum * r; total = sum + vat; }
    const paid = cfg.paid ? num(st.paid) : 0;
    return { rows, sum, disc, net, vat, total, paid, due: total - paid, vOn };
  }

  function docHTML(st, cfg) {
    const L = st.lang === 'en' ? 1 : 0, T = a => (Array.isArray(a) ? a[L] ?? a[0] : a ?? ''), e = U.esc;
    const c = calc(st, cfg), cu = CUR[st.cur] || CUR.GEL, m = v => fm(v) + ' ' + cu[0], acc = /^#[0-9a-f]{3,8}$/i.test(st.accent) ? st.accent : '#1d3557';
    const A = st.A || {}, B = st.B || {}, ex = st.ex || {}, title = T(cfg.title);
    const vars = { A: A.name || '', B: B.name || '', no: st.no || '', date: fd(st.date), total: m(c.total), due: m(c.due), words: words(c.due, st.cur, L) };
    for (const x of cfg.extra || []) vars[x.k] = x.t === 'date' ? fd(ex[x.k]) : x.t === 'sel' ? T((x.o.find(o => o[0] === ex[x.k]) || [0, ex[x.k]])[1]) : (ex[x.k] ?? '');
    const fill = s => String(s || '').replace(/\{(\w+)\}/g, (k, n) => (n in vars ? vars[n] : k));
    const exVal = x => vars[x.k];
    const party = (p, keys) => `<div class="nm">${e(p.name || '—')}</div>` + keys.filter(k => k !== 'name' && p[k]).map(k => `<div>${PFD[k] ? `<span class="lb">${e(T(PFD[k]))}:</span> ` : ''}${e(p[k])}</div>`).join('');
    const keysA = (cfg.pf && cfg.pf[0]) || Object.keys(PF), keysB = (cfg.pf && cfg.pf[1]) || Object.keys(PF);
    const parties = cfg.parties || [DEF_A, DEF_B];
    const logo = st.logo ? `<img class="logo" src="${st.logo}" alt="">` : '';
    const metaEx = (cfg.extra || []).filter(x => x.meta && exVal(x)).map(x => `<div>${e(T(x.l))}: <b>${e(exVal(x))}</b></div>`).join('');
    const infoEx = (cfg.extra || []).filter(x => !x.meta && !x.subj && x.t !== 'a' && exVal(x)).map(x => `<tr><td>${e(T(x.l))}</td><td>${e(exVal(x))}</td></tr>`).join('');
    const secEx = (cfg.extra || []).filter(x => x.t === 'a' && exVal(x)).map(x => `<div class="sec"><h2>${e(T(x.l))}</h2><div class="body">${e(exVal(x))}</div></div>`).join('');
    const cols = cfg.cols || [], showAmt = cols.includes('p') && cfg.amount !== false, colL = k => T((cfg.colL && cfg.colL[k]) || COL[k].l);
    const td = (k, r) => k === 'q' ? `<td class="r">${fq(r.qn)}</td>` : k === 'p' ? `<td class="r">${fm(r.pn)}</td>` : k === 'd' ? `<td class="r">${num(r.d) ? fq(num(r.d)) + '%' : ''}</td>` : k === 'dt' ? `<td>${e(fd(r.dt))}</td>` : `<td${k === 'n' ? ' class="w"' : ''}>${e(r[k] || '')}</td>`;
    const items = cols.length && c.rows.length ? `<table class="it"><thead><tr><th style="width:7mm">#</th>${cols.map(k => `<th${COL[k].num ? ' class="r"' : ''}>${e(colL(k))}</th>`).join('')}${showAmt ? `<th class="r">${e(T(['თანხა', 'Amount']))}</th>` : ''}</tr></thead><tbody>${c.rows.map((r, i) => `<tr><td>${i + 1}</td>${cols.map(k => td(k, r)).join('')}${showAmt ? `<td class="r">${fm(r.a)}</td>` : ''}</tr>`).join('')}</tbody></table>` : '';
    let tot = '';
    if (cols.includes('p') && cfg.totals !== false && c.rows.length) {
      const ln = [];
      if (c.disc > 0.004) ln.push([T(['მ.შ. ფასდაკლება', 'incl. discount']), '−' + m(c.disc)]);
      if (c.vOn) { ln.push([T(['ჯამი დღგ-ს გარეშე', 'Net amount']), m(c.net)]); ln.push([T(['დღგ', 'VAT']) + ' ' + fq(num(st.vatRate)) + '%', m(c.vat)]); }
      let h = ln.map(([a, b]) => `<div><span>${e(a)}</span><span>${e(b)}</span></div>`).join('') + `<div class="g"><span>${e(T(cfg.totalL || ['სულ', 'Total']))}</span><span>${e(m(c.total))}</span></div>`;
      if (cfg.vat && !c.vOn && st.vatNote) h += `<div class="sm"><span>${e(T(['დღგ არ ერიცხება', 'VAT not applicable']))}</span></div>`;
      if (cfg.paid && c.paid) h += `<div><span>${e(T(cfg.paidL || ['გადახდილია', 'Paid']))}</span><span>${e(m(c.paid))}</span></div><div class="g2"><span>${e(T(cfg.dueL || ['დარჩენილი', 'Balance due']))}</span><span>${e(m(c.due))}</span></div>`;
      tot = `<div class="tot">${h}</div>` + (cfg.words !== false ? `<div class="words">${e(T(['თანხა სიტყვებით', 'Amount in words']))}: <b>${e(words(cfg.paid && c.paid ? c.due : c.total, st.cur, L))}</b></div>` : '');
    }
    const body = st.body && cfg.body ? `<div class="body">${e(fill(st.body))}</div>` : '';
    const notes = st.notes ? `<div class="notes">${e(fill(st.notes))}</div>` : '';
    const sg = cfg.sign || [parties[0], parties[1]].filter(Boolean);
    const signs = sg.length ? `<div class="sg">${sg.map((l, i) => `<div>${i === 0 && st.sign ? `<img src="${st.sign}" alt="">` : ''}${i === 0 && st.stamp ? `<img class="st" src="${st.stamp}" alt="">` : ''}<div class="ln">${e(T(l))}${(i ? st.signB : st.signA) ? `: <b>${e(i ? st.signB : st.signA)}</b>` : ''}</div><div class="sm2">${e(T(['ხელმოწერა', 'Signature']))}${i === 0 ? ' · ' + e(T(['ბ.ა.', 'Stamp'])) : ''}</div></div>`).join('')}</div>` : '';
    const disc = cfg.disc ? `<div class="disc">${e(T(cfg.disc))}</div>` : '';
    let inner;
    if (cfg.letter) {
      const subjX = (cfg.extra || []).find(x => x.subj);
      inner = `<div class="lh"><div>${logo}<div class="org">${e(A.name || '')}</div></div><div class="c">${['addr', 'phone', 'email'].filter(k => A[k]).map(k => e(A[k])).join('<br>')}${A.code ? `<br>${e(T(PFD.code))}: ${e(A.code)}` : ''}</div></div>
<div class="lmeta"><span>№ ${e(st.no || '')}</span><span>${metaEx.replace(/<\/?div>/g, ' ')}</span><span>${e(fd(st.date))}</span></div>
${B.name ? `<div class="to">${e(T(parties[1] || ['ადრესატი', 'To']))}:<br>${party(B, keysB)}</div>` : ''}
${subjX && ex[subjX.k] ? `<div class="subj">${e(T(subjX.l))}: ${e(ex[subjX.k])}</div>` : ''}
${infoEx ? `<table class="info">${infoEx}</table>` : ''}${body}${secEx}${items}${tot}${notes}${signs}
<div class="lf">${[A.name, A.addr, A.bank, A.iban ? 'IBAN ' + A.iban : ''].filter(Boolean).map(e).join(' · ')}</div>${disc}`;
    } else {
      inner = `<div class="hd"><div>${logo}${parties.length ? `<div class="org">${e(A.name || '')}</div>` : ''}</div><div class="meta"><h1>${e(title)}</h1>${st.no ? `<div>№ <b>${e(st.no)}</b></div>` : ''}<div>${e(T(['თარიღი', 'Date']))}: <b>${e(fd(st.date))}</b></div>${metaEx}</div></div>
${parties.length ? `<div class="pt"${parties.length === 1 ? ' style="grid-template-columns:1fr"' : ''}>${parties.map((l, i) => `<div><h3>${e(T(l))}</h3>${party(i ? B : A, i ? keysB : keysA)}</div>`).join('')}</div>` : ''}
${infoEx ? `<table class="info">${infoEx}</table>` : ''}${secEx}${body}${items}${tot}${notes}${signs}${disc}`;
    }
    const css = BASE_CSS(acc) + `
.hd{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;border-bottom:2px solid ${acc};padding-bottom:10px;margin-bottom:14px}
.logo{max-height:22mm;max-width:62mm;display:block;margin-bottom:6px}
.org{font-weight:700;font-size:12pt}
.meta{text-align:right;font-size:9.5pt;color:#444}.meta b{color:#111}
.pt{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 12px}
.pt>div{border:1px solid #ddd;border-radius:6px;padding:8px 10px;font-size:9.5pt;line-height:1.5}
.pt h3,.sec h2{margin:0 0 4px;font-size:8.5pt;letter-spacing:.06em;color:${acc}}
.sec h2{margin-top:10px}.nm{font-weight:700;font-size:10.5pt}.lb{color:#666}
.info{border-collapse:collapse;margin:0 0 10px;font-size:9.5pt}.info td{padding:2px 14px 2px 0;vertical-align:top}.info td:first-child{color:#555}
.body{white-space:pre-line;margin:0 0 12px}
table.it{width:100%;border-collapse:collapse;font-size:9.5pt;margin:6px 0 8px}
.it th{background:${acc};color:#fff;font-weight:600;padding:6px;text-align:left}
.it td{padding:5px 6px;border-bottom:1px solid #e2e2e2;vertical-align:top}.it .w{width:45%}
.it .r{text-align:right;white-space:nowrap}.it tr{page-break-inside:avoid}
.tot{margin-left:auto;width:80mm;font-size:10pt}.tot div{display:flex;justify-content:space-between;gap:10px;padding:2px 0}
.tot .g{font-weight:700;font-size:12pt;border-top:2px solid #111;margin-top:4px;padding-top:5px}.tot .g2{font-weight:700;color:${acc}}.tot .sm{font-size:8.5pt;color:#666}
.words{margin:8px 0;font-size:9.5pt}
.notes{margin-top:12px;font-size:9pt;color:#333;white-space:pre-line;border-left:3px solid ${acc};padding-left:8px}
.sg{display:flex;gap:28px;justify-content:space-between;margin-top:28px;page-break-inside:avoid}
.sg>div{flex:1;position:relative;min-height:30mm;display:flex;flex-direction:column;justify-content:flex-end;font-size:9pt}
.sg .ln{border-top:1px solid #333;padding-top:3px}.sg .sm2{font-size:7.5pt;color:#888}
.sg img{position:absolute;bottom:9mm;left:3mm;max-height:20mm;max-width:45mm}.sg img.st{left:auto;right:3mm;max-height:30mm;opacity:.92}
.disc{margin-top:16px;font-size:8pt;color:#777;border-top:1px dashed #ccc;padding-top:5px}
.lh{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-bottom:8px;border-bottom:3px solid ${acc}}
.lh .c{text-align:right;font-size:8.5pt;color:#444;line-height:1.5}
.lmeta{display:flex;justify-content:space-between;gap:10px;margin:14px 0;font-size:9.5pt;color:#444}
.to{margin:0 0 14px;font-size:10pt}.subj{font-weight:700;margin:0 0 12px}
.lf{margin-top:26px;border-top:1px solid #ccc;padding-top:6px;font-size:8pt;color:#666;text-align:center}`;
    return `<!doctype html><html lang="${L ? 'en' : 'ka'}"><head><meta charset="utf-8"><title>${e(title + (st.no ? ' ' + st.no : ''))}</title><style>${css}</style></head><body><div class="page">${inner}</div></body></html>`;
  }

  function defState(cfg) {
    const L = U.L() === 'en' ? 1 : 0, pk = v => (typeof v === 'function' ? v(L) : Array.isArray(v) ? v[L] : v ?? '');
    const seq = lsGet('seq.' + cfg.id, 0) + 1, sel = lsGet('seller', null), im = lsGet('sellerImg', {});
    const blankP = { name: '', code: '', addr: '', phone: '', email: '', bank: '', iban: '' };
    return {
      lang: L ? 'en' : 'ka', cur: 'GEL', no: cfg.pre ? `${cfg.pre}-${new Date().getFullYear()}-${String(seq).padStart(3, '0')}` : '', date: U.today(),
      ex: Object.fromEntries((cfg.extra || []).map(x => [x.k, pk(x.v)])),
      A: { ...blankP, ...(cfg.noRemember ? {} : sel || {}) }, B: { ...blankP }, items: cfg.cols ? pk(cfg.sample || (l => [{ n: l ? 'Service' : 'მომსახურება', q: '1', u: l ? 'pcs' : 'ც', p: '100', d: '' }])).map(o => ({ ...o })) : [],
      vatOn: !!cfg.vatOn, vatRate: '18', vatMode: 'add', vatNote: false, paid: '', notes: pk(cfg.notes), body: pk(cfg.body), signA: '', signB: '',
      logo: im.logo || '', sign: im.sign || '', stamp: im.stamp || '', accent: cfg.accent || '#1d3557', remember: true,
    };
  }

  function docUI(cfg) {
    return (el, U) => {
      ensureCSS();
      const st = Object.assign(defState(cfg), lsGet('last.' + cfg.id, {}));
      const setSt = o => { for (const k of Object.keys(st)) delete st[k]; Object.assign(st, o); };
      const parties = cfg.parties || [DEF_A, DEF_B], cols = cfg.cols || [];
      const keys = i => (cfg.pf && cfg.pf[i]) || Object.keys(PF);
      const exF = x => x.t === 'a' ? fA('ex.' + x.k, x.l, 70) : x.t === 'sel' ? fS('ex.' + x.k, x.l, x.o) : fI('ex.' + x.k, x.l, x.t === 'date' ? 'date' : x.t === 'time' ? 'time' : 'text', x.ph || '');
      const pairs = arr => { let h = '', buf = []; for (const s of arr) { if (s.includes('<textarea')) { if (buf.length) { h += buf.length === 2 ? row2(...buf) : buf[0]; buf = []; } h += s; } else { buf.push(s); if (buf.length === 2) { h += row2(...buf); buf = []; } } } if (buf.length) h += buf[0]; return h; };
      const grid = cols.map(k => (k === 'n' ? 'minmax(0,2.6fr)' : k === 'dt' ? 'minmax(0,1.5fr)' : 'minmax(0,1fr)')).join(' ') + ' 24px';
      const colL = k => tr((cfg.colL && cfg.colL[k]) || COL[k].l);
      el.innerHTML = `<div class="bz-bar"><button class="tb-btn pri" data-a="print">🖨 ${tr('ბეჭდვა / PDF', 'Print / PDF')}</button><button class="tb-btn" data-a="html">⬇ .html</button><button class="tb-btn" data-a="save">💾 ${tr('შენახვა', 'Save draft')}</button><select data-a="drafts"></select><button class="tb-btn" data-a="load">📂 ${tr('გახსნა', 'Load')}</button><button class="tb-btn" data-a="del" title="${tr('მონახაზის წაშლა', 'Delete draft')}">🗑</button><button class="tb-btn" data-a="new">＋ ${tr('ახალი', 'New')}</button><span class="bz-st"></span></div>
<div class="bz"><div class="bz-form">
<details open><summary>📄 ${tr('დოკუმენტი', 'Document')}</summary>${row2(fI('no', ['ნომერი', 'Number']), fI('date', ['თარიღი', 'Date'], 'date'))}${row2(fS('lang', ['დოკუმენტის ენა', 'Document language'], [['ka', 'ქართული'], ['en', 'English']]), cols.includes('p') ? fS('cur', ['ვალუტა', 'Currency'], Object.keys(CUR).map(k => [k, k + ' ' + CUR[k][0]])) : '')}${pairs((cfg.extra || []).map(exF))}</details>
${parties.map((l, i) => `<details${i === 0 && st.A.name ? '' : ' open'}><summary>${i ? '🏢' : '🏠'} ${esc(tr(l))}</summary>${pairs(keys(i).map(k => fI((i ? 'B.' : 'A.') + k, PF[k])))}${i === 0 && !cfg.noRemember ? fC('remember', ['დაიმახსოვრე ეს მონაცემები შემდეგი დოკუმენტებისთვის', 'Remember these details for next documents']) : ''}</details>`).join('')}
${cols.length ? `<details open><summary>📋 ${esc(tr(cfg.itemsL || ['პოზიციები', 'Items']))}</summary><div class="bz-it bz-ih" style="grid-template-columns:${grid}">${cols.map(k => `<span>${esc(colL(k))}</span>`).join('')}<span></span></div><div class="bz-items"></div><div class="tb-btns"><button class="tb-btn" data-a="addrow" type="button">＋ ${tr('სტრიქონი', 'Row')}</button></div></details>` : ''}
${cfg.vat || cfg.paid ? `<details open><summary>🧮 ${tr('ჯამი და დღგ', 'Totals & VAT')}</summary>${cfg.vat ? fC('vatOn', ['დღგ-ს დარიცხვა', 'Charge VAT']) + row2(fI('vatRate', ['დღგ-ს განაკვეთი %', 'VAT rate %']), fS('vatMode', ['ფასები', 'Prices'], [['add', ['დღგ-ს გარეშე (დაემატება)', 'excl. VAT (added)']], ['incl', ['დღგ-ს ჩათვლით', 'incl. VAT']]])) + fC('vatNote', ['ჩაწერე „დღგ არ ერიცხება“, როცა დღგ გამორთულია', 'Print “VAT not applicable” when VAT is off']) + `<div class="tb-hint">${tr('საქართველოში დღგ-ს სტანდარტული განაკვეთი 18%-ია; საჭიროებისამებრ შეცვალე.', 'Georgia’s standard VAT rate is 18%; change it if needed.')}</div>` : ''}${cfg.paid ? fI('paid', cfg.paidL || ['გადახდილი / ავანსი', 'Paid / advance']) : ''}</details>` : ''}
<details${cfg.body ? ' open' : ''}><summary>✍ ${tr('ტექსტები და ხელმოწერა', 'Texts & signatures')}</summary>${cfg.tpl ? `<div class="tb-btns" style="margin:0 0 10px">${cfg.tpl.map((t, i) => `<button class="tb-chip" data-tpl="${i}" type="button">${esc(tr(t.l))}</button>`).join('')}</div>` : ''}${cfg.body ? fA('body', cfg.bodyL || ['ძირითადი ტექსტი', 'Main text'], 170) + `<div class="tb-hint" style="margin:-6px 0 10px">${tr('ჩასმა შეიძლება: {A} {B} {no} {date} {total} {due} {words}', 'Placeholders: {A} {B} {no} {date} {total} {due} {words}')}${(cfg.extra || []).length ? ' ' + cfg.extra.map(x => '{' + x.k + '}').join(' ') : ''}</div>` : ''}${fA('notes', ['შენიშვნა (დოკუმენტის ბოლოს)', 'Notes (end of document)'], 60)}${row2(fI('signA', ['ხელმომწერი 1 (სახელი, თანამდებობა)', 'Signatory 1 (name, title)']), (cfg.sign || parties).length > 1 ? fI('signB', ['ხელმომწერი 2', 'Signatory 2']) : '')}</details>
<details><summary>🖼 ${tr('ლოგო, ხელმოწერა, ბეჭედი, ფერი', 'Logo, signature, stamp, colour')}</summary>${fImg('logo', ['ლოგო', 'Logo'])}${fImg('sign', ['ხელმოწერა', 'Signature'])}${fImg('stamp', ['ბეჭედი', 'Stamp'])}<label class="tb-f">${tr('აქცენტის ფერი', 'Accent colour')}<input type="color" data-p="accent"></label><div class="tb-hint">${tr('ხელმოწერისა და ბეჭდის სურათი სჯობს გამჭვირვალე ფონით (PNG). ყველაფერი რჩება შენს ბრაუზერში.', 'Use transparent PNGs for signature and stamp. Everything stays in your browser.')}</div></details>
${cfg.disc ? `<div class="tb-hint" style="color:#ffcf6b">⚠ ${esc(tr(cfg.disc))}</div>` : ''}
</div><div class="bz-pv"></div></div><div class="tb-hint">${tr(PRINT_HINT)}</div>`;
      const form = el.querySelector('.bz-form'), pv = paperView(el.querySelector('.bz-pv')), stEl = el.querySelector('.bz-st'), dSel = el.querySelector('[data-a=drafts]');
      const flash = t => { stEl.textContent = t; clearTimeout(flash.t); flash.t = setTimeout(() => (stEl.textContent = ''), 2200); };
      const itemsBox = el.querySelector('.bz-items');
      const drawItems = () => { if (!itemsBox) return; itemsBox.innerHTML = st.items.map((it, i) => `<div class="bz-it" style="grid-template-columns:${grid}">${cols.map(k => `<input class="${k === 'n' ? 'w2' : ''}" data-i="${i}" data-c="${k}" type="${k === 'dt' ? 'date' : 'text'}"${COL[k].num ? ' inputmode="decimal"' : ''} placeholder="${esc(colL(k))}" value="${esc(it[k] ?? '')}">`).join('')}<button class="x" data-delrow="${i}" type="button" title="✕">✕</button></div>`).join(''); };
      const drafts = () => lsGet('drafts.' + cfg.id, {});
      const drawDrafts = () => { const d = drafts(), ks = Object.keys(d).sort((a, b) => (d[b].t || 0) - (d[a].t || 0)); dSel.innerHTML = `<option value="">${tr('მონახაზები', 'Drafts')} (${ks.length})</option>` + ks.map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join(''); };
      let tm = 0;
      const render = () => {
        pv.set(docHTML(st, cfg));
        if (!lsSet('last.' + cfg.id, st)) lsSet('last.' + cfg.id, { ...st, logo: '', sign: '', stamp: '' });
        if (st.remember && !cfg.noRemember) { lsSet('seller', st.A); lsSet('sellerImg', { logo: st.logo, sign: st.sign, stamp: st.stamp }); }
      };
      const ch = () => { clearTimeout(tm); tm = setTimeout(render, 160); };
      bindForm(form, st, ch);
      form.addEventListener('input', e => { const t = e.target; if (t.dataset.i !== undefined && t.dataset.c) { st.items[+t.dataset.i][t.dataset.c] = t.value; ch(); } });
      form.addEventListener('click', e => {
        const d = e.target.closest('[data-delrow]'); if (d) { st.items.splice(+d.dataset.delrow, 1); drawItems(); ch(); return; }
        if (e.target.closest('[data-a=addrow]')) { st.items.push({}); drawItems(); ch(); const last = itemsBox.lastElementChild; if (last) last.querySelector('input').focus(); return; }
        const tp = e.target.closest('[data-tpl]'); if (tp) { const L = st.lang === 'en' ? 1 : 0; st.body = cfg.tpl[+tp.dataset.tpl].v[L]; fillForm(form, st); ch(); }
      });
      el.querySelector('.bz-bar').addEventListener('click', e => {
        const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
        if (k === 'print') { render(); setTimeout(() => pv.print(), 120); }
        if (k === 'html') { render(); U.dl(`${(st.no || cfg.id).replace(/[\\/:*?"<>|]+/g, '_')}.html`, pv.html, 'text/html;charset=utf-8'); }
        if (k === 'save') { const d = drafts(), name = `${st.no || tr(cfg.title)}${st.B && st.B.name ? ' · ' + st.B.name : ''}`; d[name] = { t: Date.now(), st: JSON.parse(JSON.stringify(st)) }; if (lsSet('drafts.' + cfg.id, d)) flash('✓ ' + tr('შენახულია', 'Saved')); else { d[name].st.logo = d[name].st.sign = d[name].st.stamp = ''; flash(lsSet('drafts.' + cfg.id, d) ? '✓ ' + tr('შენახულია (სურათების გარეშე — მეხსიერება სავსეა)', 'Saved (without images — storage full)') : '✕ ' + tr('მეხსიერება სავსეა', 'Storage full')); } drawDrafts(); }
        if (k === 'load') { const d = drafts()[dSel.value]; if (!d) return flash(tr('აირჩიე მონახაზი', 'Choose a draft')); setSt(Object.assign(defState(cfg), d.st)); rebind(); flash('✓ ' + tr('გაიხსნა', 'Loaded')); }
        if (k === 'del') { const d = drafts(); if (!d[dSel.value]) return; delete d[dSel.value]; lsSet('drafts.' + cfg.id, d); drawDrafts(); flash('✓'); }
        if (k === 'new') { if (typeof confirm === 'function' && !confirm(tr('დავიწყოთ ახალი დოკუმენტი? შეუნახავი ცვლილებები დაიკარგება (გამყიდველის მონაცემები დარჩება).', 'Start a new document? Unsaved changes will be lost (your own details stay).'))) return; lsSet('seq.' + cfg.id, lsGet('seq.' + cfg.id, 0) + 1); const keepA = st.A; setSt(defState(cfg)); if (!cfg.noRemember) st.A = keepA; rebind(); }
      });
      const rebind = () => { fillForm(form, st); drawItems(); render(); };
      drawDrafts(); rebind();
      return () => { clearTimeout(tm); pv.destroy(); };
    };
  }

  /* ---------------- document definitions ---------------- */
  const PAYTERMS = [['tr', ['საბანკო გადარიცხვა', 'Bank transfer']], ['cash', ['ნაღდი ანგარიშსწორება', 'Cash']], ['card', ['ბარათით', 'Card']], ['pre', ['100% წინასწარ', '100% prepayment']], ['5050', ['50% წინასწარ, 50% მიწოდებისას', '50% upfront, 50% on delivery']]];
  const DOCS = [
    { id: 'invoice-pro', i: '🧾', n: ['ინვოისი (სრული რედაქტორი)', 'Invoice (full editor)'], k: 'invoice angarishi invoisi angarish-faqtura bill vat dgg pdf print logo stamp', d: ['ინვოისი გამყიდველის/მყიდველის რეკვიზიტებით, IBAN-ით, ფასდაკლებით, დღგ-თი (18%, შეცვლადი), თანხით სიტყვებით, ლოგოთი, ხელმოწერითა და ბეჭდით. ბეჭდე PDF-ად, შეინახე მონახაზად.', 'Invoice with seller/buyer details, IBAN, discounts, VAT (18%, editable), amount in words, logo, signature and stamp. Print to PDF or save drafts.'],
      cfg: { title: ['ინვოისი', 'Invoice'], pre: 'INV', cols: ['n', 'q', 'u', 'p', 'd'], vat: true, vatOn: true, paid: true, extra: [{ k: 'due', l: ['გადახდის ვადა', 'Due date'], t: 'date', v: () => dAdd(10), meta: 1 }, { k: 'pay', l: ['გადახდის წესი', 'Payment'], t: 'sel', o: PAYTERMS, v: 'tr' }], notes: ['გადახდისას დანიშნულებაში მიუთითეთ ინვოისის ნომერი. გმადლობთ თანამშრომლობისთვის!', 'Please quote the invoice number with your payment. Thank you for your business!'] } },
    { id: 'proforma', i: '📑', n: ['პროფორმა ინვოისი', 'Proforma invoice'], k: 'proforma invoice winaswari angarishi profrma pi', d: ['წინასწარი ანგარიში გადახდისთვის: რეკვიზიტები, პოზიციები, დღგ 18% (შეცვლადი), გადახდის ვადა და თანხა სიტყვებით. ბეჭდვა PDF-ად.', 'Proforma (advance) invoice: bank details, items, VAT 18% (editable), due date and amount in words. Print to PDF.'],
      cfg: { title: ['პროფორმა ინვოისი', 'Proforma invoice'], pre: 'PF', cols: ['n', 'q', 'u', 'p', 'd'], vat: true, vatOn: true, sign: [DEF_A], extra: [{ k: 'due', l: ['გადახდის ვადა', 'Pay by'], t: 'date', v: () => dAdd(5), meta: 1 }, { k: 'pay', l: ['გადახდის პირობა', 'Payment terms'], t: 'sel', o: PAYTERMS, v: 'pre' }], notes: ['პროფორმა ინვოისი არ არის საგადასახადო დოკუმენტი. დანიშნულებაში მიუთითეთ ინვოისის ნომერი.', 'This proforma is not a tax document. Please quote its number with your payment.'] } },
    { id: 'offer', i: '📨', n: ['კომერციული წინადადება', 'Commercial proposal'], k: 'offer commercial proposal komerciuli winadadeba shetavazeba kp', d: ['კომერციული წინადადება შესავალი წერილით, ფასების ცხრილით, მოქმედების ვადით, მიწოდებისა და გადახდის პირობებით.', 'Commercial proposal with an intro letter, price table, validity date, delivery and payment terms.'],
      cfg: { title: ['კომერციული წინადადება', 'Commercial proposal'], pre: 'KP', parties: [['შემთავაზებელი', 'From'], ['ადრესატი', 'To']], cols: ['n', 'q', 'u', 'p', 'd'], vat: true, vatOn: true, sign: [['შემთავაზებელი', 'From']], body: ['პატივცემულო {B},\n\nგიგზავნით ჩვენს კომერციულ წინადადებას. ქვემოთ მოცემულია პროდუქციის/მომსახურების ჩამონათვალი და ფასები. წინადადება ძალაშია {valid}-მდე.', 'Dear {B},\n\nPlease find our commercial proposal below, with the list of products/services and prices. The offer is valid until {valid}.'],
        extra: [{ k: 'valid', l: ['მოქმედებს', 'Valid until'], t: 'date', v: () => dAdd(30), meta: 1 }, { k: 'deliv', l: ['მიწოდების ვადა', 'Delivery time'], v: ['ხელშეკრულებიდან 10 სამუშაო დღე', '10 working days from order'] }, { k: 'pay', l: ['გადახდა', 'Payment'], t: 'sel', o: PAYTERMS, v: '5050' }, { k: 'warr', l: ['გარანტია', 'Warranty'], v: '' }], notes: ['კითხვების შემთხვევაში სიამოვნებით გიპასუხებთ.', 'We will gladly answer any questions.'] } },
    { id: 'quote', i: '💬', n: ['ფასის შეთავაზება (Quote)', 'Price quotation'], k: 'quote quotation estimate fasi shetavazeba smeta xarjtagrichxva', d: ['მოკლე ფასის შეთავაზება/ხარჯთაღრიცხვა კლიენტისთვის: პოზიციები, ფასდაკლება, დღგ, მოქმედების ვადა.', 'Short price quotation / estimate for a client: items, discount, VAT and validity.'],
      cfg: { title: ['ფასის შეთავაზება', 'Quotation'], pre: 'Q', parties: [DEF_A, ['კლიენტი', 'Client']], cols: ['n', 'q', 'u', 'p', 'd'], vat: true, vatOn: true, sign: [DEF_A], extra: [{ k: 'valid', l: ['მოქმედებს', 'Valid until'], t: 'date', v: () => dAdd(14), meta: 1 }, { k: 'lead', l: ['შესრულების ვადა', 'Lead time'], v: '' }], notes: ['ფასები ძალაშია მითითებულ თარიღამდე.', 'Prices are valid until the date shown.'] } },
    { id: 'receipt', i: '🧾', n: ['ქვითარი', 'Receipt'], k: 'receipt kvitari kvitansia gadaxda payment cash', d: ['თანხის მიღების ქვითარი: ვინ გადაიხადა, რისთვის, როგორ (ნაღდი/ბარათი/გადარიცხვა), თანხა სიტყვებით, ხელმოწერები.', 'Payment receipt: who paid, for what, how (cash/card/transfer), amount in words and signatures.'],
      cfg: { title: ['ქვითარი', 'Receipt'], pre: 'RC', parties: [['თანხის მიმღები', 'Received by'], ['გადამხდელი', 'Paid by']], pf: [null, ['name', 'code', 'addr', 'phone']], cols: ['n', 'q', 'p'], vat: true, vatOn: false, sign: [['მიიღო', 'Received by'], ['გადაიხადა', 'Paid by']], totalL: ['მიღებულია', 'Amount received'], extra: [{ k: 'method', l: ['გადახდის ფორმა', 'Payment method'], t: 'sel', o: [['cash', ['ნაღდი', 'Cash']], ['card', ['ბარათი', 'Card']], ['tr', ['გადარიცხვა', 'Transfer']]], v: 'cash' }, { k: 'purpose', l: ['დანიშნულება', 'Purpose'], v: '' }], notes: '' } },
    { id: 'acceptance-act', i: '🤝', n: ['მიღება-ჩაბარების აქტი', 'Acceptance certificate'], k: 'acceptance act miReba chabarebis aqti migheba-chabareba handover certificate', d: ['მიღება-ჩაბარების აქტი საქონლისა ან შესრულებული სამუშაოსთვის: მხარეები, ხელშეკრულების ნომერი, ჩამონათვალი, თანხა და ორივე მხარის ხელმოწერა.', 'Acceptance (handover) certificate for goods or completed work: parties, contract number, list, amount and both signatures.'],
      cfg: { title: ['მიღება-ჩაბარების აქტი', 'Acceptance certificate'], pre: 'ACT', parties: [['ჩამბარებელი', 'Handed over by'], ['მიმღები', 'Received by']], cols: ['n', 'q', 'u', 'p'], vat: true, vatOn: true, extra: [{ k: 'place', l: ['შედგენის ადგილი', 'Place'], v: ['თბილისი', 'Tbilisi'], meta: 1 }, { k: 'contract', l: ['ხელშეკრულება №', 'Contract no.'], v: '' }],
        body: ['ჩვენ, ქვემორე ხელმომწერნი, ერთი მხრივ {A} (შემდგომში „ჩამბარებელი“) და მეორე მხრივ {B} (შემდგომში „მიმღები“), ვადგენთ წინამდებარე აქტს მასზედ, რომ ჩამბარებელმა ჩააბარა, ხოლო მიმღებმა მიიღო ქვემოთ ჩამოთვლილი საქონელი / შესრულებული სამუშაო.\n\nსაქონელი / სამუშაო მიღებულია სრულად, დადგენილ ვადაში და სათანადო ხარისხით. მხარეებს ერთმანეთის მიმართ პრეტენზია არ გააჩნიათ.', 'We, the undersigned, {A} (the “Contractor”) on the one part and {B} (the “Client”) on the other, confirm that the Contractor has delivered and the Client has accepted the goods / work listed below.\n\nThe goods / work were accepted in full, on time and of proper quality. The parties have no claims against each other.'] } },
    { id: 'purchase-order', i: '🛒', n: ['შესყიდვის შეკვეთა', 'Purchase order'], k: 'purchase order shesyidvis shekveta po supplier mimwodebeli', d: ['შეკვეთა მომწოდებლისთვის: პოზიციები, ფასები, მიწოდების თარიღი და მისამართი, გადახდის პირობები.', 'Purchase order to a supplier: items, prices, delivery date and address, payment terms.'],
      cfg: { title: ['შესყიდვის შეკვეთა', 'Purchase order'], pre: 'PO', parties: [['შემკვეთი', 'Buyer'], ['მომწოდებელი', 'Supplier']], cols: ['x', 'n', 'q', 'u', 'p'], colL: { x: ['არტიკული', 'SKU'] }, vat: true, vatOn: true, extra: [{ k: 'ddate', l: ['მიწოდების თარიღი', 'Delivery date'], t: 'date', v: () => dAdd(7), meta: 1 }, { k: 'daddr', l: ['მიწოდების მისამართი', 'Deliver to'], v: '' }, { k: 'pay', l: ['გადახდა', 'Payment'], t: 'sel', o: PAYTERMS, v: 'tr' }], notes: ['გთხოვთ, დაადასტუროთ შეკვეთის მიღება და მიწოდების თარიღი.', 'Please confirm receipt of this order and the delivery date.'] } },
    { id: 'credit-note', i: '↩', n: ['კრედიტ-ნოტა', 'Credit note'], k: 'credit note kredit nota refund dabruneba korektireba', d: ['კრედიტ-ნოტა თანხის დაბრუნების ან ინვოისის შესწორებისთვის: საწყისი ინვოისის ნომერი, მიზეზი, პოზიციები და დღგ.', 'Credit note for a refund or invoice correction: original invoice number, reason, items and VAT.'],
      cfg: { title: ['კრედიტ-ნოტა', 'Credit note'], pre: 'CN', cols: ['n', 'q', 'u', 'p'], vat: true, vatOn: true, totalL: ['საკრედიტო თანხა', 'Credit total'], sign: [DEF_A], extra: [{ k: 'ref', l: ['საწყისი ინვოისი №', 'Original invoice no.'], v: '', meta: 1 }, { k: 'reason', l: ['მიზეზი', 'Reason'], v: ['საქონლის დაბრუნება', 'Returned goods'] }], notes: ['თანხა ჩაითვლება მომავალ ანგარიშსწორებაში ან დაგიბრუნდებათ თქვენს ანგარიშზე.', 'The amount will be credited to future invoices or refunded to your account.'] } },
    { id: 'delivery-note', i: '🚚', n: ['სასაქონლო ზედნადები (მარტივი)', 'Delivery note (simple)'], k: 'delivery note zednadebi sasaqonlo transport waybill ტრანსპორტირება', d: ['მარტივი ზედნადები / მიწოდების აქტი: საიდან, სად, ტრანსპორტი, მძღოლი, საქონლის ჩამონათვალი. არ ცვლის RS.ge-ს ელექტრონულ ზედნადებს.', 'Simple delivery note: from, to, vehicle, driver and goods list. It does not replace the RS.ge electronic waybill.'],
      cfg: { title: ['სასაქონლო ზედნადები', 'Delivery note'], pre: 'DN', parties: [['გამგზავნი', 'Sender'], ['მიმღები', 'Recipient']], cols: ['x', 'n', 'u', 'q', 'p'], colL: { x: ['კოდი', 'Code'] }, vat: true, vatOn: false, extra: [{ k: 'from', l: ['ტრანსპორტირების დაწყების ადგილი', 'Loading address'], v: '' }, { k: 'to', l: ['ტრანსპორტირების დასრულების ადგილი', 'Delivery address'], v: '' }, { k: 'start', l: ['ტრანსპორტირების დაწყება', 'Dispatch'], t: 'dt', v: '', meta: 1 }, { k: 'veh', l: ['ავტომობილის ნომერი', 'Vehicle plate'], v: '' }, { k: 'drv', l: ['მძღოლი (სახელი, პ/ნ)', 'Driver (name, ID)'], v: '' }], sign: [['ჩააბარა', 'Released by'], ['მიიღო', 'Received by']],
        disc: ['ეს არის მარტივი შიდა ზედნადები / მიწოდების დოკუმენტი და არ ცვლის RS.ge-ზე გამოწერილ ელექტრონულ სასაქონლო ზედნადებს, რომელიც კანონით სავალდებულოა საქონლის ტრანსპორტირებისას.', 'This is a simple internal delivery document. It does not replace the RS.ge electronic waybill that Georgian law requires for transporting goods.'] } },
    { id: 'expense-report', i: '🧳', n: ['ხარჯების ანგარიში', 'Expense report'], k: 'expense report xarjebis angarishi mivlineba advance avansi anazghaureba', d: ['თანამშრომლის ხარჯების ანგარიში (მივლინება, ტრანსპორტი, კვება): თარიღები, კატეგორიები, ჯამი, მიღებული ავანსი და ასანაზღაურებელი თანხა.', 'Employee expense report (travel, transport, meals): dates, categories, total, advance received and amount to reimburse.'],
      cfg: { title: ['ხარჯების ანგარიში', 'Expense report'], pre: 'EXP', noRemember: true, parties: [['თანამშრომელი', 'Employee'], ['ორგანიზაცია', 'Company']], pf: [['name', 'code', 'phone', 'email', 'iban'], ['name', 'code', 'addr']], cols: ['dt', 'n', 'x', 'p'], colL: { n: ['ხარჯის აღწერა', 'Description'], x: ['კატეგორია', 'Category'], p: ['თანხა', 'Amount'] }, amount: false, paid: true, paidL: ['მიღებული ავანსი', 'Advance received'], dueL: ['ასანაზღაურებელი', 'To reimburse'], sign: [['თანამშრომელი', 'Employee'], ['დაამტკიცა', 'Approved by']],
        extra: [{ k: 'period', l: ['პერიოდი / მივლინება', 'Period / trip'], v: '', meta: 1 }], sample: l => [{ dt: U.today(), n: l ? 'Taxi to airport' : 'ტაქსი აეროპორტამდე', x: l ? 'Transport' : 'ტრანსპორტი', p: '35' }, { dt: U.today(), n: l ? 'Hotel, 1 night' : 'სასტუმრო, 1 ღამე', x: l ? 'Lodging' : 'საცხოვრებელი', p: '120' }], notes: ['ხარჯების დამადასტურებელი ქვითრები თან ერთვის.', 'Receipts are attached.'] } },
    { id: 'price-list', i: '🏷', n: ['ფასების სია (ფასთა ცხრილი)', 'Price list'], k: 'price list fasebis sia preiskuranti fasebi catalog', d: ['ლამაზად გაფორმებული ფასების სია კოდებით, ერთეულებით და ფასებით, ლოგოთი — ბეჭდვისთვის ან PDF-ად გასაგზავნად.', 'A clean printable price list with codes, units and prices plus your logo — print it or send it as PDF.'],
      cfg: { title: ['ფასების სია', 'Price list'], pre: '', parties: [DEF_A], pf: [['name', 'addr', 'phone', 'email']], cols: ['x', 'n', 'u', 'p'], amount: false, totals: false, sign: [], extra: [{ k: 'from', l: ['მოქმედებს', 'Valid from'], t: 'date', v: () => U.today(), meta: 1 }], sample: l => [{ x: 'A-001', n: l ? 'Product one' : 'პროდუქტი 1', u: l ? 'pcs' : 'ც', p: '25' }, { x: 'A-002', n: l ? 'Product two' : 'პროდუქტი 2', u: l ? 'kg' : 'კგ', p: '12.50' }, { x: 'S-010', n: l ? 'Installation' : 'მონტაჟი', u: l ? 'hr' : 'სთ', p: '40' }], notes: ['ფასები მოიცავს დღგ-ს.', 'Prices include VAT.'] } },
    { id: 'letterhead', i: '✉', n: ['ფირმის ბლანკი / წერილი', 'Letterhead & letter'], k: 'letterhead blanki firmis blanki werili letter official oficialuri', d: ['ოფიციალური წერილი ფირმის ბლანკზე: ლოგო, რეკვიზიტები, ადრესატი, თემა, ტექსტი, ხელმოწერა და ბეჭედი.', 'Official letter on company letterhead: logo, details, addressee, subject, text, signature and stamp.'],
      cfg: { title: ['წერილი', 'Letter'], pre: 'L', letter: 1, parties: [['გამგზავნი', 'Sender'], ['ადრესატი', 'To']], pf: [null, ['name', 'addr']], sign: [['დირექტორი', 'Director']], extra: [{ k: 'subj', l: ['თემა', 'Subject'], v: '', subj: 1 }], body: ['პატივცემულო ქალბატონო / ბატონო,\n\n\n\nპატივისცემით,', 'Dear Sir or Madam,\n\n\n\nYours faithfully,'], bodyL: ['წერილის ტექსტი', 'Letter text'], notes: '' } },
    { id: 'payment-reminder', i: '⏰', n: ['შეხსენება გადახდაზე', 'Payment reminder letter'], k: 'payment reminder shexseneba davalianeba debt overdue invoice gadaxda', d: ['წერილი გადაუხდელი ინვოისების შესახებ: ცხრილი, ჯამი, ახალი ვადა. სამი შაბლონი — რბილი, მკაცრი, საბოლოო.', 'Letter about unpaid invoices: table, total and a new deadline. Three templates — friendly, firm, final.'],
      cfg: { title: ['შეხსენება', 'Payment reminder'], pre: 'RM', letter: 1, parties: [['გამგზავნი', 'Sender'], ['მოვალე', 'Debtor']], pf: [null, ['name', 'code', 'addr']], cols: ['x', 'dt', 'p'], colL: { x: ['ინვოისი №', 'Invoice no.'], dt: ['გადახდის ვადა', 'Due date'], p: ['თანხა', 'Amount'] }, amount: false, totalL: ['დავალიანება სულ', 'Total overdue'], sign: [['პატივისცემით', 'Sincerely']],
        extra: [{ k: 'subj', l: ['თემა', 'Subject'], v: ['შეხსენება დავალიანების შესახებ', 'Payment reminder'], subj: 1 }, { k: 'deadline', l: ['გადახდის ახალი ვადა', 'New deadline'], t: 'date', v: () => dAdd(7) }],
        sample: l => [{ x: 'INV-2026-014', dt: dAdd(-30), p: '1200' }],
        tpl: [{ l: ['რბილი', 'Friendly'], v: ['პატივცემულო {B},\n\nგვსურს შეგახსენოთ, რომ ქვემოთ მითითებული ანგარიშ(ებ)ის გადახდის ვადა გასულია. დავალიანების ჯამური თანხა შეადგენს {total}-ს.\n\nგთხოვთ, თანხა გადმორიცხოთ {deadline}-მდე. თუ გადახდა უკვე განხორციელებულია, გთხოვთ, უგულებელყოთ ეს წერილი.', 'Dear {B},\n\nThis is a friendly reminder that the invoice(s) below are past due. The outstanding balance is {total}.\n\nPlease make the payment by {deadline}. If you have already paid, please disregard this letter.'] },
          { l: ['მკაცრი', 'Firm'], v: ['პატივცემულო {B},\n\nჩვენი ჩანაწერებით, ქვემოთ ჩამოთვლილი ანგარიშები კვლავ გადაუხდელია — ჯამში {total}. წინა შეხსენების მიუხედავად, თანხა ჯერ არ მიგვიღია.\n\nგთხოვთ, დავალიანება დაფაროთ არაუგვიანეს {deadline}-ისა ან დაგვიკავშირდეთ გადახდის გრაფიკის შესათანხმებლად.', 'Dear {B},\n\nOur records show that the invoices below remain unpaid, totalling {total}. Despite our previous reminder, we have not received payment.\n\nPlease settle the balance no later than {deadline}, or contact us to agree a payment schedule.'] },
          { l: ['საბოლოო', 'Final'], v: ['პატივცემულო {B},\n\nეს არის საბოლოო შეხსენება {total}-ის ოდენობის დავალიანების შესახებ. თუ თანხა არ იქნება გადახდილი {deadline}-მდე, იძულებული ვიქნებით, მივმართოთ ხელშეკრულებითა და კანონმდებლობით გათვალისწინებულ ზომებს.', 'Dear {B},\n\nThis is a final notice regarding the overdue balance of {total}. If payment is not received by {deadline}, we will have to take the steps provided for by our contract and the law.'] }] } },
    { id: 'meeting-minutes', i: '🗒', n: ['სხდომის ოქმი', 'Meeting minutes'], k: 'meeting minutes oqmi skhdomis oqmi kreba agenda dgis wesrigi decisions', d: ['კრების/სხდომის ოქმი: თარიღი, ადგილი, თავმჯდომარე, დამსწრეები, დღის წესრიგი, განხილვა და გადაწყვეტილებების ცხრილი პასუხისმგებლითა და ვადით.', 'Meeting minutes: date, place, chair, attendees, agenda, discussion and a decisions table with owners and deadlines.'],
      cfg: { title: ['სხდომის ოქმი', 'Meeting minutes'], pre: 'M', parties: [], noRemember: true, cols: ['n', 'x', 'dt'], colL: { n: ['გადაწყვეტილება / დავალება', 'Decision / action'], x: ['პასუხისმგებელი', 'Owner'], dt: ['ვადა', 'Due'] }, itemsL: ['გადაწყვეტილებები', 'Decisions & actions'], sign: [['თავმჯდომარე', 'Chair'], ['მდივანი', 'Secretary']],
        extra: [{ k: 'org', l: ['ორგანიზაცია / ორგანო', 'Organisation / body'], v: '', meta: 1 }, { k: 'time', l: ['დრო', 'Time'], t: 'time', v: '11:00', meta: 1 }, { k: 'place', l: ['ადგილი', 'Place'], v: '' }, { k: 'chair', l: ['თავმჯდომარე', 'Chair'], v: '' }, { k: 'sec', l: ['მდივანი', 'Secretary'], v: '' }, { k: 'att', l: ['დამსწრეები', 'Attendees'], t: 'a', v: '' }, { k: 'agenda', l: ['დღის წესრიგი', 'Agenda'], t: 'a', v: ['1. \n2. \n3. ', '1. \n2. \n3. '] }],
        body: ['', ''], bodyL: ['განხილვა', 'Discussion'], sample: l => [{ n: l ? 'Prepare the budget draft' : 'ბიუჯეტის პროექტის მომზადება', x: '', dt: dAdd(7) }] } },
  ];

  /* ---------------- CV builder ---------------- */
  function cvBlocks(s) { return String(s || '').split(/\n\s*\n/).map(b => b.split('\n').map(x => x.trim()).filter(Boolean)).filter(b => b.length).map(([h, ...rest]) => { const [a = '', b = '', c = ''] = h.split('|').map(x => x.trim()); return { a, b, c, li: rest.map(x => x.replace(/^[-•*–]\s*/, '')) }; }); }
  function cvHTML(s) {
    const L = s.lang === 'en' ? 1 : 0, T = a => a[L], e = U.esc, acc = /^#[0-9a-f]{3,8}$/i.test(s.accent) ? s.accent : '#1d3557';
    const list = v => String(v || '').split(/[\n,;]+/).map(x => x.trim()).filter(Boolean);
    const jobs = v => cvBlocks(v).map(j => `<div class="job"><div class="jh"><b>${e(j.a)}</b>${j.b ? `<span class="co"> — ${e(j.b)}</span>` : ''}${j.c ? `<span class="dt">${e(j.c)}</span>` : ''}</div>${j.li.length ? `<ul>${j.li.map(x => `<li>${e(x)}</li>`).join('')}</ul>` : ''}</div>`).join('');
    const sec = (t, h) => (h ? `<section><h2>${e(t)}</h2>${h}</section>` : '');
    const contacts = [['✉', s.email], ['☎', s.phone], ['⌂', s.city], ['🔗', s.web], ['in', s.li]].filter(x => x[1]);
    const photo = s.photo ? `<img class="ph" src="${s.photo}" alt="">` : '';
    const skills = list(s.skills), langs = list(s.langs);
    const H = { sum: T(['შესახებ', 'Profile']), exp: T(['სამუშაო გამოცდილება', 'Experience']), edu: T(['განათლება', 'Education']), sk: T(['უნარები', 'Skills']), lg: T(['ენები', 'Languages']), ct: T(['კონტაქტი', 'Contact']) };
    const mainSecs = sec(H.sum, s.summary ? `<p>${e(s.summary)}</p>` : '') + sec(H.exp, jobs(s.exp)) + sec(H.edu, jobs(s.edu)) + (s.xT ? sec(s.xT, jobs(s.xV) || `<p>${e(s.xV)}</p>`) : '');
    let inner, css = BASE_CSS(acc) + `.cv p{margin:0 0 6px;white-space:pre-line}.cv ul{margin:3px 0 0;padding-left:16px}.cv li{margin:1px 0}.job{margin:0 0 9px;page-break-inside:avoid}.jh{display:flex;flex-wrap:wrap;gap:0 6px;align-items:baseline}.jh .dt{margin-left:auto;color:#666;font-size:9pt;white-space:nowrap}.jh .co{color:#444}.ph{object-fit:cover}`;
    if (s.tpl === 'side') {
      css += `@page{margin:0}.page.cv{padding:0;display:grid;grid-template-columns:66mm 1fr;min-height:296mm}@media print{.page.cv{min-height:296mm}}
aside{background:${acc};color:#fff;padding:14mm 7mm;font-size:9.5pt}aside h2{font-size:9pt;letter-spacing:.1em;border-bottom:1px solid rgba(255,255,255,.4);padding-bottom:3px;margin:16px 0 7px}
aside .ph{width:40mm;height:40mm;border-radius:50%;display:block;margin:0 auto 6mm;border:3px solid rgba(255,255,255,.8)}aside div{margin:0 0 4px;word-break:break-word}
.chip{display:inline-block;background:rgba(255,255,255,.16);border-radius:3px;padding:1px 6px;margin:0 3px 4px 0;font-size:8.5pt}
main{padding:14mm 12mm 12mm}main h1{font-size:24pt;color:#111}main .ti{color:${acc};font-size:12pt;font-weight:600;margin:2px 0 12px}
main h2{font-size:10.5pt;letter-spacing:.08em;color:${acc};margin:14px 0 6px;border-bottom:1.5px solid ${acc}33;padding-bottom:3px}`;
      inner = `<div class="page cv"><aside>${photo}<h2>${e(H.ct)}</h2>${contacts.map(c => `<div>${c[0]} ${e(c[1])}</div>`).join('')}${skills.length ? `<h2>${e(H.sk)}</h2>${skills.map(x => `<span class="chip">${e(x)}</span>`).join('')}` : ''}${langs.length ? `<h2>${e(H.lg)}</h2>${langs.map(x => `<div>${e(x)}</div>`).join('')}` : ''}</aside><main><h1>${e(s.name)}</h1><div class="ti">${e(s.title)}</div>${mainSecs}</main></div>`;
    } else {
      const mini = s.tpl === 'mini';
      css += `header{display:flex;gap:6mm;align-items:center;${mini ? 'border-bottom:1px solid #111;padding-bottom:6mm' : `border-bottom:3px solid ${acc};padding-bottom:5mm`};margin-bottom:5mm}
header .ph{width:30mm;height:30mm;border-radius:${mini ? '2mm' : '50%'}}header h1{font-size:${mini ? '22pt' : '24pt'};color:${mini ? '#111' : acc};${mini ? "font-family:Georgia,'Noto Serif Georgian',serif;font-weight:400" : ''}}
header .ti{font-size:11.5pt;color:#444;margin:2px 0 4px}header .ct{font-size:9pt;color:#555;display:flex;flex-wrap:wrap;gap:2px 12px}
section h2{font-size:${mini ? '9.5pt' : '11pt'};letter-spacing:.1em;color:${mini ? '#111' : acc};margin:12px 0 6px;${mini ? 'font-weight:600' : `border-bottom:1px solid ${acc}44;padding-bottom:3px`}}
.chips span{display:inline-block;border:1px solid ${mini ? '#999' : acc + '66'};border-radius:3px;padding:1px 7px;margin:0 4px 4px 0;font-size:9pt}.two{display:grid;grid-template-columns:1fr 1fr;gap:8mm}`;
      inner = `<div class="page cv"><header>${photo}<div><h1>${e(s.name)}</h1><div class="ti">${e(s.title)}</div><div class="ct">${contacts.map(c => `<span>${c[0]} ${e(c[1])}</span>`).join('')}</div></div></header>${mainSecs}<div class="two">${sec(H.sk, skills.length ? `<div class="chips">${skills.map(x => `<span>${e(x)}</span>`).join('')}</div>` : '')}${sec(H.lg, langs.map(x => `<div>${e(x)}</div>`).join(''))}</div></div>`;
    }
    return `<!doctype html><html lang="${L ? 'en' : 'ka'}"><head><meta charset="utf-8"><title>CV ${e(s.name)}</title><style>${css}</style></head><body>${inner}</body></html>`;
  }
  const cvUI = (el, U) => {
    ensureCSS();
    const L = U.L() === 'en' ? 1 : 0;
    const def = { tpl: 'side', accent: '#1d3557', lang: L ? 'en' : 'ka', name: L ? 'Nino Beridze' : 'ნინო ბერიძე', title: L ? 'Project manager' : 'პროექტების მენეჯერი', email: 'nino@example.ge', phone: '+995 5XX XX XX XX', city: L ? 'Tbilisi' : 'თბილისი', web: '', li: '', photo: '',
      summary: L ? 'Project manager with 6 years of experience in IT and retail. I lead small teams and keep projects on time and on budget.' : 'პროექტების მენეჯერი 6-წლიანი გამოცდილებით IT-სა და საცალო ვაჭრობაში. ვმართავ მცირე გუნდებს და პროექტებს ვასრულებ ვადასა და ბიუჯეტში.',
      exp: L ? 'Project manager | Example LLC | 2021 – present\n- Led a team of 8\n- Cut delivery costs by 15%\n\nAssistant | Start LLC | 2018 – 2021\n- Client communication and reporting' : 'პროექტების მენეჯერი | შპს „მაგალითი“ | 2021 – დღემდე\n- ვხელმძღვანელობდი 8-კაციან გუნდს\n- მიწოდების ხარჯი შევამცირე 15%-ით\n\nასისტენტი | შპს „სტარტი“ | 2018 – 2021\n- კლიენტებთან კომუნიკაცია და ანგარიშგება',
      edu: L ? 'BA in Business Administration | Tbilisi State University | 2014 – 2018' : 'ბიზნესის ადმინისტრირების ბაკალავრი | თბილისის სახელმწიფო უნივერსიტეტი | 2014 – 2018',
      skills: L ? 'Project planning, Excel, Jira, Negotiation, Reporting' : 'დაგეგმვა, Excel, Jira, მოლაპარაკება, ანგარიშგება', langs: L ? 'Georgian — native\nEnglish — C1\nRussian — B2' : 'ქართული — მშობლიური\nინგლისური — C1\nრუსული — B2', xT: '', xV: '' };
    const st = Object.assign({}, def, lsGet('cv', {}));
    el.innerHTML = `<div class="bz-bar"><button class="tb-btn pri" data-a="print">🖨 ${tr('ბეჭდვა / PDF', 'Print / PDF')}</button><button class="tb-btn" data-a="html">⬇ .html</button><button class="tb-btn" data-a="json">⬇ JSON</button><label class="tb-btn" style="display:inline-flex;align-items:center">⬆ JSON<input type="file" accept=".json" data-a="imp" hidden></label><span class="bz-st"></span></div>
<div class="bz"><div class="bz-form">
<details open><summary>🎨 ${tr('შაბლონი', 'Template')}</summary>${row2(fS('tpl', ['შაბლონი', 'Template'], [['side', ['გვერდითი ზოლით', 'Sidebar']], ['classic', ['კლასიკური', 'Classic']], ['mini', ['მინიმალისტური', 'Minimal']]]), fS('lang', ['სათაურების ენა', 'Heading language'], [['ka', 'ქართული'], ['en', 'English']]))}<label class="tb-f">${tr('ფერი', 'Colour')}<input type="color" data-p="accent"></label>${fImg('photo', ['ფოტო', 'Photo'])}</details>
<details open><summary>👤 ${tr('პირადი', 'Personal')}</summary>${row2(fI('name', ['სახელი, გვარი', 'Full name']), fI('title', ['პოზიცია', 'Job title']))}${row2(fI('email', ['ელ-ფოსტა', 'Email']), fI('phone', ['ტელეფონი', 'Phone']))}${row2(fI('city', ['ქალაქი', 'City']), fI('web', ['ვებსაიტი', 'Website']))}${fI('li', ['LinkedIn', 'LinkedIn'])}${fA('summary', ['მოკლედ შენ შესახებ', 'Profile summary'], 70)}</details>
<details open><summary>💼 ${tr('გამოცდილება და განათლება', 'Experience & education')}</summary><div class="tb-hint" style="margin:0 0 8px">${tr('ფორმატი: „პოზიცია | კომპანია | პერიოდი“, ქვემოთ „-“-ით პუნქტები; ჩანაწერებს შორის ცარიელი ხაზი.', 'Format: “Role | Company | Period”, then “-” bullet lines; blank line between entries.')}</div>${fA('exp', ['სამუშაო გამოცდილება', 'Experience'], 150)}${fA('edu', ['განათლება', 'Education'], 80)}</details>
<details open><summary>⭐ ${tr('უნარები და სხვა', 'Skills & more')}</summary>${fA('skills', ['უნარები (მძიმით)', 'Skills (comma separated)'], 50)}${fA('langs', ['ენები (თითო ხაზზე)', 'Languages (one per line)'], 60)}${fI('xT', ['დამატებითი სექცია — სათაური', 'Extra section — title'], 'text', ['მაგ. სერტიფიკატები', 'e.g. Certificates'])}${fA('xV', ['დამატებითი სექცია — ტექსტი', 'Extra section — text'], 60)}</details>
</div><div class="bz-pv"></div></div><div class="tb-hint">${tr(PRINT_HINT)}</div>`;
    const form = el.querySelector('.bz-form'), pv = paperView(el.querySelector('.bz-pv')); let tm = 0;
    const render = () => { pv.set(cvHTML(st)); if (!lsSet('cv', st)) lsSet('cv', { ...st, photo: '' }); };
    const ch = () => { clearTimeout(tm); tm = setTimeout(render, 160); };
    bindForm(form, st, ch); fillForm(form, st); render();
    el.querySelector('.bz-bar').addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'print') { render(); setTimeout(() => pv.print(), 120); } if (a.dataset.a === 'html') { render(); U.dl(`CV-${(st.name || 'cv').replace(/\s+/g, '-')}.html`, pv.html, 'text/html;charset=utf-8'); } if (a.dataset.a === 'json') U.dl('cv.json', JSON.stringify(st, null, 1), 'application/json'); });
    el.querySelector('[data-a=imp]').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { Object.assign(st, JSON.parse(await U.readText(f))); fillForm(form, st); render(); } catch { el.querySelector('.bz-st').textContent = tr('არასწორი JSON', 'Invalid JSON'); } e.target.value = ''; });
    return () => { clearTimeout(tm); pv.destroy(); };
  };

  /* ---------------- business card ---------------- */
  async function qrSVG(text, fg = '#000', bg = '#fff') {
    await U.lib('qr'); const q = window.qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(text)), 'Byte'); q.make();
    const n = q.getModuleCount(), m = 2; let d = ''; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) d += `M${k + m} ${r + m}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + m * 2} ${n + m * 2}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
  }
  const vcard = s => { const nm = String(s.name || '').trim().split(/\s+/); const v = ['BEGIN:VCARD', 'VERSION:3.0', `N:${nm.slice(1).join(' ')};${nm[0] || ''};;;`, `FN:${s.name || ''}`]; if (s.company) v.push('ORG:' + s.company); if (s.title) v.push('TITLE:' + s.title); if (s.phone) v.push('TEL;TYPE=CELL:' + s.phone); if (s.phone2) v.push('TEL;TYPE=WORK:' + s.phone2); if (s.email) v.push('EMAIL:' + s.email); if (s.web) v.push('URL:' + s.web); if (s.addr) v.push('ADR:;;' + s.addr + ';;;;'); v.push('END:VCARD'); return v.join('\n'); };
  function cardHTML(s, qr) {
    const e = U.esc, acc = /^#[0-9a-f]{3,8}$/i.test(s.accent) ? s.accent : '#1d3557', dark = s.tpl === 'dark';
    const logo = s.logo ? `<img class="lg" src="${s.logo}" alt="">` : '';
    const ct = [['☎', s.phone], ['☎', s.phone2], ['✉', s.email], ['🌐', s.web], ['⌂', s.addr]].filter(x => x[1]).map(x => `<div><i>${x[0]}</i>${e(x[1])}</div>`).join('');
    const front = s.tpl === 'band' ? `<div class="card f band"><div class="bd">${logo}</div><div class="tx"><div class="nm">${e(s.name)}</div><div class="tt">${e(s.title)}</div><div class="cm">${e(s.company)}</div><div class="ct">${ct}</div></div></div>` : `<div class="card f ${dark ? 'dark' : 'clean'}">${logo}<div class="nm">${e(s.name)}</div><div class="tt">${e(s.title)}</div><div class="cm">${e(s.company)}</div><div class="ct">${ct}</div></div>`;
    const showQ = (s.back === 'qr' || s.back === 'both') && qr, showL = (s.back === 'logo' || s.back === 'both') && s.logo;
    const back = `<div class="card b">${showL ? `<img class="bl" src="${s.logo}" alt="">` : ''}${!showL && s.back !== 'qr' ? `<div class="bn">${e(s.company || s.name)}</div>` : ''}${showQ ? `<div class="qr">${qr}</div>` : ''}${s.tag ? `<div class="tg">${e(s.tag)}</div>` : ''}</div>`;
    const sheet = c => `<div class="sheet${s.guides ? ' guides' : ''}">${Array(10).fill(c).join('')}</div>`;
    const css = `*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}body{margin:0;background:#e8e8e4;font-family:${FONT};color:#111}
@page{size:A4;margin:0}.pv{display:flex;flex-wrap:wrap;gap:8mm;justify-content:center;padding:8mm 0}.pv .card{box-shadow:0 3px 14px rgba(0,0,0,.25);border-radius:1.5mm}.lbl{width:100%;text-align:center;font:12px sans-serif;color:#555}
.card{width:90mm;height:50mm;position:relative;overflow:hidden;background:#fff;line-height:1.25}
.card .nm{font-size:12.5pt;font-weight:700}.card .tt{font-size:7.5pt;color:${acc};font-weight:600;letter-spacing:.08em;margin-top:.8mm}.card .cm{font-size:8pt;color:#555;margin-top:.6mm}
.card .ct{position:absolute;left:6mm;bottom:5mm;font-size:6.8pt;line-height:1.5}.card .ct i{font-style:normal;display:inline-block;width:4mm;color:${acc}}
.clean{padding:7mm 6mm;border-top:2mm solid ${acc}}.clean .lg,.dark .lg{position:absolute;top:6mm;right:6mm;max-height:12mm;max-width:26mm}
.dark{padding:7mm 6mm;background:#141418;color:#f2f2f2}.dark .cm{color:#aaa}.dark .nm{border-bottom:.6mm solid ${acc};display:inline-block;padding-bottom:.6mm}.dark .ct i{color:${acc}}
.band{display:grid;grid-template-columns:28mm 1fr}.band .bd{background:${acc};display:flex;align-items:center;justify-content:center;padding:3mm}.band .bd .lg{max-width:22mm;max-height:22mm;filter:brightness(0) invert(1)}
.band .tx{position:relative;padding:7mm 5mm}.band .ct{left:5mm}
.b{background:${dark ? '#141418' : acc};color:#fff;display:flex;align-items:center;justify-content:center;gap:5mm;padding:5mm;flex-wrap:wrap}.b .bl{max-height:16mm;max-width:40mm;${dark ? '' : 'filter:brightness(0) invert(1)'}}.b .bn{font-size:14pt;font-weight:700;letter-spacing:.04em}
.b .qr{width:26mm;height:26mm;background:#fff;padding:1mm;border-radius:1mm}.b .qr svg{width:100%;height:100%;display:block}.b .tg{width:100%;text-align:center;font-size:7pt;opacity:.9;letter-spacing:.06em}
.sheet{width:210mm;height:297mm;padding:23.5mm 15mm;display:grid;grid-template-columns:90mm 90mm;grid-auto-rows:50mm;background:#fff;margin:10px auto;box-shadow:0 2px 12px rgba(0,0,0,.15);break-after:page;page-break-after:always}
.sheet.guides .card{outline:.15mm dashed #9a9a9a;outline-offset:-.075mm}
@media print{body{background:#fff}.pv,.lbl{display:none}.sheet{margin:0;box-shadow:none}}`;
    return `<!doctype html><html><head><meta charset="utf-8"><title>${e(s.name || 'card')}</title><style>${css}</style></head><body><div class="pv"><div class="lbl">${tr('წინა მხარე', 'Front')} · ${tr('უკანა მხარე', 'Back')} · 90×50 mm</div>${front}${back}<div class="lbl">${tr('ქვემოთ — ბეჭდვის ფურცლები (10 ბარათი A4-ზე)', 'Below — print sheets (10 cards per A4)')}</div></div>${sheet(front)}${s.back !== 'none' ? sheet(back) : ''}</body></html>`;
  }
  const cardUI = (el, U) => {
    ensureCSS();
    const L = U.L() === 'en' ? 1 : 0;
    const st = Object.assign({ tpl: 'clean', accent: '#1d3557', name: L ? 'Giorgi Kapanadze' : 'გიორგი კაპანაძე', title: L ? 'Sales manager' : 'გაყიდვების მენეჯერი', company: L ? 'Example LLC' : 'შპს „მაგალითი“', phone: '+995 5XX XX XX XX', phone2: '', email: 'info@example.ge', web: 'example.ge', addr: L ? 'Tbilisi, 1 Rustaveli Ave' : 'თბილისი, რუსთაველის გამზ. 1', tag: '', logo: '', back: 'both', guides: true }, lsGet('card', {}));
    el.innerHTML = `<div class="bz-bar"><button class="tb-btn pri" data-a="print">🖨 ${tr('ბეჭდვა (10 ცალი A4-ზე)', 'Print (10 per A4)')}</button><button class="tb-btn" data-a="html">⬇ .html</button><button class="tb-btn" data-a="vcf">⬇ .vcf</button></div>
<div class="bz"><div class="bz-form">
<details open><summary>🎨 ${tr('დიზაინი', 'Design')}</summary>${row2(fS('tpl', ['შაბლონი', 'Template'], [['clean', ['სუფთა', 'Clean']], ['band', ['ფერადი ზოლი', 'Colour band']], ['dark', ['მუქი', 'Dark']]]), fS('back', ['უკანა მხარე', 'Back side'], [['both', ['ლოგო + QR', 'Logo + QR']], ['qr', ['QR vCard', 'QR vCard']], ['logo', ['ლოგო', 'Logo']], ['none', ['არ დაიბეჭდოს', 'Do not print']]]))}<label class="tb-f">${tr('ფერი', 'Colour')}<input type="color" data-p="accent"></label>${fImg('logo', ['ლოგო', 'Logo'])}${fC('guides', ['საჭრელი ხაზები', 'Cut guides'])}</details>
<details open><summary>👤 ${tr('ტექსტი', 'Text')}</summary>${row2(fI('name', ['სახელი, გვარი', 'Name']), fI('title', ['თანამდებობა', 'Title']))}${fI('company', ['კომპანია', 'Company'])}${row2(fI('phone', ['მობილური', 'Mobile']), fI('phone2', ['სამსახურის ტელ.', 'Work phone']))}${row2(fI('email', ['ელ-ფოსტა', 'Email']), fI('web', ['ვებსაიტი', 'Website']))}${fI('addr', ['მისამართი', 'Address'])}${fI('tag', ['სლოგანი (უკანა მხარე)', 'Tagline (back)'])}</details>
<div class="tb-hint">${tr('QR კოდში იწერება vCard — ტელეფონით დასკანერებისას კონტაქტი პირდაპირ შეინახება. დაბეჭდე ორმხრივად (Flip on long edge) ან ორი ფურცელი ცალ-ცალკე.', 'The QR holds a vCard — scanning saves the contact. Print double-sided (flip on long edge) or as two separate sheets.')}</div>
</div><div class="bz-pv"></div></div><div class="tb-hint">${tr('ბეჭდვისას მასშტაბი უნდა იყოს 100% (Actual size), რომ ბარათი ზუსტად 90×50 მმ იყოს.', 'Print at 100% scale (Actual size) so each card is exactly 90×50 mm.')}</div>`;
    const form = el.querySelector('.bz-form'), pv = paperView(el.querySelector('.bz-pv')); let tm = 0, seq = 0;
    const render = async () => { const my = ++seq; let q = ''; if (st.back === 'qr' || st.back === 'both') { try { q = await qrSVG(vcard(st)); } catch { } } if (my !== seq) return; pv.set(cardHTML(st, q)); if (!lsSet('card', st)) lsSet('card', { ...st, logo: '' }); };
    const ch = () => { clearTimeout(tm); tm = setTimeout(render, 200); };
    bindForm(form, st, ch); fillForm(form, st); render();
    el.querySelector('.bz-bar').addEventListener('click', async e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'print') { await render(); setTimeout(() => pv.print(), 150); } if (a.dataset.a === 'html') { await render(); U.dl('business-cards.html', pv.html, 'text/html;charset=utf-8'); } if (a.dataset.a === 'vcf') U.dl(`${(st.name || 'contact').replace(/\s+/g, '_')}.vcf`, vcard(st), 'text/vcard'); });
    return () => { clearTimeout(tm); pv.destroy(); };
  };

  /* ---------------- timesheet ---------------- */
  const WD = [['ორშ', 'Mon'], ['სამ', 'Tue'], ['ოთხ', 'Wed'], ['ხუთ', 'Thu'], ['პარ', 'Fri'], ['შაბ', 'Sat'], ['კვი', 'Sun']];
  const MON = [['იანვარი', 'January'], ['თებერვალი', 'February'], ['მარტი', 'March'], ['აპრილი', 'April'], ['მაისი', 'May'], ['ივნისი', 'June'], ['ივლისი', 'July'], ['აგვისტო', 'August'], ['სექტემბერი', 'September'], ['ოქტომბერი', 'October'], ['ნოემბერი', 'November'], ['დეკემბერი', 'December']];
  function tsCalc(s) {
    const [y, mo] = (s.month || U.today().slice(0, 7)).split('-').map(Number), n = new Date(y, mo, 0).getDate(), norm = num(s.norm) || 8, days = [];
    let tot = 0, reg = 0, ot = 0, wd = 0;
    for (let d = 1; d <= n; d++) { const dt = new Date(y, mo - 1, d), w = (dt.getDay() + 6) % 7, h = num((s.h || {})[d]); const o = Math.max(0, h - norm); tot += h; ot += o; reg += h - o; if (h > 0) wd++; days.push({ d, w, h, o, r: h - o }); }
    const rate = num(s.rate), mul = num(s.mul) || 1, gross = reg * rate + ot * rate * mul, pen = gross * num(s.pen) / 100, tax = (gross - pen) * num(s.tax) / 100;
    return { y, mo, n, days, tot, reg, ot, wd, gross, pen, tax, net: gross - pen - tax, rate, mul };
  }
  function tsHTML(s) {
    const L = s.lang === 'en' ? 1 : 0, T = a => a[L], e = U.esc, c = tsCalc(s), acc = '#1d3557';
    const css = BASE_CSS(acc) + `table{width:100%;border-collapse:collapse;font-size:9.5pt}th,td{border:1px solid #ccc;padding:3px 6px}th{background:${acc};color:#fff;text-align:left}td.r,th.r{text-align:right}tr.we td{background:#f3f3f0;color:#777}.kv{margin:10px 0 0 auto;width:90mm;font-size:10pt}.kv div{display:flex;justify-content:space-between;padding:2px 0}.kv .g{font-weight:700;border-top:2px solid #111;margin-top:4px;padding-top:4px}
.hd{display:flex;justify-content:space-between;gap:12px;border-bottom:2px solid ${acc};padding-bottom:8px;margin-bottom:10px;font-size:10pt}.sg{display:flex;gap:30px;margin-top:26px}.sg div{flex:1;border-top:1px solid #333;padding-top:3px;font-size:9pt}`;
    const rows = c.days.map(x => `<tr${x.w > 4 ? ' class="we"' : ''}><td>${U.pad(x.d)}.${U.pad(c.mo)}</td><td>${e(T(WD[x.w]))}</td><td class="r">${x.h ? fq(x.h) : ''}</td><td class="r">${x.r ? fq(x.r) : ''}</td><td class="r">${x.o ? fq(x.o) : ''}</td></tr>`).join('');
    const m = v => fm(v) + ' ₾';
    return `<!doctype html><html><head><meta charset="utf-8"><title>${e(T(['ტაბელი', 'Timesheet']) + ' ' + (s.emp || '') + ' ' + s.month)}</title><style>${css}</style></head><body><div class="page"><div class="hd"><div><h1>${e(T(['სამუშაო დროის აღრიცხვის ტაბელი', 'Timesheet']))}</h1><div>${e(s.company || '')}</div></div><div style="text-align:right">${e(T(MON[c.mo - 1]))} ${c.y}<br><b>${e(s.emp || '')}</b><br>${e(s.pos || '')}</div></div>
<table><tr><th>${e(T(['თარიღი', 'Date']))}</th><th>${e(T(['დღე', 'Day']))}</th><th class="r">${e(T(['საათი', 'Hours']))}</th><th class="r">${e(T(['ნორმა', 'Regular']))}</th><th class="r">${e(T(['ზეგანაკვ.', 'Overtime']))}</th></tr>${rows}<tr><th colspan="2">${e(T(['სულ', 'Total']))}</th><th class="r">${fq(c.tot)}</th><th class="r">${fq(c.reg)}</th><th class="r">${fq(c.ot)}</th></tr></table>
<div class="kv"><div><span>${e(T(['ნამუშევარი დღეები', 'Days worked']))}</span><span>${c.wd}</span></div>${c.rate ? `<div><span>${e(T(['საათობრივი განაკვეთი', 'Hourly rate']))}</span><span>${m(c.rate)}</span></div><div><span>${e(T(['ნორმის ანაზღაურება', 'Regular pay']))}</span><span>${m(c.reg * c.rate)}</span></div><div><span>${e(T(['ზეგანაკვეთური', 'Overtime pay']))} ×${fq(c.mul)}</span><span>${m(c.ot * c.rate * c.mul)}</span></div><div class="g"><span>${e(T(['დარიცხული (ბრუტო)', 'Gross pay']))}</span><span>${m(c.gross)}</span></div>${num(s.pen) ? `<div><span>${e(T(['საპენსიო', 'Pension']))} ${fq(num(s.pen))}%</span><span>−${m(c.pen)}</span></div>` : ''}${num(s.tax) ? `<div><span>${e(T(['საშემოსავლო', 'Income tax']))} ${fq(num(s.tax))}%</span><span>−${m(c.tax)}</span></div>` : ''}<div class="g"><span>${e(T(['ხელზე (ნეტო)', 'Net pay']))}</span><span>${m(c.net)}</span></div>` : ''}</div>
<div class="sg"><div>${e(T(['თანამშრომელი', 'Employee']))}</div><div>${e(T(['ხელმძღვანელი', 'Manager']))}</div></div></div></body></html>`;
  }
  const tsUI = (el, U) => {
    ensureCSS();
    const st = Object.assign({ lang: U.L() === 'en' ? 'en' : 'ka', emp: '', pos: '', company: '', month: U.today().slice(0, 7), rate: '10', norm: '8', mul: '1.5', pen: '2', tax: '20', h: {} }, lsGet('ts', {}));
    el.innerHTML = `<div class="bz-bar"><button class="tb-btn pri" data-a="print">🖨 ${tr('ბეჭდვა / PDF', 'Print / PDF')}</button><button class="tb-btn" data-a="html">⬇ .html</button><button class="tb-btn" data-a="csv">⬇ CSV</button><button class="tb-btn" data-a="fill">${tr('სამუშაო დღეები = ნორმა', 'Fill weekdays')}</button><button class="tb-btn" data-a="clear">${tr('გასუფთავება', 'Clear')}</button></div>
<div class="bz"><div class="bz-form"><details open><summary>👤 ${tr('თანამშრომელი', 'Employee')}</summary>${row2(fI('emp', ['სახელი, გვარი', 'Name']), fI('pos', ['თანამდებობა', 'Position']))}${row2(fI('company', ['ორგანიზაცია', 'Company']), fI('month', ['თვე', 'Month'], 'month'))}${fS('lang', ['ენა', 'Language'], [['ka', 'ქართული'], ['en', 'English']])}</details>
<details open><summary>🗓 ${tr('საათები დღეების მიხედვით', 'Hours per day')}</summary><div class="bz-cal"></div></details>
<details open><summary>💰 ${tr('ანაზღაურება', 'Pay')}</summary>${row2(fI('rate', ['საათის განაკვეთი ₾', 'Hourly rate ₾']), fI('norm', ['ნორმა დღეში (სთ)', 'Normal hours/day']))}${row2(fI('mul', ['ზეგანაკვ. კოეფიციენტი', 'Overtime multiplier']), fI('pen', ['საპენსიო (დასაქმებულის) %', 'Pension (employee) %']))}${fI('tax', ['საშემოსავლო %', 'Income tax %'])}<div class="tb-hint">${tr('ზეგანაკვეთური = დღის ნორმაზე მეტი საათები. შრომის კოდექსით ზეგანაკვეთური ანაზღაურდება გაზრდილი განაკვეთით, რომელსაც მხარეები თანხმდებიან — კოეფიციენტი შეცვლადია. დასაქმებულის საპენსიო 2% და საშემოსავლო 20% (საპენსიოს გამოკლების შემდეგ) — ნაგულისხმევი, შეცვლადი. დამსაქმებელი დამატებით იხდის 2%-ს (+ სახელმწიფო 2%), რაც ხელფასს არ აკლდება.', 'Overtime = hours above the daily norm. Georgian labour law pays overtime at an increased rate agreed by the parties — the multiplier is editable. Employee pension 2% and income tax 20% (after pension) are editable defaults. The employer pays another 2% on top (+2% state), which is not deducted from pay.')}</div></details>
<div class="tb-kv-box"></div></div><div class="bz-pv"></div></div>`;
    const form = el.querySelector('.bz-form'), cal = el.querySelector('.bz-cal'), kvb = el.querySelector('.tb-kv-box'), pv = paperView(el.querySelector('.bz-pv')); let tm = 0;
    const drawCal = () => { const c = tsCalc(st), first = (new Date(c.y, c.mo - 1, 1).getDay() + 6) % 7; cal.innerHTML = WD.map(w => `<b>${tr(w)}</b>`).join('') + '<span></span>'.repeat(first) + c.days.map(x => `<div class="${x.w > 4 ? 'we' : ''}">${x.d}<input inputmode="decimal" data-d="${x.d}" value="${esc((st.h || {})[x.d] ?? '')}"></div>`).join(''); };
    const render = () => { const c = tsCalc(st); pv.set(tsHTML(st)); kvb.innerHTML = `<table class="tb-kv"><tr><td>${tr('სულ საათი', 'Total hours')}</td><td>${fq(c.tot)}</td></tr><tr><td>${tr('ზეგანაკვეთური', 'Overtime')}</td><td>${fq(c.ot)}</td></tr><tr><td>${tr('ბრუტო', 'Gross')}</td><td>${fm(c.gross)} ₾</td></tr><tr class="big"><td>${tr('ხელზე', 'Net')}</td><td>${fm(c.net)} ₾</td></tr></table>`; lsSet('ts', st); };
    const ch = p => { if (p === 'month') { st.h = {}; drawCal(); } clearTimeout(tm); tm = setTimeout(render, 150); };
    bindForm(form, st, ch);
    cal.addEventListener('input', e => { const d = e.target.dataset.d; if (d) { st.h = st.h || {}; st.h[d] = e.target.value; ch(); } });
    el.querySelector('.bz-bar').addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a, c = tsCalc(st);
      if (k === 'fill') { st.h = {}; c.days.forEach(x => { if (x.w < 5) st.h[x.d] = String(num(st.norm) || 8); }); drawCal(); render(); }
      if (k === 'clear') { st.h = {}; drawCal(); render(); }
      if (k === 'print') { render(); setTimeout(() => pv.print(), 120); }
      if (k === 'html') { render(); U.dl(`timesheet-${st.month}.html`, pv.html, 'text/html;charset=utf-8'); }
      if (k === 'csv') U.dl(`timesheet-${st.month}.csv`, '\ufeffdate,day,hours,regular,overtime\n' + c.days.map(x => `${c.y}-${U.pad(c.mo)}-${U.pad(x.d)},${WD[x.w][1]},${x.h},${x.r},${x.o}`).join('\n'), 'text/csv');
    });
    fillForm(form, st); drawCal(); render();
    return () => { clearTimeout(tm); pv.destroy(); };
  };

  add('business', [
    ...DOCS.map(x => ({ id: x.id, i: x.i, n: x.n, k: x.k + ' pdf print document dokumenti', d: x.d, ui: docUI(Object.assign({ id: x.id }, x.cfg)) })),
    { id: 'cv-builder', i: '🧑‍💼', n: ['CV / რეზიუმეს შემქმნელი', 'CV / résumé builder'], k: 'cv resume rezume avtobiografia cv builder shemqmneli job samushao pdf', d: ['შექმენი CV სამი შაბლონით (გვერდითი ზოლი, კლასიკური, მინიმალისტური): ფოტო, გამოცდილება, განათლება, უნარები, ენები. ბეჭდე PDF-ად; მონაცემები ინახება ბრაუზერში.', 'Build a CV with three templates (sidebar, classic, minimal): photo, experience, education, skills, languages. Print to PDF; data is kept in your browser.'], ui: cvUI },
    { id: 'business-card', i: '📇', n: ['სავიზიტო ბარათი', 'Business card'], k: 'business card savizito barati vizitka vcard qr print 90x50', d: ['სავიზიტო ბარათი 90×50 მმ: წინა და უკანა მხარე, 3 შაბლონი, ლოგო და QR vCard. იბეჭდება 10 ცალი A4 ფურცელზე საჭრელი ხაზებით.', 'Business card 90×50 mm: front and back, 3 templates, logo and QR vCard. Prints 10 per A4 sheet with cut guides.'], ui: cardUI },
    { id: 'timesheet', i: '⏱', n: ['სამუშაო დროის ტაბელი', 'Timesheet'], k: 'timesheet tabeli samushao dro saatebi hours overtime zeganakveturi salary xelfasi', d: ['თვის ტაბელი: საათები დღეების მიხედვით, ზეგანაკვეთური, ანაზღაურება, საპენსიო და საშემოსავლო (შეცვლადი %). ბეჭდვა და CSV.', 'Monthly timesheet: hours per day, overtime, pay, pension and income tax (editable %). Print or export CSV.'], ui: tsUI },
  ]);

  /* ================= FILE TOOLS ================= */
  function md5(u8) {
    const K = new Int32Array(64), Sx = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
    let a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476; const M = new Int32Array(16);
    const blk = (s, o) => {
      for (let i = 0; i < 16; i++) { const j = o + i * 4; M[i] = s[j] | (s[j + 1] << 8) | (s[j + 2] << 16) | (s[j + 3] << 24); }
      let A = a0, B = b0, Cc = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g; if (i < 16) { F = (B & Cc) | (~B & D); g = i; } else if (i < 32) { F = (D & B) | (~D & Cc); g = (5 * i + 1) & 15; } else if (i < 48) { F = B ^ Cc ^ D; g = (3 * i + 5) & 15; } else { F = Cc ^ (B | ~D); g = (7 * i) & 15; }
        const sh = Sx[(i >> 4) * 4 + (i & 3)]; F = (F + A + K[i] + M[g]) | 0; A = D; D = Cc; Cc = B; B = (B + ((F << sh) | (F >>> (32 - sh)))) | 0;
      }
      a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + Cc) | 0; d0 = (d0 + D) | 0;
    };
    const n = u8.length, full = n - (n % 64); for (let o = 0; o < full; o += 64) blk(u8, o);
    const rem = n - full, tl = rem < 56 ? 64 : 128, t = new Uint8Array(tl); t.set(u8.subarray(full)); t[rem] = 0x80;
    const dv = new DataView(t.buffer), bits = n * 8; dv.setUint32(tl - 8, bits >>> 0, true); dv.setUint32(tl - 4, Math.floor(bits / 4294967296), true);
    for (let o = 0; o < tl; o += 64) blk(t, o);
    return [a0, b0, c0, d0].map(x => [0, 8, 16, 24].map(s => ((x >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
  }
  let CRCT = null;
  function crc32(u8) { if (!CRCT) { CRCT = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRCT[i] = c >>> 0; } } let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRCT[(c ^ u8[i]) & 255] ^ (c >>> 8); return ((c ^ 0xFFFFFFFF) >>> 0).toString(16).padStart(8, '0'); }
  const slice = async (f, a, b) => new Uint8Array(await (f.slice(a, b).arrayBuffer ? f.slice(a, b).arrayBuffer() : U.readBuf(f.slice(a, b))));
  const baseN = n => String(n || 'file').replace(/\.[^.]*$/, ''), extN = n => ((/\.([^.\/]+)$/.exec(n || '') || [])[1] || '').toLowerCase();
  const natCmp = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

  /* magic-byte sniffing */
  const TEXT_EXT = 'txt csv tsv md markdown log ini cfg conf js mjs cjs ts tsx jsx css scss json xml html htm svg yml yaml py java c cpp h hpp cs php rb go rs sh bat cmd ps1 sql srt vtt sub tex vcf ics toml env gitignore properties kt swift lua pl r m rtf'.split(' ');
  function sniff(u) {
    const at = (o, s) => { if (o + s.length > u.length) return false; for (let i = 0; i < s.length; i++) { const c = typeof s === 'string' ? s.charCodeAt(i) : s[i]; if (u[o + i] !== c) return false; } return true; };
    const as = (o, n) => String.fromCharCode(...u.subarray(o, o + n));
    const R = (ext, mime, label, alt = []) => ({ ext, mime, label, alt: [ext, ...alt] });
    if (at(0, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])) return R('png', 'image/png', 'PNG image', ['apng']);
    if (at(0, [0xFF, 0xD8, 0xFF])) return R('jpg', 'image/jpeg', 'JPEG image', ['jpeg', 'jpe', 'jfif']);
    if (at(0, 'GIF87a') || at(0, 'GIF89a')) return R('gif', 'image/gif', 'GIF image');
    if (at(0, 'RIFF') && u.length > 12) { const t = as(8, 4); if (t === 'WEBP') return R('webp', 'image/webp', 'WebP image'); if (t === 'WAVE') return R('wav', 'audio/wav', 'WAV audio'); if (t === 'AVI ') return R('avi', 'video/x-msvideo', 'AVI video'); }
    if (u.length > 12 && at(4, 'ftyp')) { const b = as(8, 4).trim(); if (/^(heic|heix|hevc|heim|heis|mif1|msf1)$/.test(b)) return R('heic', 'image/heic', 'HEIC/HEIF image', ['heif']); if (/^avi[fs]$/.test(b)) return R('avif', 'image/avif', 'AVIF image'); if (b === 'qt') return R('mov', 'video/quicktime', 'QuickTime video'); if (/^M4[AB]$/.test(b)) return R('m4a', 'audio/mp4', 'MPEG-4 audio', ['m4b', 'aac']); if (b === 'M4V') return R('m4v', 'video/x-m4v', 'M4V video', ['mp4']); if (/^3g/.test(b)) return R('3gp', 'video/3gpp', '3GP video', ['3g2']); if (b === 'crx') return R('cr3', 'image/x-canon-cr3', 'Canon RAW'); return R('mp4', 'video/mp4', 'MP4 video', ['m4v', 'm4a']); }
    if (at(0, '%PDF')) return R('pdf', 'application/pdf', 'PDF document', ['ai']);
    if (at(0, [0x50, 0x4B]) && (at(2, [3, 4]) || at(2, [5, 6]) || at(2, [7, 8]))) {
      const s = new TextDecoder('latin1').decode(u.subarray(0, 65536));
      if (/mimetypeapplication\/epub\+zip/.test(s)) return R('epub', 'application/epub+zip', 'EPUB e-book');
      const od = /mimetypeapplication\/vnd\.oasis\.opendocument\.(text|spreadsheet|presentation|graphics)/.exec(s); if (od) { const m = { text: 'odt', spreadsheet: 'ods', presentation: 'odp', graphics: 'odg' }[od[1]]; return R(m, 'application/vnd.oasis.opendocument.' + od[1], 'OpenDocument ' + od[1]); }
      if (/AndroidManifest\.xml/.test(s)) return R('apk', 'application/vnd.android.package-archive', 'Android app (APK)');
      if (/word\//.test(s)) return R('docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'Word document (DOCX)', ['docm', 'dotx']);
      if (/xl\//.test(s)) return R('xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Excel workbook (XLSX)', ['xlsm', 'xltx']);
      if (/ppt\//.test(s)) return R('pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'PowerPoint (PPTX)', ['ppsx', 'pptm']);
      if (/\[Content_Types\]\.xml/.test(s)) return R('docx', 'application/zip', 'Office Open XML document', ['xlsx', 'pptx', 'vsdx', '3mf']);
      if (/META-INF\/MANIFEST\.MF/.test(s)) return R('jar', 'application/java-archive', 'Java archive (JAR)', ['war', 'zip']);
      return R('zip', 'application/zip', 'ZIP archive', ['cbz', 'xpi', 'kmz', 'sketch']);
    }
    if (at(0, [0x52, 0x61, 0x72, 0x21, 0x1A, 0x07])) return R('rar', 'application/vnd.rar', 'RAR archive', ['cbr']);
    if (at(0, [0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C])) return R('7z', 'application/x-7z-compressed', '7-Zip archive');
    if (at(0, [0x1F, 0x8B])) return R('gz', 'application/gzip', 'GZIP archive', ['tgz', 'svgz']);
    if (at(0, 'BZh')) return R('bz2', 'application/x-bzip2', 'BZIP2 archive', ['tbz2']);
    if (at(0, [0xFD, 0x37, 0x7A, 0x58, 0x5A, 0])) return R('xz', 'application/x-xz', 'XZ archive', ['txz']);
    if (at(0, [0x28, 0xB5, 0x2F, 0xFD])) return R('zst', 'application/zstd', 'Zstandard archive');
    if (at(257, 'ustar')) return R('tar', 'application/x-tar', 'TAR archive');
    if (at(0, [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1])) return R('doc', 'application/x-ole-storage', 'Legacy MS Office (DOC/XLS/PPT/MSI)', ['xls', 'ppt', 'msg', 'msi', 'vsd', 'pub']);
    if (at(0, 'SQLite format 3')) return R('sqlite', 'application/vnd.sqlite3', 'SQLite database', ['db', 'sqlite3', 'db3']);
    if (at(0, 'ID3')) return R('mp3', 'audio/mpeg', 'MP3 audio');
    if (u[0] === 0xFF && (u[1] & 0xE0) === 0xE0) return (u[1] & 0x06) === 0 ? R('aac', 'audio/aac', 'AAC audio (ADTS)') : R('mp3', 'audio/mpeg', 'MP3 audio');
    if (at(0, 'fLaC')) return R('flac', 'audio/flac', 'FLAC audio');
    if (at(0, 'OggS')) return R('ogg', 'audio/ogg', 'Ogg media', ['oga', 'ogv', 'opus']);
    if (at(0, [0x1A, 0x45, 0xDF, 0xA3])) return /webm/.test(as(0, Math.min(64, u.length))) ? R('webm', 'video/webm', 'WebM video') : R('mkv', 'video/x-matroska', 'Matroska video', ['mka', 'mks']);
    if (at(0, 'MThd')) return R('mid', 'audio/midi', 'MIDI', ['midi']);
    if (at(0, 'FLV')) return R('flv', 'video/x-flv', 'Flash video');
    if (at(0, 'MZ')) return R('exe', 'application/vnd.microsoft.portable-executable', 'Windows executable (EXE/DLL)', ['dll', 'sys', 'scr', 'com', 'ocx', 'cpl']);
    if (at(0, [0x7F, 0x45, 0x4C, 0x46])) return R('elf', 'application/x-elf', 'Linux executable (ELF)', ['so', 'o', '']);
    if (at(0, [0xCA, 0xFE, 0xBA, 0xBE])) return R('class', 'application/java-vm', 'Java class / Mach-O fat binary');
    if (at(0, [0xFE, 0xED, 0xFA, 0xCE]) || at(0, [0xFE, 0xED, 0xFA, 0xCF]) || at(0, [0xCF, 0xFA, 0xED, 0xFE]) || at(0, [0xCE, 0xFA, 0xED, 0xFE])) return R('macho', 'application/x-mach-binary', 'macOS executable (Mach-O)', ['dylib', '']);
    if (at(0, [0, 0x61, 0x73, 0x6D])) return R('wasm', 'application/wasm', 'WebAssembly');
    if (at(0, 'BM') && u.length > 18 && [12, 40, 52, 56, 64, 108, 124].includes(u[14])) return R('bmp', 'image/bmp', 'BMP image', ['dib']);
    if (at(0, [0, 0, 1, 0]) && u[4] > 0) return R('ico', 'image/x-icon', 'Icon (ICO)');
    if (at(0, [0, 0, 2, 0]) && u[4] > 0) return R('cur', 'image/x-icon', 'Cursor (CUR)');
    if (at(0, [0x49, 0x49, 0x2A, 0]) || at(0, [0x4D, 0x4D, 0, 0x2A])) return R('tif', 'image/tiff', 'TIFF image (or camera RAW)', ['tiff', 'dng', 'nef', 'cr2', 'arw', 'orf']);
    if (at(0, '8BPS')) return R('psd', 'image/vnd.adobe.photoshop', 'Photoshop document', ['psb']);
    if (at(0, 'wOFF')) return R('woff', 'font/woff', 'WOFF font');
    if (at(0, 'wOF2')) return R('woff2', 'font/woff2', 'WOFF2 font');
    if (at(0, [0, 1, 0, 0, 0])) return R('ttf', 'font/ttf', 'TrueType font', ['ttc']);
    if (at(0, 'OTTO')) return R('otf', 'font/otf', 'OpenType font');
    if (at(0, '{\\rtf')) return R('rtf', 'application/rtf', 'Rich Text (RTF)');
    if (at(0, '%!PS')) return R('ps', 'application/postscript', 'PostScript', ['eps']);
    if (at(0, [0x4C, 0, 0, 0, 1, 0x14, 2, 0])) return R('lnk', 'application/x-ms-shortcut', 'Windows shortcut');
    if (at(0x8001, 'CD001')) return R('iso', 'application/x-iso9660-image', 'ISO disk image');
    if (at(0, 'd8:announce') || at(0, 'd13:announce')) return R('torrent', 'application/x-bittorrent', 'Torrent');
    if (at(0, [0, 0, 0, 0x0C, 0x6A, 0x50, 0x20, 0x20])) return R('jp2', 'image/jp2', 'JPEG 2000');
    if (at(0, 'BEGIN:VCARD')) return R('vcf', 'text/vcard', 'vCard contact');
    if (at(0, 'BEGIN:VCALENDAR')) return R('ics', 'text/calendar', 'iCalendar');
    if (at(0, [0xFF, 0xFE]) || at(0, [0xFE, 0xFF])) return R('txt', 'text/plain', 'UTF-16 text', TEXT_EXT);
    const head = u.subarray(0, 8192); if (head.length && !head.includes(0)) {
      let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(head, { stream: true }); } catch { t = null; }
      if (t === null) { let hi = 0; for (const b of head) if (b > 127) hi++; if (hi / head.length > 0.3) return null; t = new TextDecoder('latin1').decode(head); }
      const s = t.replace(/^\ufeff/, '').trimStart().toLowerCase();
      if (s.startsWith('<?xml') || s.startsWith('<svg')) return /<svg[\s>]/.test(s) ? R('svg', 'image/svg+xml', 'SVG image') : R('xml', 'application/xml', 'XML', ['gpx', 'kml', 'plist', 'xsd', 'rss', 'xaml', 'csproj', 'config']);
      if (/^<!doctype html|^<html|^<head|^<!--/.test(s)) return R('html', 'text/html', 'HTML', ['htm', 'xhtml']);
      if (/^[{[]/.test(s)) { try { JSON.parse(new TextDecoder().decode(u)); return R('json', 'application/json', 'JSON', ['geojson', 'map', 'ipynb']); } catch { } }
      if (s.startsWith('#!')) return R('sh', 'text/x-shellscript', 'Script (shebang)', ['py', 'pl', 'rb', 'js', '']);
      return R('txt', 'text/plain', t.charCodeAt(0) === 0xfeff || /[^\x00-\x7f]/.test(t) ? 'Text (UTF-8)' : 'Text (ASCII)', TEXT_EXT);
    }
    return null;
  }
  const EXT_EQ = { jpeg: 'jpg', tiff: 'tif', htm: 'html' };

  /* text-encoding helpers */
  const ENCS = ['utf-8', 'windows-1251', 'koi8-r', 'ibm866', 'x-mac-cyrillic', 'iso-8859-5', 'windows-1252', 'iso-8859-1', 'iso-8859-15', 'windows-1250', 'iso-8859-2', 'windows-1253', 'iso-8859-7', 'windows-1254', 'windows-1257', 'koi8-u', 'utf-16le', 'utf-16be', 'gbk', 'big5', 'shift_jis', 'euc-kr'];
  const scr = c => (c >= 0x41 && c <= 0x5A) || (c >= 0x61 && c <= 0x7A) || (c >= 0xC0 && c <= 0x24F) ? 1 : c >= 0x400 && c <= 0x4FF ? 2 : c >= 0x370 && c <= 0x3FF ? 3 : c >= 0x10A0 && c <= 0x10FF ? 4 : 0;
  function encScore(s) {
    let sc = 0, n = 0, pS = 0, pLow = false;
    for (const ch of s.slice(0, 60000)) {
      const c = ch.codePointAt(0), sS = scr(c); n++;
      if (c === 0xFFFD) sc -= 10;
      else if (c < 32) sc += c === 9 || c === 10 || c === 13 ? 1 : -6;
      else if (!sS) sc += c < 128 ? 1 : (c >= 0x2010 && c <= 0x203A) || [0xA0, 0xAB, 0xBB, 0x2116, 0xA9, 0xB0].includes(c) ? 0 : -2;
      else { const low = sS === 4 || ch !== ch.toUpperCase(); sc += sS === 1 ? (c < 128 ? 1 : 0.5) : low ? 2 : 0.8; if (pS && pS !== sS) sc -= 4; if (pS === sS && pLow && !low) sc -= 3; }
      pS = sS; pLow = sS === 4 || (sS ? ch !== ch.toUpperCase() : false);
    }
    return sc / Math.max(1, n);
  }
  function guessEnc(u) {
    if (u[0] === 0xEF && u[1] === 0xBB && u[2] === 0xBF) return [['utf-8', 99, 'BOM']];
    if (u[0] === 0xFF && u[1] === 0xFE) return [['utf-16le', 99, 'BOM']]; if (u[0] === 0xFE && u[1] === 0xFF) return [['utf-16be', 99, 'BOM']];
    const smp = u.subarray(0, 200000);
    try { new TextDecoder('utf-8', { fatal: true }).decode(smp, { stream: smp.length < u.length }); return [['utf-8', 99, tr('სწორი UTF-8', 'valid UTF-8')]]; } catch { }
    let z0 = 0, z1 = 0; for (let i = 0; i < Math.min(smp.length, 4000); i++) if (!smp[i]) (i & 1 ? z1++ : z0++);
    if (z1 > 200 && z1 > z0 * 4) return [['utf-16le', 90, '']]; if (z0 > 200 && z0 > z1 * 4) return [['utf-16be', 90, '']];
    return ENCS.filter(e => !/^utf|gbk|big5|shift|euc/.test(e)).map(e => { try { return [e, encScore(new TextDecoder(e).decode(smp)), '']; } catch { return [e, -99, '']; } }).sort((a, b) => b[1] - a[1]);
  }
  function revMap(enc) { const d = new TextDecoder(enc), m = new Map(); for (let b = 0; b < 256; b++) { const ch = d.decode(new Uint8Array([b])); if (ch !== '\ufffd' && !m.has(ch)) m.set(ch, b); } return m; }

  /* line diff (LCS) */
  function lineDiff(a, b) {
    let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++;
    let s = 0; while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
    const A2 = a.slice(p, a.length - s), B2 = b.slice(p, b.length - s), n = A2.length, m = B2.length;
    if (n * m > 6e6) return null;
    const W = m + 1, dp = new Int32Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i * W + j] = A2[i] === B2[j] ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
    const out = []; for (let i = 0; i < p; i++) out.push([' ', a[i], i + 1, i + 1]);
    let i = 0, j = 0; while (i < n || j < m) { if (i < n && j < m && A2[i] === B2[j]) { out.push([' ', A2[i], p + i + 1, p + j + 1]); i++; j++; } else if (j < m && (i >= n || dp[i * W + j + 1] >= dp[(i + 1) * W + j])) { out.push(['+', B2[j], 0, p + j + 1]); j++; } else { out.push(['-', A2[i], p + i + 1, 0]); i++; } }
    for (let k = 0; k < s; k++) out.push([' ', a[a.length - s + k], a.length - s + k + 1, b.length - s + k + 1]);
    return out;
  }
  function diffHTML(d, ctx = 2) {
    const keep = new Uint8Array(d.length); d.forEach((x, i) => { if (x[0] !== ' ') for (let k = Math.max(0, i - ctx); k <= Math.min(d.length - 1, i + ctx); k++) keep[k] = 1; });
    let h = '', gap = false, shown = 0; for (let i = 0; i < d.length && shown < 4000; i++) { if (!keep[i]) { if (!gap) h += `<span class="s">⋯</span>`; gap = true; continue; } gap = false; shown++; const [t, s, la, lb] = d[i]; h += `<span class="${t === '+' ? 'a' : t === '-' ? 'd' : 's'}">${t} ${String(t === '+' ? lb : la).padStart(5)}  ${U.esc(s)}</span>`; }
    return h;
  }

  /* simple CSV record splitter that keeps quoted newlines */
  function csvRecords(t) { const out = []; let st = 0, q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '"') q = !q; else if (c === '\n' && !q) { out.push(t.slice(st, i).replace(/\r$/, '')); st = i + 1; } } if (st < t.length) out.push(t.slice(st).replace(/\r$/, '')); while (out.length && out[out.length - 1] === '') out.pop(); return out; }
  const utf8Len = s => { let n = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c >= 0xD800 && c <= 0xDBFF ? (i++, 4) : 3; } return n; };
  const fileInput = (attrs = '', l = ['ფაილი', 'File']) => `<label class="tb-f">${esc(tr(l))}<input type="file" ${attrs}></label>`;

  /* ---------- zip-extract ---------- */
  const zipExtractUI = (el, U) => {
    ensureCSS(); const urls = []; let zip = null, ents = [];
    el.innerHTML = fileInput('accept=".zip,.docx,.xlsx,.pptx,.odt,.ods,.epub,.jar,.apk,.cbz,application/zip"', ['ZIP არქივი (ასევე DOCX/XLSX/EPUB/APK)', 'ZIP archive (also DOCX/XLSX/EPUB/APK)']) + `<div class="fx-row"><label class="tb-f">${tr('ფილტრი', 'Filter')}<input type="text" data-k="q" placeholder="${tr('მაგ. .jpg', 'e.g. .jpg')}"></label><button class="tb-btn" data-a="all">⬇ ${tr('ყველა ცალ-ცალკე', 'All, one by one')}</button></div><div class="fx-out"></div><div class="fx-pv" style="margin-top:12px"></div>`;
    const out = el.querySelector('.fx-out'), pvb = el.querySelector('.fx-pv'), q = el.querySelector('[data-k=q]');
    const draw = () => { const f = q.value.toLowerCase(), list = ents.filter(e => e.name.toLowerCase().includes(f)); out.innerHTML = `<table class="tb-kv"><tr><td>${tr('ფაილები', 'Files')}</td><td>${ents.length}</td></tr><tr><td>${tr('ზომა გახსნილი', 'Uncompressed')}</td><td>${U.size(ents.reduce((a, e) => a + e.size, 0))}</td></tr></table><div class="tb-scroll" style="margin-top:10px"><table class="tb-tbl"><tr><th>${tr('ფაილი', 'File')}</th><th>${tr('ზომა', 'Size')}</th><th>${tr('თარიღი', 'Date')}</th><th></th></tr>${list.slice(0, 3000).map(e => `<tr><td style="word-break:break-all">${esc(e.name)}</td><td>${U.size(e.size)}</td><td>${e.date ? U.d2s(e.date) : ''}</td><td style="white-space:nowrap"><button class="tb-chip" data-pv="${esc(e.name)}">👁</button> <button class="tb-chip" data-dl="${esc(e.name)}">⬇</button></td></tr>`).join('')}</table></div>`; };
    el.querySelector('input[type=file]').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; pvb.innerHTML = ''; U.prog(out, tr('ვხსნი…', 'Opening…'), 0.3); try { await U.lib('jszip'); zip = await window.JSZip.loadAsync(f); ents = []; zip.forEach((p, z) => { if (!z.dir) ents.push({ name: p, z, size: (z._data && z._data.uncompressedSize) || 0, date: z.date }); }); ents.sort((a, b) => natCmp(a.name, b.name)); draw(); } catch (er) { out.innerHTML = `<div class="tb-err">${esc(tr('ვერ გაიხსნა: ', 'Could not open: ') + (er.message || er))}${/encrypt/i.test(er.message || '') ? esc(tr(' — დაშიფრული ZIP არ არის მხარდაჭერილი.', ' — encrypted ZIPs are not supported.')) : ''}</div>`; } });
    q.addEventListener('input', () => zip && draw());
    el.addEventListener('click', async e => {
      const d = e.target.closest('[data-dl]'), p = e.target.closest('[data-pv]'), all = e.target.closest('[data-a=all]');
      if (d) { const en = ents.find(x => x.name === d.dataset.dl); U.dl(en.name.split('/').pop(), await en.z.async('blob')); }
      if (p) { const en = ents.find(x => x.name === p.dataset.pv), ext = extN(en.name); const u8 = await en.z.async('uint8array'); const sn = sniff(u8.subarray(0, 65536)); pvb.innerHTML = `<div class="tb-hint">${esc(en.name)} · ${U.size(u8.length)}${sn ? ' · ' + esc(sn.label) : ''}</div>`;
        if (sn && /^image\//.test(sn.mime) || /^(png|jpe?g|gif|webp|svg|bmp|ico|avif)$/.test(ext)) { const u = URL.createObjectURL(new Blob([u8], { type: sn ? sn.mime : 'image/' + ext })); urls.push(u); pvb.append(U.el('img', { src: u, class: 'tb-imgout', style: 'max-height:60vh' })); }
        else if (sn && /^(audio|video)\//.test(sn.mime)) { const u = URL.createObjectURL(new Blob([u8], { type: sn.mime })); urls.push(u); pvb.append(U.el(sn.mime[0] === 'a' ? 'audio' : 'video', { src: u, controls: '', style: 'max-width:100%' })); }
        else if (!sn || sn.alt.includes('txt') || /text|json|xml|svg|html/.test(sn.mime)) { const pre = U.el('pre', { class: 'fx-txt' }); pre.textContent = new TextDecoder().decode(u8.subarray(0, 300000)) + (u8.length > 300000 ? '\n…' : ''); pvb.append(pre); }
        else pvb.append(U.el('div', { class: 'tb-hint' }, esc(tr('ამ ტიპის ფაილის გადახედვა ვერ ხერხდება — ჩამოტვირთე.', 'No preview for this type — download it.')))); }
      if (all && ents.length) { const list = ents.filter(x => x.name.toLowerCase().includes(q.value.toLowerCase())); if (list.length > 30 && typeof confirm === 'function' && !confirm(tr(`ჩამოიტვირთება ${list.length} ფაილი. გავაგრძელოთ?`, `Download ${list.length} files?`))) return; for (const en of list) { U.dl(en.name.split('/').pop(), await en.z.async('blob')); await new Promise(r => setTimeout(r, 300)); } }
    });
    return () => { urls.forEach(u => URL.revokeObjectURL(u)); zip = null; };
  };

  /* ---------- hex viewer ---------- */
  const hexUI = (el, U) => {
    ensureCSS(); let f = null, off = 0, hl = [-1, -1], busy = false; const PAGE = 4096;
    el.innerHTML = fileInput() + `<div class="fx-row"><button class="tb-btn" data-a="first">⏮</button><button class="tb-btn" data-a="prev">◀</button><button class="tb-btn" data-a="next">▶</button><button class="tb-btn" data-a="last">⏭</button><label class="tb-f">${tr('გადასვლა offset-ზე (0x… ან ათობითი)', 'Go to offset (0x… or decimal)')}<input type="text" data-k="go" placeholder="0x400"></label></div>
<div class="fx-row"><label class="tb-f">${tr('ძებნა', 'Search')}<input type="text" data-k="q" placeholder="PK / 50 4B 03 04"></label><label class="tb-f" style="flex:0 0 130px">${tr('რეჟიმი', 'Mode')}<select data-k="m"><option value="t">${tr('ტექსტი', 'Text')}</option><option value="h">HEX</option></select></label><button class="tb-btn pri" data-a="find">${tr('შემდეგი', 'Find next')}</button></div><div class="tb-hint fx-info"></div><div class="fx-hex"></div>`;
    const hx = el.querySelector('.fx-hex'), info = el.querySelector('.fx-info');
    const draw = async () => { if (!f) { hx.textContent = tr('აირჩიე ფაილი', 'Choose a file'); return; } const u = await slice(f, off, off + PAGE); let s = ''; for (let r = 0; r < u.length; r += 16) { const o = off + r; let h = '', a = ''; for (let k = 0; k < 16; k++) { const i = r + k, b = u[i], g = o + k, on = g >= hl[0] && g < hl[1]; if (i < u.length) { const hh = b.toString(16).padStart(2, '0'), ch = b >= 32 && b < 127 ? esc(String.fromCharCode(b)) : '.'; h += (on ? `<mark>${hh}</mark>` : hh) + (k === 7 ? '  ' : ' '); a += on ? `<mark>${ch}</mark>` : ch; } else h += k === 7 ? '    ' : '   '; } s += `<span class="o">${o.toString(16).padStart(8, '0')}</span>  ${h} ${a}\n`; } hx.innerHTML = s; info.textContent = `${f.name} · ${U.size(f.size)} (${f.size} B) · ${tr('გვერდი', 'page')} ${Math.floor(off / PAGE) + 1}/${Math.max(1, Math.ceil(f.size / PAGE))} · 0x${off.toString(16)}`; };
    const pat = () => { const v = el.querySelector('[data-k=q]').value; if (el.querySelector('[data-k=m]').value === 'h') { const h = v.replace(/0x/gi, '').replace(/[^0-9a-f]/gi, ''); if (!h || h.length % 2) return null; return Uint8Array.from(h.match(/../g), x => parseInt(x, 16)); } return v ? new TextEncoder().encode(v) : null; };
    el.querySelector('input[type=file]').addEventListener('change', e => { f = e.target.files[0] || null; off = 0; hl = [-1, -1]; draw(); });
    el.addEventListener('click', async e => {
      const a = e.target.closest('[data-a]'); if (!a || !f || busy) return; const k = a.dataset.a, last = Math.max(0, Math.floor((f.size - 1) / PAGE) * PAGE);
      if (k === 'first') off = 0; if (k === 'prev') off = Math.max(0, off - PAGE); if (k === 'next') off = Math.min(last, off + PAGE); if (k === 'last') off = last;
      if (k === 'find') { const p = pat(); if (!p) { info.textContent = tr('შეიყვანე საძიებო ტექსტი ან HEX ბაიტები (ლუწი რაოდენობა)', 'Enter text or HEX bytes (even count)'); return; } busy = true; const CH = 8 << 20; let start = hl[0] >= 0 ? hl[0] + 1 : off, found = -1;
        for (let pos = start; pos < f.size && found < 0; pos += CH) { info.textContent = `${tr('ვეძებ…', 'Searching…')} ${Math.round(pos / f.size * 100)}%`; const u = await slice(f, pos, Math.min(f.size, pos + CH + p.length - 1)); let i = u.indexOf(p[0]); while (i >= 0 && i <= u.length - p.length) { let ok = true; for (let j = 1; j < p.length; j++) if (u[i + j] !== p[j]) { ok = false; break; } if (ok) { found = pos + i; break; } i = u.indexOf(p[0], i + 1); } }
        busy = false; if (found < 0) { hl = [-1, -1]; await draw(); info.textContent += ' · ' + tr('აღარ მოიძებნა (ძებნა თავიდან დაიწყება)', 'not found (next search starts over)'); return; } hl = [found, found + p.length]; off = Math.floor(found / PAGE) * PAGE; await draw(); info.textContent += ` · ${tr('ნაპოვნია', 'found at')} 0x${found.toString(16)} (${found})`; const mk = hx.querySelector('mark'); if (mk) mk.scrollIntoView({ block: 'center' }); return; }
      draw();
    });
    el.querySelector('[data-k=go]').addEventListener('change', e => { if (!f) return; const v = e.target.value.trim(), n = /^0x/i.test(v) ? parseInt(v, 16) : parseInt(v, 10); if (isFinite(n) && n >= 0 && n < f.size) { off = Math.floor(n / PAGE) * PAGE; hl = [n, n + 1]; draw(); } });
    draw(); return () => { f = null; };
  };

  /* ---------- duplicate finder ---------- */
  const dupUI = (el, U) => {
    ensureCSS(); let files = [];
    el.innerHTML = `<div class="tb-row2">${fileInput('multiple data-k="f"', ['ფაილები', 'Files'])}${fileInput('webkitdirectory multiple data-k="d"', ['ან მთელი საქაღალდე', 'or a whole folder'])}</div><div class="fx-row"><label class="tb-f chk"><input type="checkbox" data-k="z"> ${tr('ცარიელი (0 B) ფაილებიც', 'Include empty (0 B) files')}</label><button class="tb-btn pri" data-a="go">${tr('დუბლიკატების ძებნა', 'Find duplicates')}</button></div><div class="fx-out"></div>`;
    const out = el.querySelector('.fx-out');
    el.querySelectorAll('input[type=file]').forEach(i => i.addEventListener('change', () => { files = [...el.querySelector('[data-k=f]').files, ...el.querySelector('[data-k=d]').files]; out.innerHTML = `<div class="tb-hint">${files.length} ${tr('ფაილი არჩეულია', 'files selected')}</div>`; }));
    el.querySelector('[data-a=go]').addEventListener('click', async () => {
      if (!files.length) { out.innerHTML = `<div class="tb-err">${tr('აირჩიე ფაილები ან საქაღალდე', 'Choose files or a folder')}</div>`; return; }
      const zero = el.querySelector('[data-k=z]').checked, bySize = new Map(); for (const f of files) { if (!f.size && !zero) continue; (bySize.get(f.size) || bySize.set(f.size, []).get(f.size)).push(f); }
      const cand = [...bySize.values()].filter(g => g.length > 1).flat(); const byHash = new Map(); let done = 0, partial = false;
      for (const f of cand) { U.prog(out, `${tr('ვითვლი SHA-256…', 'Hashing SHA-256…')} ${done}/${cand.length}`, done / cand.length); let h; if (f.size > 768 << 20) { partial = true; const a = await slice(f, 0, 16 << 20), b = await slice(f, f.size - (16 << 20), f.size); const m = new Uint8Array(a.length + b.length); m.set(a); m.set(b, a.length); h = '≈' + await U.hash('SHA-256', m); } else h = await U.hash('SHA-256', await slice(f, 0, f.size)); const k = f.size + ':' + h; (byHash.get(k) || byHash.set(k, []).get(k)).push(f); done++; }
      const groups = [...byHash.entries()].filter(([, g]) => g.length > 1).sort((a, b) => b[1][0].size * (b[1].length - 1) - a[1][0].size * (a[1].length - 1));
      const waste = groups.reduce((a, [, g]) => a + g[0].size * (g.length - 1), 0), P = f => f.webkitRelativePath || f.name;
      out.innerHTML = `<table class="tb-kv"><tr><td>${tr('შემოწმდა', 'Scanned')}</td><td>${files.length}</td></tr><tr><td>${tr('დუბლიკატების ჯგუფი', 'Duplicate groups')}</td><td>${groups.length}</td></tr><tr><td>${tr('ზედმეტი ასლები', 'Redundant copies')}</td><td>${groups.reduce((a, [, g]) => a + g.length - 1, 0)}</td></tr><tr class="big"><td>${tr('გასათავისუფლებელი ადგილი', 'Space you could free')}</td><td>${U.size(waste)}</td></tr></table>${partial ? `<div class="tb-hint">${tr('≈ ძალიან დიდ ფაილებს ვადარებ ზომით + პირველი და ბოლო 16 MB-ით.', '≈ very large files are compared by size + first and last 16 MB.')}</div>` : ''}<div style="margin-top:12px">${groups.slice(0, 500).map(([k, g]) => `<div class="fx-grp"><b>${g.length}×</b> · ${U.size(g[0].size)} · <span style="color:var(--muted)">${esc(k.split(':')[1].slice(0, 16))}…</span>${g.map(f => `<div>${esc(P(f))}</div>`).join('')}</div>`).join('') || `<div class="tb-hint">${tr('დუბლიკატები ვერ მოიძებნა 🎉', 'No duplicates found 🎉')}</div>`}</div>`;
      if (groups.length) { const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn">⬇ CSV</button>`); b.firstChild.onclick = () => U.dl('duplicates.csv', '\ufeffgroup,size,sha256,path\n' + groups.map(([k, g], i) => g.map(f => `${i + 1},${f.size},${k.split(':')[1]},"${P(f).replace(/"/g, '""')}"`).join('\n')).join('\n'), 'text/csv'); out.append(b, U.el('div', { class: 'tb-hint' }, esc(tr('ბრაუზერი ფაილებს ვერ წაშლის — გამოიყენე ეს სია ხელით გასასუფთავებლად.', 'The browser cannot delete files — use this list to clean up manually.')))); }
    });
    return () => { files = []; };
  };

  /* ---------- folder tree ---------- */
  const treeUI = (el, U) => {
    ensureCSS(); let files = [];
    el.innerHTML = fileInput('webkitdirectory multiple', ['საქაღალდე', 'Folder']) + `<div class="fx-row"><label class="tb-f chk"><input type="checkbox" data-o="sz" checked> ${tr('ზომები', 'Sizes')}</label><label class="tb-f chk"><input type="checkbox" data-o="dirs"> ${tr('მხოლოდ საქაღალდეები', 'Folders only')}</label><label class="tb-f" style="flex:0 0 120px">${tr('სიღრმე (0 = ყველა)', 'Depth (0 = all)')}<input type="number" data-o="dep" value="0" min="0"></label><label class="tb-f" style="flex:0 0 150px">${tr('დალაგება', 'Sort')}<select data-o="sort"><option value="n">${tr('სახელით', 'By name')}</option><option value="s">${tr('ზომით', 'By size')}</option></select></label></div><div class="fx-out"></div>`;
    const out = el.querySelector('.fx-out'), o = k => el.querySelector(`[data-o=${k}]`);
    const build = () => {
      if (!files.length) { out.innerHTML = `<div class="tb-hint">${tr('აირჩიე საქაღალდე. ცარიელ საქაღალდეებს ბრაუზერი არ აჩვენებს.', 'Choose a folder. Browsers do not list empty folders.')}</div>`; return; }
      const root = { n: '', s: 0, d: new Map(), f: [] }; let dirs = 0;
      for (const f of files) { const parts = (f.webkitRelativePath || f.name).split('/'); let cur = root; cur.s += f.size; for (const p of parts.slice(0, -1)) { if (!cur.d.has(p)) { cur.d.set(p, { n: p, s: 0, d: new Map(), f: [] }); dirs++; } cur = cur.d.get(p); cur.s += f.size; } cur.f.push(f); }
      const top = root.d.size === 1 && !root.f.length ? [...root.d.values()][0] : root, showS = o('sz').checked, only = o('dirs').checked, dep = +o('dep').value || 0, bySz = o('sort').value === 's';
      const srt = (a, b) => (bySz ? b.s - a.s || 0 : natCmp(a.n, b.n));
      const lines = [top.n + '/' + (showS ? `  (${U.size(top.s)})` : '')];
      const walk = (d, pre, lvl) => { if (dep && lvl > dep) return; const ks = [...d.d.values()].sort(srt).map(x => ['d', x]).concat(only ? [] : d.f.map(f => ({ n: f.name, s: f.size, f })).sort(srt).map(x => ['f', x])); ks.forEach(([t, x], i) => { const last = i === ks.length - 1; lines.push(pre + (last ? '└── ' : '├── ') + x.n + (t === 'd' ? '/' : '') + (showS ? `  (${U.size(x.s)})` : '')); if (t === 'd') walk(x, pre + (last ? '    ' : '│   '), lvl + 1); }); };
      walk(top, '', 1); const txt = lines.join('\n');
      const byExt = new Map(); for (const f of files) { const e = extN(f.name) || tr('(უგაფართოებო)', '(none)'); const r = byExt.get(e) || byExt.set(e, [0, 0]).get(e); r[0]++; r[1] += f.size; }
      const big = files.reduce((a, f) => (f.size > a.size ? f : a), files[0]);
      out.innerHTML = `<table class="tb-kv"><tr><td>${tr('ფაილები', 'Files')}</td><td>${files.length}</td></tr><tr><td>${tr('საქაღალდეები', 'Folders')}</td><td>${dirs}</td></tr><tr class="big"><td>${tr('სულ ზომა', 'Total size')}</td><td>${U.size(root.s)}</td></tr><tr><td>${tr('ყველაზე დიდი', 'Largest')}</td><td>${esc(big.webkitRelativePath || big.name)} (${U.size(big.size)})</td></tr></table><div class="tb-btns"><button class="tb-btn pri" data-x="copy">${tr('ხის კოპირება', 'Copy tree')}</button><button class="tb-btn" data-x="txt">⬇ .txt</button><button class="tb-btn" data-x="csv">⬇ CSV</button></div><pre class="fx-txt" style="margin-top:10px">${esc(lines.length > 20000 ? lines.slice(0, 20000).join('\n') + '\n…' : txt)}</pre><h4 style="margin:14px 0 6px;font-size:13px">${tr('გაფართოებების მიხედვით', 'By extension')}</h4><div class="tb-scroll"><table class="tb-tbl"><tr><th>${tr('გაფართ.', 'Ext')}</th><th>${tr('რაოდ.', 'Count')}</th><th>${tr('ზომა', 'Size')}</th><th>%</th></tr>${[...byExt.entries()].sort((a, b) => b[1][1] - a[1][1]).map(([e, [c, s]]) => `<tr><td>${esc(e)}</td><td>${c}</td><td>${U.size(s)}</td><td>${root.s ? U.fmt(s / root.s * 100, 1) : 0}</td></tr>`).join('')}</table></div>`;
      out.querySelector('[data-x=copy]').onclick = e => U.copy(txt, e.target); out.querySelector('[data-x=txt]').onclick = () => U.dl('folder-tree.txt', txt);
      out.querySelector('[data-x=csv]').onclick = () => U.dl('folder-files.csv', '\ufeffpath,ext,bytes,size,modified\n' + files.map(f => `"${(f.webkitRelativePath || f.name).replace(/"/g, '""')}",${extN(f.name)},${f.size},${U.size(f.size)},${new Date(f.lastModified).toISOString().slice(0, 19).replace('T', ' ')}`).join('\n'), 'text/csv');
    };
    el.querySelector('input[type=file]').addEventListener('change', e => { files = [...e.target.files]; build(); });
    el.addEventListener('change', e => { if (e.target.dataset.o) build(); }); el.addEventListener('input', e => { if (e.target.dataset.o === 'dep') build(); });
    build(); return () => { files = []; };
  };

  /* ---------- big text viewer ---------- */
  const bigTextUI = (el, U) => {
    ensureCSS(); let f = null, page = 0, PAGE = 262144, hits = [], qRx = null, stop = false;
    el.innerHTML = fileInput('accept=".txt,.log,.csv,.json,.xml,.md,.sql,.tsv,text/*"', ['დიდი ტექსტური ფაილი / ლოგი', 'Large text / log file']) + `<div class="fx-row"><button class="tb-btn" data-a="first">⏮</button><button class="tb-btn" data-a="prev">◀</button><button class="tb-btn" data-a="next">▶</button><button class="tb-btn" data-a="last">⏭</button><label class="tb-f" style="flex:0 0 110px">${tr('გვერდი', 'Page')}<input type="number" data-k="pg" min="1" value="1"></label><label class="tb-f" style="flex:0 0 120px">${tr('გვერდის ზომა', 'Page size')}<select data-k="ps"><option value="65536">64 KB</option><option value="262144" selected>256 KB</option><option value="1048576">1 MB</option></select></label><label class="tb-f" style="flex:0 0 140px">${tr('კოდირება', 'Encoding')}<select data-k="enc"><option>utf-8</option><option>windows-1251</option><option>windows-1252</option><option>koi8-r</option></select></label></div>
<div class="fx-row"><label class="tb-f">${tr('ძებნა მთელ ფაილში', 'Search the whole file')}<input type="text" data-k="q" placeholder="ERROR"></label><label class="tb-f chk" style="flex:0 0 auto"><input type="checkbox" data-k="cs"> Aa</label><label class="tb-f chk" style="flex:0 0 auto"><input type="checkbox" data-k="rx"> .*</label><button class="tb-btn pri" data-a="find">${tr('ძებნა', 'Find all')}</button><button class="tb-btn" data-a="stop">■</button><button class="tb-btn" data-a="exp">⬇ ${tr('ნაპოვნი ხაზები', 'Matching lines')}</button></div><div class="tb-hint fx-info"></div><div class="fx-hits tb-scroll" style="max-height:220px;margin:6px 0 10px;display:none"></div><pre class="fx-txt"></pre>`;
    const pre = el.querySelector('.fx-txt'), info = el.querySelector('.fx-info'), hb = el.querySelector('.fx-hits'), V = k => el.querySelector(`[data-k=${k}]`);
    const enc = () => V('enc').value, pages = () => Math.max(1, Math.ceil(f.size / PAGE));
    const mkRx = () => { const q = V('q').value; if (!q) return null; try { return new RegExp(V('rx').checked ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), V('cs').checked ? 'g' : 'gi'); } catch { return 'bad'; } };
    const draw = async () => {
      if (!f) { pre.textContent = tr('აირჩიე ფაილი — იხსნება ნაწილ-ნაწილ, ასე რომ გიგაბაიტიანი ლოგებიც იმუშავებს.', 'Choose a file — it is read in chunks, so even gigabyte logs work.'); return; }
      let a = page * PAGE, b = Math.min(f.size, a + PAGE); const u = await slice(f, a, Math.min(f.size, b + 4)); let s = 0, e = b - a;
      if (enc() === 'utf-8') { while (s < 4 && s < u.length && (u[s] & 0xC0) === 0x80 && a) s++; while (e < u.length && (u[e] & 0xC0) === 0x80) e++; }
      const t = new TextDecoder(enc()).decode(u.subarray(s, e));
      if (qRx && qRx !== 'bad') { let h = '', last = 0, m; qRx.lastIndex = 0; let cnt = 0; while ((m = qRx.exec(t)) && cnt < 5000) { if (!m[0].length) { qRx.lastIndex++; continue; } h += esc(t.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>'; last = m.index + m[0].length; cnt++; } pre.innerHTML = h + esc(t.slice(last)); } else pre.textContent = t;
      V('pg').value = page + 1; info.textContent = `${f.name} · ${U.size(f.size)} · ${tr('გვერდი', 'page')} ${page + 1}/${pages()} · ${tr('ბაიტები', 'bytes')} ${a}–${b}`;
    };
    el.querySelector('input[type=file]').addEventListener('change', e => { f = e.target.files[0] || null; page = 0; hits = []; hb.style.display = 'none'; draw(); });
    V('ps').addEventListener('change', () => { const a = page * PAGE; PAGE = +V('ps').value; page = Math.floor(a / PAGE); draw(); });
    V('enc').addEventListener('change', draw); V('pg').addEventListener('change', () => { if (!f) return; page = Math.min(pages() - 1, Math.max(0, (+V('pg').value || 1) - 1)); draw(); });
    hb.addEventListener('click', e => { const b = e.target.closest('[data-off]'); if (!b) return; page = Math.floor(+b.dataset.off / PAGE); draw().then(() => { const mk = pre.querySelector('mark'); if (mk) mk.scrollIntoView({ block: 'center' }); }); });
    el.addEventListener('click', async e => {
      const a = e.target.closest('[data-a]'); if (!a || !f) return; const k = a.dataset.a;
      if (k === 'first') page = 0; if (k === 'prev') page = Math.max(0, page - 1); if (k === 'next') page = Math.min(pages() - 1, page + 1); if (k === 'last') page = pages() - 1;
      if (k === 'stop') { stop = true; return; }
      if (k === 'exp') { if (hits.length) U.dl(baseN(f.name) + '-matches.txt', hits.map(h => `${h.ln}: ${h.t}`).join('\n')); return; }
      if (k === 'find') {
        qRx = mkRx(); if (qRx === 'bad') { info.textContent = tr('რეგულარული გამოსახულება არასწორია', 'Invalid regular expression'); return; } if (!qRx) { hits = []; hb.style.display = 'none'; draw(); return; }
        stop = false; hits = []; const CH = 4 << 20, dec = new TextDecoder(enc()); let rest = '', ln = 0, boff = 0, total = 0; const single = enc() !== 'utf-8';
        for (let pos = 0; pos < f.size && !stop; pos += CH) {
          info.textContent = `${tr('ვეძებ…', 'Searching…')} ${Math.round(pos / f.size * 100)}% · ${total}`;
          const t = rest + dec.decode(await slice(f, pos, pos + CH), { stream: pos + CH < f.size }); const ls = t.split('\n'); rest = pos + CH < f.size ? ls.pop() : '';
          for (const l of ls) { ln++; qRx.lastIndex = 0; if (qRx.test(l)) { total++; if (hits.length < 5000) hits.push({ ln, off: boff, t: l.length > 400 ? l.slice(0, 400) + '…' : l }); } boff += (single ? l.length : utf8Len(l)) + 1; }
          await new Promise(r => setTimeout(r, 0));
        }
        if (rest) { ln++; qRx.lastIndex = 0; if (qRx.test(rest)) { total++; if (hits.length < 5000) hits.push({ ln, off: boff, t: rest.slice(0, 400) }); } }
        hb.style.display = hits.length ? '' : 'none'; hb.innerHTML = hits.map(h => `<button class="fx-hit" data-off="${h.off}"><i>${h.ln}</i>${esc(h.t)}</button>`).join('');
        if (hits.length) page = Math.floor(hits[0].off / PAGE); await draw(); info.textContent += ` · ${tr('დამთხვევა', 'matches')}: ${total}${total > hits.length ? ` (${tr('ნაჩვენებია', 'showing')} ${hits.length})` : ''} · ${ln} ${tr('ხაზი', 'lines')}${stop ? ' · ■' : ''}`; return;
      }
      draw();
    });
    draw(); return () => { stop = true; f = null; };
  };

  add('files', [
    { id: 'zip-create', i: '🗜', n: ['ZIP არქივის შექმნა', 'Create ZIP archive'], k: 'zip create arqivi sheqmna compress shekumshva archive files', d: ['რამდენიმე ფაილს კრავს ერთ ZIP არქივად, შეკუმშვის დონის არჩევით (0 — შეკუმშვის გარეშე, 9 — მაქსიმალური).', 'Packs several files into one ZIP archive with a selectable compression level (0 — store, 9 — maximum).'], live: false, btn: ['ZIP-ის შექმნა', 'Create ZIP'],
      f: [FL('files', ['ფაილები', 'Files'], true), RG('lvl', ['შეკუმშვის დონე', 'Compression level'], 6, 0, 9, 1), I('name', ['არქივის სახელი', 'Archive name'], 'archive')],
      run: async ({ files, lvl, name }, U, out) => {
        if (!files || !files.length) return { err: tr(['აირჩიე ფაილები', 'Choose files']) };
        await U.lib('jszip'); const z = new window.JSZip(), used = {}; let tot = 0;
        for (const f of files) { let n = f.webkitRelativePath || f.name; if (used[n]) n = n.replace(/(\.[^.]+)?$/, `-${++used[n]}$1`); else used[n] = 1; z.file(n, f, { date: new Date(f.lastModified || Date.now()) }); tot += f.size; }
        const L = Math.round(isFinite(lvl) ? lvl : 6);
        const blob = await z.generateAsync({ type: 'blob', compression: L ? 'DEFLATE' : 'STORE', compressionOptions: { level: L || 1 } }, m => U.prog(out, `${tr('ვკუმშავ…', 'Compressing…')} ${Math.round(m.percent)}%`, m.percent / 100));
        const nm = (String(name || 'archive').trim() || 'archive').replace(/\.zip$/i, '') + '.zip';
        return [{ kv: [[['ფაილები', 'Files'], files.length], [['საწყისი ზომა', 'Original size'], U.size(tot)], [['ZIP ზომა', 'ZIP size'], U.size(blob.size), 1], [['შეკუმშვა', 'Saved'], tot ? U.fmt((1 - blob.size / tot) * 100, 1) + '%' : '—']] }, { file: { name: nm, data: blob, mime: 'application/zip' } }];
      } },
    { id: 'zip-extract', i: '📦', n: ['ZIP-ის გახსნა და ამოღება', 'Open & extract ZIP'], k: 'zip extract unzip gaxsna amoReba arqivi archive open docx xlsx epub', d: ['ხსნის ZIP არქივს ბრაუზერში: აჩვენებს ფაილების სიას, ტექსტისა და სურათების გადახედვას, ჩამოტვირთავს ცალკეულ ფაილს ან ყველას.', 'Opens a ZIP in the browser: lists the files, previews text and images, downloads one file or all of them.'], ui: zipExtractUI },
    { id: 'file-hash', i: '#️⃣', n: ['ფაილის ჰეში / საკონტროლო ჯამი', 'File hash / checksum'], k: 'file hash checksum md5 sha1 sha256 sha512 crc32 heshi sakontrolo jami verify integrity', d: ['ითვლის ფაილის MD5, SHA-1, SHA-256, SHA-384, SHA-512 და CRC32 ჯამებს და ადარებს ჩასმულ ჰეშს — ჩამოტვირთული ფაილის მთლიანობის შესამოწმებლად.', 'Computes MD5, SHA-1, SHA-256, SHA-384, SHA-512 and CRC32 of a file and compares them with a pasted hash — to verify a download.'], live: false, btn: ['გამოთვლა', 'Compute'],
      f: [FL('file', ['ფაილი', 'File']), A('txt', ['ან ტექსტი (თუ ფაილი არ არის არჩეული)', 'or text (if no file is chosen)'], '', 60), I('cmp', ['შესადარებელი ჰეში (არასავალდებულო)', 'Hash to compare (optional)'], '', 'e3b0c442…')],
      run: async ({ file, txt, cmp }, U, out) => {
        if (!file && !txt) return { err: tr(['აირჩიე ფაილი ან ჩაწერე ტექსტი', 'Choose a file or enter text']) };
        if (file && file.size > 1.5e9) return { err: tr(['ფაილი ძალიან დიდია (მაქს. ~1.5 GB)', 'File too large (max ~1.5 GB)']) };
        U.prog(out, tr('ვკითხულობ…', 'Reading…'), 0.2); const u = file ? await slice(file, 0, file.size) : new TextEncoder().encode(txt);
        U.prog(out, tr('ვითვლი…', 'Hashing…'), 0.6); const H = [['MD5', md5(u)], ['SHA-1', await U.hash('SHA-1', u)], ['SHA-256', await U.hash('SHA-256', u)], ['SHA-384', await U.hash('SHA-384', u)], ['SHA-512', await U.hash('SHA-512', u)], ['CRC32', crc32(u)]];
        const c = String(cmp || '').trim().toLowerCase().replace(/[^0-9a-f]/g, ''), hit = c && H.find(x => x[1] === c);
        return [{ kv: [[['ფაილი', 'File'], file ? `${file.name} · ${U.size(file.size)}` : `${tr('ტექსტი', 'text')} · ${u.length} B`], ...H.map(([k, v]) => [k, v, hit && hit[0] === k])] }, c ? (hit ? { note: [`✓ ემთხვევა ${hit[0]}-ს — ფაილი დაზიანებული არ არის.`, `✓ Matches ${hit[0]} — the file is intact.`] } : { err: tr(['✕ ჰეში არ ემთხვევა არცერთს — ფაილი განსხვავებულია ან დაზიანებულია.', '✕ The hash matches none — the file differs or is corrupted.']) }) : { note: ['დააჭირე მნიშვნელობას კოპირებისთვის.', 'Click a value to copy it.'] }];
      } },
    { id: 'hex-viewer', i: '🔢', n: ['HEX დამთვალიერებელი', 'Hex viewer'], k: 'hex viewer editor bytes binary heqsi baitebi offset dump', d: ['ნებისმიერი ფაილის ბაიტების ნახვა გვერდებად: offset, HEX და ASCII სვეტები, გადასვლა offset-ზე და ბაიტების/ტექსტის ძებნა.', 'View any file’s bytes page by page: offset, HEX and ASCII columns, jump to offset and search bytes or text.'], ui: hexUI },
    { id: 'dup-finder', i: '👯', n: ['დუბლიკატი ფაილების მპოვნელი', 'Duplicate file finder'], k: 'duplicate files finder dublikati failebi gameoreba same identical sha256 folder', d: ['პოულობს ერთნაირ ფაილებს (თუნდაც სხვადასხვა სახელით) ფაილების ან მთელი საქაღალდის არჩევით — ჯგუფებად, SHA-256-ით. აჩვენებს, რამდენი ადგილი გათავისუფლდება.', 'Finds identical files (even with different names) among chosen files or a whole folder — grouped by SHA-256 — and shows how much space you could free.'], ui: dupUI },
    { id: 'batch-rename', i: '🏷', n: ['ფაილების მასობრივი გადარქმევა', 'Batch rename files'], k: 'batch rename files masobrivi gadarqmeva saxeli numeracia pattern zip', d: ['რამდენიმე ფაილის გადარქმევა შაბლონით ({name}, {n}, {ext}, {date}), ძებნა-ჩანაცვლებით, რეგისტრით ან ლათინურ ასოებზე გადაყვანით. შედეგი — ZIP არქივი.', 'Rename many files with a pattern ({name}, {n}, {ext}, {date}), find/replace, case change or Georgian→Latin. Result is a ZIP.'],
      f: [FL('files', ['ფაილები', 'Files'], true), I('pat', ['შაბლონი', 'Pattern'], '{name}_{n}.{ext}'), R(N('start', ['დაწყება {n}', 'Start {n}'], 1, 0), N('pad', ['ციფრები {n}-ში', 'Digits in {n}'], 3, 1, 8)), R(I('find', ['მოძებნე', 'Find']), I('rep', ['ჩაანაცვლე', 'Replace with'])), R(C('rx', ['რეგულარული გამოსახულება', 'Regular expression']), S('cs', ['რეგისტრი', 'Case'], [['keep', ['უცვლელი', 'Keep']], ['lower', ['პატარა', 'lower']], ['upper', ['დიდი (მხოლოდ ლათინური)', 'UPPER (Latin only)']], ['title', ['Title Case (ქართულს არ ეხება)', 'Title Case (Georgian untouched)']], ['slug', ['slug-format', 'slug-format']], ['lat', ['ქართული → ლათინური', 'Georgian → Latin']]])), R(S('ord', ['რიგი', 'Order'], [['sel', ['როგორც აირჩიე', 'As selected']], ['name', ['სახელით', 'By name']], ['date', ['თარიღით', 'By date']], ['size', ['ზომით', 'By size']]]), S('ds', ['{date}', '{date}'], [['mod', ['ფაილის თარიღი', 'File date']], ['today', ['დღევანდელი', 'Today']]]))],
      run: ({ files, pat, start, pad, find, rep, rx, cs, ord, ds }, U) => {
        if (!files || !files.length) return { note: ['აირჩიე ფაილები — ახალი სახელები აქ გამოჩნდება.', 'Choose files — the new names will appear here.'] };
        let re = null; if (find && rx) { try { re = new RegExp(find, 'g'); } catch { return { err: tr(['რეგულარული გამოსახულება არასწორია', 'Invalid regular expression']) }; } }
        const list = [...files]; if (ord === 'name') list.sort((a, b) => natCmp(a.name, b.name)); if (ord === 'date') list.sort((a, b) => a.lastModified - b.lastModified); if (ord === 'size') list.sort((a, b) => a.size - b.size);
        const KA = /[\u10A0-\u10FF\u1C90-\u1CBF\u2D00-\u2D2F]/, lo = x => x.replace(/[^\u10A0-\u10FF\u1C90-\u1CBF\u2D00-\u2D2F]+/g, y => y.toLowerCase()), up = x => (KA.test(x) ? x : x.toUpperCase());
        const caseF = s => cs === 'lower' ? lo(s) : cs === 'upper' ? s.replace(/[^\u10A0-\u10FF\u1C90-\u1CBF\u2D00-\u2D2F]+/g, y => y.toUpperCase()) : cs === 'title' ? lo(s).replace(/(^|[\s_\-.])(\p{L})/gu, (m, a, b) => a + up(b)) : cs === 'slug' ? U.kaToLat(s, false).toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '') : cs === 'lat' ? U.kaToLat(s, false) : s;
        const seen = {}; const names = list.map((f, i) => {
          let b = baseN(f.name), ext = extN(f.name); if (find) b = re ? b.replace(re, rep || '') : b.split(find).join(rep || '');
          const d = ds === 'today' ? U.today() : U.d2s(new Date(f.lastModified || Date.now()));
          let n = String(pat || '{name}.{ext}').replace(/\{n\}/g, String((isFinite(start) ? start : 1) + i).padStart(isFinite(pad) ? pad : 1, '0')).replace(/\{name\}/g, b).replace(/\{ext\}/g, ext).replace(/\{date\}/g, d);
          const dot = n.lastIndexOf('.'); n = dot > 0 ? caseF(n.slice(0, dot)) + n.slice(dot).toLowerCase().replace(/^\.$/, '') : caseF(n);
          n = n.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').trim() || 'file'; if (seen[n]) { const k = ++seen[n]; n = n.replace(/(\.[^.]+)?$/, `-${k}$1`); } else seen[n] = 1; return n;
        });
        const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri">⬇ ZIP (${list.length})</button>`); if (b.firstChild) b.firstChild.onclick = () => U.zip(list.map((f, i) => ({ name: names[i], blob: f })), 'renamed.zip');
        return [b, { table: { head: ['#', ['ძველი', 'Old'], ['ახალი', 'New']], rows: list.map((f, i) => [i + 1, f.name, names[i]]) } }, { note: ['ბრაუზერი ფაილებს ადგილზე ვერ გადაარქმევს — ახალი სახელებით ჩამოიტვირთება ZIP არქივი.', 'Browsers cannot rename files in place — you get a ZIP with the new names.'] }];
      } },
    { id: 'file-split', i: '✂', n: ['ფაილის დაყოფა ნაწილებად', 'Split a file'], k: 'file split dayofa nawilebi parts chunks 001 size', d: ['დიდ ფაილს ყოფს ნაწილებად ზომით (MB) ან ნაწილების რაოდენობით: name.001, name.002… შემდეგ გააერთიანე „ფაილების გაერთიანებით“ ან 7-Zip-ით.', 'Splits a big file by size (MB) or number of parts: name.001, name.002… Join them back with “Join files” or 7-Zip.'], live: false, btn: ['დაყოფა', 'Split'],
      f: [FL('file', ['ფაილი', 'File']), R(S('mode', ['როგორ', 'How'], [['size', ['ზომით', 'By size']], ['parts', ['ნაწილებად', 'By parts']]]), N('mb', ['ნაწილის ზომა, MB', 'Part size, MB'], 10, 0.01)), N('parts', ['ნაწილების რაოდენობა', 'Number of parts'], 3, 2, 999)],
      run: ({ file, mode, mb, parts }, U) => {
        if (!file) return { err: tr(['აირჩიე ფაილი', 'Choose a file']) };
        const sz = mode === 'parts' ? Math.ceil(file.size / Math.max(2, Math.round(parts) || 2)) : Math.max(1024, Math.round((mb || 10) * 1048576)), n = Math.max(1, Math.ceil(file.size / sz));
        if (n > 999) return { err: tr(['ძალიან ბევრი ნაწილი (მაქს. 999)', 'Too many parts (max 999)']) };
        const ps = Array.from({ length: n }, (_, i) => ({ name: `${file.name}.${String(i + 1).padStart(3, '0')}`, blob: file.slice(i * sz, Math.min(file.size, (i + 1) * sz)) }));
        const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri">⬇ ${tr('ყველა ZIP-ად', 'All as ZIP')}</button>`); if (b.firstChild) b.firstChild.onclick = () => U.zip(ps, file.name + '.parts.zip');
        return [{ kv: [[['ზომა', 'Size'], U.size(file.size)], [['ნაწილები', 'Parts'], n, 1], [['ნაწილის ზომა', 'Part size'], U.size(sz)]] }, b, ...ps.slice(0, 40).map(p => ({ file: { name: p.name, data: p.blob } })), { note: [`გაერთიანება: Windows — copy /b "${file.name}.001"+"${file.name}.002" "${file.name}" · macOS/Linux — cat "${file.name}".0* > "${file.name}" · ან აქვე „ფაილების გაერთიანება“.`, `Join: Windows — copy /b "${file.name}.001"+"${file.name}.002" "${file.name}" · macOS/Linux — cat "${file.name}".0* > "${file.name}" · or use “Join files” here.`] }];
      } },
    { id: 'file-join', i: '🧩', n: ['ფაილების გაერთიანება', 'Join files'], k: 'file join merge gaertianeba 001 parts concatenate cat binary', d: ['აერთებს დაყოფილ ნაწილებს (.001, .002 …) ან ნებისმიერ ფაილებს თანმიმდევრობით ერთ ფაილად (ბინარული მიბმა).', 'Joins split parts (.001, .002 …) or any files in order into one file (binary concatenation).'], live: false, btn: ['გაერთიანება', 'Join'],
      f: [FL('files', ['ნაწილები', 'Parts'], true), C('srt', ['დაალაგე სახელით (001, 002 …)', 'Sort by name (001, 002 …)'], true), I('name', ['შედეგის სახელი (ცარიელი = ავტომატური)', 'Output name (empty = automatic)'])],
      run: ({ files, srt, name }, U) => {
        if (!files || !files.length) return { err: tr(['აირჩიე ნაწილები', 'Choose the parts']) };
        const list = [...files]; if (srt) list.sort((a, b) => natCmp(a.name, b.name)); const nm = (name || '').trim() || list[0].name.replace(/\.(\d{3}|part\d+)$/i, '') || 'joined.bin';
        const blob = new Blob(list), gap = list.some((f, i) => i && /\.(\d{3})$/.test(f.name) && +/\.(\d{3})$/.exec(f.name)[1] !== +(/\.(\d{3})$/.exec(list[i - 1].name) || [0, -1])[1] + 1);
        return [{ table: { head: ['#', ['ნაწილი', 'Part'], ['ზომა', 'Size']], rows: list.map((f, i) => [i + 1, f.name, U.size(f.size)]) }, csv: false }, gap ? { err: tr(['⚠ ნუმერაციაში გამოტოვებაა — შეამოწმე, ყველა ნაწილი არჩეულია თუ არა.', '⚠ There is a gap in the numbering — check that all parts are selected.']) } : null, { kv: [[['შედეგი', 'Result'], nm], [['ზომა', 'Size'], U.size(blob.size), 1]] }, { file: { name: nm, data: blob } }];
      } },
    { id: 'file-type', i: '🔍', n: ['ფაილის ნამდვილი ტიპის დადგენა', 'Detect real file type'], k: 'file type detect magic bytes signature mime extension gafartoeba namdvili tipi fake', d: ['ფაილის შიგთავსის (magic bytes) მიხედვით ადგენს რეალურ ტიპს (~50 ფორმატი) და ადარებს გაფართოებას — მაგ. .jpg, რომელიც სინამდვილეში PNG ან EXE-ია.', 'Detects the real type from the content (magic bytes, ~50 formats) and compares it with the extension — e.g. a .jpg that is really a PNG or an EXE.'],
      f: [FL('files', ['ფაილები', 'Files'], true)],
      run: async ({ files }, U) => {
        if (!files || !files.length) return { note: ['აირჩიე ერთი ან რამდენიმე ფაილი.', 'Choose one or more files.'] };
        const rows = []; let bad = 0;
        for (const f of files) { const u = await slice(f, 0, 65536), s = sniff(u), e = extN(f.name), ee = EXT_EQ[e] || e; const ok = !s ? null : s.alt.includes(ee) || s.alt.includes(e); if (ok === false) bad++; const hex = [...u.subarray(0, 8)].map(b => b.toString(16).padStart(2, '0')).join(' ');
          rows.push([esc(f.name), esc(e || '—'), s ? `<b>${esc(s.label)}</b>` : `<span style="color:var(--muted)">${tr('უცნობი / ბინარული', 'unknown / binary')}</span>`, s ? esc(s.mime) : '', ok === null ? '?' : ok ? '<span style="color:var(--accent)">✓</span>' : `<span style="color:#ff7b7b">⚠ .${esc(s.ext)}</span>`, `<code>${hex}</code>`, U.size(f.size)]); }
        return [{ table: { head: [['ფაილი', 'File'], ['გაფ.', 'Ext'], ['ნამდვილი ტიპი', 'Real type'], 'MIME', ['ემთხვევა?', 'Match?'], ['პირველი ბაიტები', 'First bytes'], ['ზომა', 'Size']], rows }, raw: true }, bad ? { err: tr([`⚠ ${bad} ფაილის გაფართოება არ შეესაბამება შიგთავსს. უცნობი წყაროდან მიღებულ ასეთ ფაილს ფრთხილად მოეპყარი.`, `⚠ ${bad} file(s) have an extension that does not match the content. Be careful with such files from unknown sources.`]) } : { note: ['ყველა ცნობილი ტიპი ემთხვევა გაფართოებას.', 'All recognised types match their extensions.'] }];
      } },
    { id: 'text-encoding', i: '🔤', n: ['ტექსტის კოდირების გადაყვანა UTF-8-ში', 'Text encoding → UTF-8'], k: 'text encoding kodireba windows-1251 1252 koi8-r utf-16 cp866 mojibake krakozyabry ????? utf8 convert', d: ['„კრაკოზიაბრებად“ ქცეულ ძველ ტექსტურ ფაილს (windows-1251, 1252, KOI8-R, UTF-16, ISO-8859…) ამოიცნობს და გადაიყვანს UTF-8-ში. ასწორებს ჩასმულ „Ã©/Ð¿“ ტიპის ტექსტსაც.', 'Detects old text-file encodings (windows-1251, 1252, KOI8-R, UTF-16, ISO-8859…) and converts to UTF-8. Also repairs pasted “Ã©/Ð¿” mojibake.'],
      f: [FL('file', ['ტექსტური ფაილი', 'Text file']), S('enc', ['კოდირება', 'Encoding'], [['auto', ['ავტომატური ამოცნობა', 'Auto-detect']], ...ENCS.map(e => [e, e])]), A('txt', ['ან ჩასვი დამახინჯებული ტექსტი (mojibake)', 'or paste garbled text (mojibake)'], '', 70), S('wrong', ['ჩასმული ტექსტი არასწორად წაიკითხეს როგორც', 'Pasted text was wrongly read as'], [['auto', ['ავტომატური', 'Auto']], ['windows-1252', 'windows-1252'], ['windows-1251', 'windows-1251'], ['iso-8859-1', 'iso-8859-1'], ['koi8-r', 'koi8-r'], ['ibm866', 'ibm866']])],
      run: async ({ file, enc, txt, wrong }, U) => {
        if (file) {
          const u = await slice(file, 0, Math.min(file.size, 50 << 20)); let g = null, use = enc;
          if (enc === 'auto') { g = guessEnc(u); use = g[0][0]; }
          let t; try { t = new TextDecoder(use).decode(u); } catch { return { err: tr(['ბრაუზერს ეს კოდირება არ აქვს', 'This browser lacks that encoding']) }; }
          t = t.replace(/^\ufeff/, '');
          return [{ kv: [[['კოდირება', 'Encoding'], use + (g && g[0][2] ? ` (${g[0][2]})` : ''), 1], ...(g && g.length > 1 ? [[['სხვა კანდიდატები', 'Other candidates'], g.slice(1, 4).map(x => x[0]).join(', ')]] : []), [['სიმბოლოები', 'Characters'], t.length]] }, { file: { name: baseN(file.name) + '.utf8.' + (extN(file.name) || 'txt'), data: t, mime: 'text/plain;charset=utf-8' } }, t.length > 200000 ? t.slice(0, 200000) + '\n…' : t, { note: ['თუ ტექსტი ისევ გაუგებარია, ხელით აირჩიე სხვა კოდირება.', 'If the text is still garbled, pick another encoding by hand.'] }];
        }
        if (txt && txt.trim()) {
          const tryE = e => { const m = revMap(e); const bytes = []; for (const ch of txt) { const b = m.get(ch); if (b === undefined) { const c = ch.codePointAt(0); if (c < 256) bytes.push(c); else return null; } else bytes.push(b); } return new TextDecoder('utf-8').decode(new Uint8Array(bytes)); };
          const cands = wrong === 'auto' ? ['windows-1252', 'windows-1251', 'iso-8859-1', 'koi8-r', 'ibm866'] : [wrong];
          const res = cands.map(e => [e, tryE(e)]).filter(x => x[1] !== null).map(x => [...x, encScore(x[1]) - (x[1].includes('\ufffd') ? 5 : 0)]).sort((a, b) => b[2] - a[2]);
          if (!res.length) return { err: tr(['ამ ტექსტის აღდგენა ვერ მოხერხდა', 'Could not repair this text']) };
          return [{ kv: [[['წაკითხული იყო როგორც', 'Was misread as'], res[0][0], 1]] }, res[0][1]];
        }
        return { note: ['აირჩიე ფაილი ან ჩასვი დამახინჯებული ტექსტი.', 'Choose a file or paste garbled text.'] };
      } },
    { id: 'file-compare', i: '⚖', n: ['ორი ფაილის შედარება', 'Compare two files'], k: 'file compare diff shedareba identical binary bytes sxvaoba text diff', d: ['ადარებს ორ ფაილს: იდენტურია თუ არა (SHA-256), პირველი განსხვავების offset, განსხვავებული ბაიტების რაოდენობა; ტექსტურ ფაილებზე — ხაზობრივი diff.', 'Compares two files: identical or not (SHA-256), first differing offset, number of differing bytes; for text files — a line diff.'], live: false, btn: ['შედარება', 'Compare'],
      f: [FL('a', ['ფაილი A', 'File A']), FL('b', ['ფაილი B', 'File B'])],
      run: async ({ a, b }, U, out) => {
        if (!a || !b) return { err: tr(['აირჩიე ორივე ფაილი', 'Choose both files']) };
        const CH = 4 << 20, mn = Math.min(a.size, b.size); let first = -1, diff = 0;
        for (let p = 0; p < mn; p += CH) { U.prog(out, tr('ვადარებ…', 'Comparing…'), p / mn); const x = await slice(a, p, p + CH), y = await slice(b, p, p + CH); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) { if (first < 0) first = p + i; diff++; } }
        const same = first < 0 && a.size === b.size; if (first < 0 && a.size !== b.size) first = mn;
        const kv = [[['A', 'A'], `${a.name} · ${U.size(a.size)} (${a.size} B)`], [['B', 'B'], `${b.name} · ${U.size(b.size)} (${b.size} B)`], [['შედეგი', 'Result'], same ? tr('✓ იდენტურია', '✓ Identical') : tr('✕ განსხვავდება', '✕ Different'), 1]];
        if (!same) { kv.push([['პირველი განსხვავება', 'First difference'], `0x${first.toString(16)} (${first})`]); kv.push([['განსხვავებული ბაიტები (საერთო სიგრძეში)', 'Differing bytes (common length)'], diff]); if (a.size !== b.size) kv.push([['ზომის სხვაობა', 'Size difference'], (b.size - a.size) + ' B']); }
        if (Math.max(a.size, b.size) < 800 << 20) { kv.push(['SHA-256 A', await U.hash('SHA-256', await slice(a, 0, a.size))]); kv.push(['SHA-256 B', await U.hash('SHA-256', await slice(b, 0, b.size))]); }
        const res = [{ kv }];
        if (!same && a.size < 3e6 && b.size < 3e6) { const ua = await slice(a, 0, a.size), ub = await slice(b, 0, b.size); if (!ua.subarray(0, 8000).includes(0) && !ub.subarray(0, 8000).includes(0)) { const d = lineDiff(new TextDecoder().decode(ua).split(/\r?\n/), new TextDecoder().decode(ub).split(/\r?\n/)); if (d) { const ad = d.filter(x => x[0] === '+').length, rm = d.filter(x => x[0] === '-').length; res.push({ note: [`ტექსტური diff: +${ad} / −${rm} ხაზი`, `Text diff: +${ad} / −${rm} lines`] }, { html: `<div class="fx-diff">${diffHTML(d)}</div>` }); } else res.push({ note: ['ფაილები ძალიან დიდია ხაზობრივი diff-ისთვის.', 'Too large for a line diff.'] }); } }
        return res;
      } },
    { id: 'folder-tree', i: '🌳', n: ['საქაღალდის ხე და ზომები', 'Folder tree & sizes'], k: 'folder tree directory saqaghalde xe structure size extension csv listing tree command', d: ['აირჩიე საქაღალდე და მიიღე მისი ხე ტექსტად (როგორც tree ბრძანება), ფაილების CSV სია ზომებით და სტატისტიკა გაფართოებების მიხედვით.', 'Pick a folder and get its tree as text (like the tree command), a CSV list of files with sizes and stats by extension.'], ui: treeUI },
    { id: 'csv-split', i: '🪓', n: ['CSV-ის დაყოფა ხაზებით', 'Split CSV by rows'], k: 'csv split dayofa rows xazebi excel large header chunks', d: ['დიდ CSV ფაილს ყოფს რამდენიმე ფაილად N ხაზის მიხედვით, სათაურის ხაზის შენარჩუნებით. ბრჭყალებში მოთავსებულ ახალ ხაზებს სწორად ითვალისწინებს.', 'Splits a large CSV into files of N rows each, keeping the header row. Handles quoted line breaks correctly.'], live: false, btn: ['დაყოფა', 'Split'],
      f: [FL('file', ['CSV ფაილი', 'CSV file'], false, '.csv,.tsv,.txt,text/csv'), A('txt', ['ან ჩასვი CSV', 'or paste CSV'], '', 70), R(N('rows', ['ხაზი თითო ფაილში', 'Rows per file'], 1000, 1), C('head', ['სათაური ყველა ფაილში', 'Header in every file'], true)), I('name', ['ფაილების სახელი', 'File name'], '')],
      run: async ({ file, txt, rows, head, name }, U) => {
        let t = file ? await U.readText(file) : txt || ''; if (!t.trim()) return { err: tr(['აირჩიე CSV ფაილი ან ჩასვი ტექსტი', 'Choose a CSV file or paste text']) };
        const bom = t.charCodeAt(0) === 0xfeff; if (bom) t = t.slice(1); const recs = csvRecords(t), h = head ? recs[0] : null, body = head ? recs.slice(1) : recs, n = Math.max(1, Math.round(rows) || 1000);
        if (!body.length) return { err: tr(['მონაცემების ხაზები ვერ ვიპოვე', 'No data rows found']) };
        const bn = (name || '').trim() || (file ? baseN(file.name) : 'data'), parts = [];
        for (let i = 0; i < body.length; i += n) parts.push({ name: `${bn}_part${String(parts.length + 1).padStart(3, '0')}.csv`, data: (bom ? '\ufeff' : '') + (h !== null ? h + '\r\n' : '') + body.slice(i, i + n).join('\r\n') + '\r\n' });
        const b = U.el('div', { class: 'tb-btns' }, `<button class="tb-btn pri">⬇ ZIP (${parts.length})</button>`); if (b.firstChild) b.firstChild.onclick = () => U.zip(parts, bn + '_split.zip');
        return [{ kv: [[['მონაცემების ხაზები', 'Data rows'], body.length], [['ფაილები', 'Files'], parts.length, 1], [['სათაური', 'Header'], h ? h.slice(0, 80) : '—']] }, b, ...(parts.length <= 12 ? parts.map(p => ({ file: { name: p.name, data: p.data, mime: 'text/csv;charset=utf-8' } })) : [])];
      } },
    { id: 'big-text-viewer', i: '📜', n: ['დიდი ტექსტური ფაილის / ლოგის ნახვა', 'Large text / log viewer'], k: 'big large text file viewer log didi faili logi search grep open chunks gb', d: ['ხსნის ძალიან დიდ ტექსტურ ფაილებს და ლოგებს (თუნდაც გიგაბაიტიანს) ნაწილ-ნაწილ, ეძებს მთელ ფაილში (რეგისტრით ან regex-ით) და ნაპოვნ ხაზებს ჩამოსატვირთად აგროვებს.', 'Opens very large text files and logs (even gigabytes) in chunks, searches the whole file (case or regex) and lets you download matching lines.'], ui: bigTextUI },
    { id: 'data-uri-to-file', i: '🔓', n: ['Data URI / Base64 → ფაილი', 'Data URI / Base64 → file'], k: 'data uri base64 decode file image gashifvra failad data:image restore', d: ['„data:…“ ბმულს ან Base64 ტექსტს აქცევს ისევ ფაილად: ადგენს ტიპს, აჩვენებს სურათს/აუდიოს/ტექსტს და ჩამოტვირთავს. (ფაილი → Base64 — იხ. „ფაილი → Base64“).', 'Turns a “data:…” URI or Base64 text back into a file: detects the type, previews image/audio/text and downloads it. (File → Base64 — see “File → Base64”.)'],
      f: [A('s', ['Data URI ან Base64', 'Data URI or Base64'], '', 140), I('name', ['ფაილის სახელი (გაფართოების გარეშე)', 'File name (no extension)'], 'decoded')],
      run: ({ s, name }, U) => {
        s = String(s || '').trim(); if (!s) return { note: ['ჩასვი data:… ბმული ან Base64 ტექსტი.', 'Paste a data:… URI or Base64 text.'] };
        let mime = '', u8;
        try {
          const m = /^data:([^;,]*)((?:;[^;,]*)*?),([\s\S]*)$/i.exec(s);
          if (m) { mime = m[1]; const b64 = /;base64/i.test(m[2]); u8 = b64 ? Uint8Array.from(atob(m[3].replace(/\s+/g, '')), c => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(m[3])); }
          else { const c = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/'); if (!/^[A-Za-z0-9+/]*=*$/.test(c)) return { err: tr(['ეს არც data URI-ა და არც სწორი Base64', 'This is neither a data URI nor valid Base64']) }; u8 = Uint8Array.from(atob(c + '==='.slice((c.length + 3) % 4)), x => x.charCodeAt(0)); }
        } catch { return { err: tr(['გაშიფვრა ვერ მოხერხდა — შეამოწმე ტექსტი', 'Could not decode — check the text']) }; }
        const sn = sniff(u8), mt = mime || (sn ? sn.mime : 'application/octet-stream'), ext = sn ? sn.ext : (mt.split('/')[1] || 'bin').replace(/\+.*/, '').replace('plain', 'txt');
        const nm = `${(name || 'decoded').trim() || 'decoded'}.${ext}`, out = [{ kv: [['MIME', mt], [['ამოცნობილი ტიპი', 'Detected type'], sn ? sn.label : '—'], [['ზომა', 'Size'], U.size(u8.length), 1]] }];
        let bin = ''; if (/^(image|audio|video)\//.test(mt) && u8.length < 30e6) { for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); const du = `data:${mt};base64,${btoa(bin)}`; out.push({ html: mt[0] === 'i' ? `<img class="tb-imgout" src="${du}" alt="" style="max-height:50vh">` : `<${mt[0] === 'a' ? 'audio' : 'video'} controls src="${du}" style="max-width:100%"></${mt[0] === 'a' ? 'audio' : 'video'}>` }); }
        else if (/^text\/|json|xml/.test(mt) || (sn && sn.alt.includes('txt'))) out.push(new TextDecoder().decode(u8.subarray(0, 100000)));
        out.push({ file: { name: nm, data: new Blob([u8], { type: mt }) } }); return out;
      } },
  ]);

  /* expose for tests */
  window.TBX.FX = { md5, crc32, sniff, words, enWords };
})();
