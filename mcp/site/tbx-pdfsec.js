/* PromptCraft Toolbox: PDF passwords and repair (our own code) on QPDF compiled to WASM
   (qpdf: Apache-2.0; @neslinesli93/qpdf-wasm build: ISC). See vendor/tbx/LICENSES.txt. Runs fully in the browser. */
(() => {
  const { add, U } = window.TBX;
  const tr = U.tr;
  const I = (k, l, v = '', ph) => ({ k, t: 's', l, v, ph });
  const PW = (k, l) => ({ k, t: 'pwd', l, v: '' });
  const S = (k, l, o, v) => ({ k, t: 'sel', l, o, v: v ?? (Array.isArray(o[0]) ? o[0][0] : o[0]) });
  const C = (k, l, v = false) => ({ k, t: 'chk', l, v });
  const R = (...f) => ({ t: 'row', f });
  const P = () => ({ k: 'file', t: 'file', l: ['PDF ფაილი', 'PDF file'], accept: 'application/pdf,.pdf' });

  let factory = null, wasm = null;
  async function load() {
    if (!factory) { const prev = window.Module; await U.lib('vendor/tbx/qpdf/qpdf.js'); factory = window.Module; if (prev !== undefined) window.Module = prev; else delete window.Module; }
    if (!wasm) { const r = await fetch(U.abs('vendor/tbx/qpdf/qpdf.wasm')); if (!r.ok) throw new Error('qpdf.wasm'); wasm = await r.arrayBuffer(); }
  }
  /* run qpdf once on a fresh instance: args use /in.pdf and /out.pdf */
  async function qpdf(file, args) {
    await load(); const log = [], buf = new Uint8Array(await U.readBuf(file));
    /* this qpdf build binds console.log/error when an instance is created and ignores print/printErr,
       so swap them for the life of this one instance to capture qpdf's messages */
    const cl = console.log, ce = console.error, cap = (...a) => log.push(a.join(' '));
    console.log = cap; console.error = cap;
    let code = 0, out = null;
    try {
      const m = await factory({ wasmBinary: wasm, noInitialRun: true, print: cap, printErr: cap });
      console.log = cl; console.error = ce;
      m.FS.writeFile('/in.pdf', buf);
      try { code = m.callMain(args); } catch (e) { code = (e && e.status) ?? 1; }
      try { out = m.FS.readFile('/out.pdf'); } catch { }
    } finally { console.log = cl; console.error = ce; }
    return { code, out, log: log.join('\n') };
  }
  const need = f => (!f ? { note: ['ატვირთე PDF — ფაილი შენს კომპიუტერზე მუშავდება და არსად იგზავნება.', 'Upload a PDF — it is processed on your computer and sent nowhere.'] } : null);
  const res = (r, name, okNote) => {
    if (!r.out || (r.code !== 0 && r.code !== 3)) {
      const bad = /invalid password/i.test(r.log);
      return { err: bad ? tr('პაროლი არასწორია.', 'Wrong password.') : tr('ვერ მოხერხდა: ', 'Failed: ') + (r.log.split('\n').filter(Boolean).pop() || 'qpdf ' + r.code) };
    }
    const b = new Blob([r.out], { type: 'application/pdf' }), w = U.el('div');
    w.innerHTML = `<div class="tb-btns"><button class="tb-btn pri">⬇ ${U.esc(name)}</button><span class="tb-hint" style="margin:0;align-self:center">${U.size(b.size)}</span></div>`;
    w.querySelector('button').onclick = () => U.dl(name, b);
    return [w, okNote ? { note: okNote } : null, r.code === 3 ? { note: ['QPDF-მა მცირე გაფრთხილებები აჩვენა, მაგრამ ფაილი შეიქმნა.', 'QPDF showed minor warnings, but the file was created.'] } : null];
  };
  const base = n => String(n || 'document').replace(/\.pdf$/i, '');

  add('pdf', [
    { id: 'pdf-protect', i: '🔒', n: ['PDF-ზე პაროლის დადება', 'Password-protect a PDF'], k: 'pdf password protect encrypt lock aes 256 secure parolis dadeba', d: ['PDF-ს ადებს პაროლს AES-256 დაშიფვრით. სურვილისამებრ კრძალავ ბეჭდვას, ტექსტის კოპირებას და რედაქტირებას (მფლობელის პაროლით).', 'Locks a PDF with a password using AES-256 encryption. Optionally blocks printing, copying text and editing (with an owner password).'], live: false, btn: ['დაშიფვრა', 'Encrypt'],
      f: [P(), R(PW('up', ['გახსნის პაროლი', 'Open password']), PW('op', ['მფლობელის პაროლი (არასავ.)', 'Owner password (optional)'])), R(C('np', ['ბეჭდვის აკრძალვა', 'Block printing']), C('nc', ['კოპირების აკრძალვა', 'Block copying'])), C('nm', ['რედაქტირების აკრძალვა', 'Block editing'], true)],
      run: async ({ file, up, op, np, nc, nm }) => {
        const n = need(file); if (n) return n; if (!up && !op) return { err: tr('შეიყვანე მინიმუმ ერთი პაროლი.', 'Enter at least one password.') };
        const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); /* with restrictions and no owner password, the owner password must differ from the open one, or opening gives full rights */ const owner = op || ((np || nc || nm || !up) ? rnd() : up); const r = await qpdf(file, ['--encrypt', up || '', owner, '256', ...(np ? ['--print=none'] : []), ...(nc ? ['--extract=n'] : []), ...(nm ? ['--modify=none'] : []), '--', '/in.pdf', '/out.pdf']);
        return res(r, base(file.name) + '-protected.pdf', up ? ['ფაილი ახლა მხოლოდ პაროლით გაიხსნება. პაროლი შეინახე: მის გარეშე ფაილს ვერავინ აღადგენს.', 'The file now opens only with the password. Keep it safe: nobody can recover the file without it.'] : null);
      } },
    { id: 'pdf-unlock', i: '🔓', n: ['PDF-დან პაროლის მოხსნა', 'Remove a PDF password'], k: 'pdf unlock remove password decrypt unprotect parolis moxsna', d: ['შენი PDF-იდან ხსნის პაროლს და შეზღუდვებს, როცა პაროლი იცი — რომ ყოველ ჯერზე აღარ შეიყვანო. პაროლს არ „ტეხავს“.', 'Removes the password and restrictions from your PDF when you know the password, so you don\'t have to type it every time. It does not crack passwords.'], live: false, btn: ['მოხსნა', 'Unlock'],
      f: [P(), PW('pw', ['პაროლი (თუ მხოლოდ შეზღუდვებია, დატოვე ცარიელი)', 'Password (leave empty if only restrictions)'])],
      run: async ({ file, pw }) => { const n = need(file); if (n) return n; const r = await qpdf(file, ['--password=' + (pw || ''), '--decrypt', '/in.pdf', '/out.pdf']); return res(r, base(file.name) + '-unlocked.pdf'); } },
    { id: 'pdf-repair', i: '🛠', n: ['PDF-ის შეკეთება და ოპტიმიზაცია', 'Repair & optimise PDF'], k: 'repair pdf fix broken corrupted pdf linearize fast web view optimize', d: ['აკეთებს დაზიანებულ PDF-ს (გატეხილი სტრუქტურა, xref) და ოპტიმიზაციას: შეკუმშავს ობიექტებს და ამზადებს ინტერნეტით სწრაფი გახსნისთვის (linearize). ტექსტი და ხარისხი უცვლელი რჩება.', 'Repairs a damaged PDF (broken structure, xref) and optimises it: compresses objects and prepares it for fast web viewing (linearize). Text and quality stay unchanged.'], live: false, btn: ['შეკეთება', 'Repair'],
      f: [P(), R(C('lin', ['სწრაფი გახსნა ინტერნეტით (linearize)', 'Fast web view (linearize)'], true), C('cmp', ['მაქსიმალური უდანაკარგო შეკუმშვა', 'Maximum lossless compression'], true))],
      run: async ({ file, lin, cmp }) => { const n = need(file); if (n) return n; const r = await qpdf(file, [...(lin ? ['--linearize'] : []), ...(cmp ? ['--object-streams=generate', '--compress-streams=y', '--recompress-flate', '--compression-level=9'] : []), '/in.pdf', '/out.pdf']); const o = res(r, base(file.name) + '-fixed.pdf'); if (Array.isArray(o) && r.out) o.push({ kv: [[['მანამდე → მერე', 'Before → after'], `${U.size(file.size)} → ${U.size(r.out.length)}`, 1]] }); return o; } },
    { id: 'pdf-check', i: '🩺', n: ['PDF-ის შემოწმება (დაშიფვრა, სტრუქტურა)', 'Check a PDF (encryption, structure)'], k: 'pdf check validate encryption info permissions structure qpdf', d: ['ამოწმებს PDF-ის სტრუქტურას და აჩვენებს, დაშიფრულია თუ არა, რა შეზღუდვები აქვს (ბეჭდვა, კოპირება) და არის თუ არა შეცდომები.', 'Checks the PDF structure and shows whether it is encrypted, which restrictions it has (printing, copying) and any errors.'], live: false, btn: ['შემოწმება', 'Check'],
      f: [P(), PW('pw', ['პაროლი (თუ აქვს)', 'Password (if any)'])],
      run: async ({ file, pw }) => { const n = need(file); if (n) return n; const r = await qpdf(file, ['--password=' + (pw || ''), '--show-encryption', '/in.pdf']), c = await qpdf(file, ['--password=' + (pw || ''), '--check', '/in.pdf']); const ok = c.code === 0; return [{ kv: [[['სტრუქტურა', 'Structure'], /invalid password/i.test(c.log) ? tr('არ შემოწმდა — ჩაწერე პაროლი', 'Not checked — enter the password') : ok ? tr('✓ შეცდომები არ არის', '✓ No errors') : c.code === 3 ? tr('⚠ გაფრთხილებები', '⚠ Warnings') : tr('✗ შეცდომები', '✗ Errors'), 1], [['დაშიფვრა', 'Encryption'], /invalid password/i.test(r.log) ? tr('დაშიფრულია (პაროლი საჭიროა)', 'Encrypted (password needed)') : (r.code !== 0 && r.code !== 3) ? tr('უცნობია — ფაილი არ იკითხება', 'Unknown — file can\'t be read') : /not encrypted/i.test(r.log) ? tr('არ არის დაშიფრული', 'Not encrypted') : tr('დაშიფრულია', 'Encrypted')]] }, r.log + '\n\n' + c.log]; } },
  ]);
})();
