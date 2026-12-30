/* ===================== DATA BANK SOAL =====================
   Semua soal & pengaturan ada di window.BANK (tertanam di file HTML).
   Admin dapat mengubahnya lewat menu Admin, lalu mengunduh file aplikasi baru. */
const APP_SRC = "<!DOCTYPE html>\n" + document.documentElement.outerHTML; // salinan murni halaman untuk ekspor
const BANK = window.BANK;
const CFG_DEFAULT = { PG_PER_MODUL: 5, PG_MENIT: 60, ES_JUMLAH: 5, ES_MENIT: 30, ES_POP2023: 2, IV_TENGAH: 3, BOBOT: { pg: 0.5, es: 0.3, iv: 0.2 }, LULUS: 70, PENYELENGGARA: "Sistem Simulasi Ujian POP" };
const CFG = BANK.config = Object.assign({}, CFG_DEFAULT, BANK.config || {});
CFG.BOBOT = Object.assign({}, CFG_DEFAULT.BOBOT, CFG.BOBOT || {});
let MODS, PG, ESAI, ESAI_2023, WAWANCARA, WAWANCARA_PEMBUKA, WAWANCARA_PENUTUP;
function rebuildData() {
  MODS = BANK.mods;
  PG = MODS.map((_, m) => BANK.pg.filter(x => x.m === m).map(x => [x.q, x.a, x.w[0], x.w[1], x.w[2], x.e || ""]));
  ESAI = MODS.map((_, m) => BANK.esai.filter(x => x.m === m));
  ESAI_2023 = BANK.esai.filter(x => x.src);
  WAWANCARA = BANK.iv.filter(x => !x.role);
  WAWANCARA_PEMBUKA = BANK.iv.find(x => x.role === "pembuka") || null;
  WAWANCARA_PENUTUP = BANK.iv.find(x => x.role === "penutup") || null;
}
rebuildData();

/* ===================== UTIL ===================== */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = n => (Math.round(n * 10) / 10).toFixed(1).replace(".", ",");
const LET = "ABCD";
const norm = t => " " + String(t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " ";

function mkPG(m, row) {
  const opts = shuffle([row[1], row[2], row[3], row[4]]);
  return { m, q: row[0], opts, ans: opts.indexOf(row[1]), e: row[5] || "", sel: null, flag: false };
}
function scoreKW(text, item) {
  const n = norm(text), hit = [], miss = [];
  item.k.forEach(p => {
    const parts = p.split("|"), label = parts[0];
    const alts = parts.slice(1).length ? parts.slice(1) : [label];
    const ok = alts.some(a => { const x = norm(a).trim(); return x && n.includes(" " + x); });
    (ok ? hit : miss).push(label);
  });
  const words = n.trim() ? n.trim().split(" ").length : 0;
  let s = Math.min(100, hit.length / item.need * 100);
  if (words < 4) s = Math.min(s, 20);
  return { score: s, hit, miss, words };
}

/* ===================== NAVIGASI LAYAR ===================== */
let S = null, curScreen = "home";
const TITLES = { home: "SIMULASI UJIAN POP", info: "Ketentuan ujian", reg: "Data peserta", pg: "Ujian pilihan ganda", es: "Ujian esai", iv: "Ujian wawancara", res: "Hasil ujian", cert: "Sertifikat", learn: "Belajar per modul", mod: "Modul", p23: "Esai ujian POP 2023" };
const BACK = { info: "home", reg: "home", learn: "home", mod: "learn", res: "home", cert: "res", p23: "home" };
function go(name, title) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("on"));
  $("s-" + name).classList.add("on");
  curScreen = name;
  $("topTitle").textContent = title || TITLES[name];
  const inExam = ["pg", "es", "iv"].includes(name);
  $("backBtn").style.display = (BACK[name] || inExam) ? "block" : "none";
  if (!["pg", "es", "iv", "mod"].includes(name)) setNav("");
  window.scrollTo(0, 0);
}
$("backBtn").onclick = () => {
  if (["pg", "es", "iv"].includes(curScreen)) {
    confirmBox("Keluar dari ujian?", "Jawaban yang sudah diisi akan hilang dan ujian dibatalkan.", "Ya, keluar", () => { stopTimer(); stopMic(); S = null; go("home"); });
  } else go(BACK[curScreen] || "home");
};
function setNav(html) { $("nav").style.display = html ? "block" : "none"; $("navIn").innerHTML = html; }
function confirmBox(title, msg, okText, onOk, cancelText) {
  $("modalBox").innerHTML = `<h3>${title}</h3><p class="mut">${msg}</p><div class="row"><button class="btn sec" id="mNo">${cancelText || "Batal"}</button><button class="btn dark" id="mYes">${okText}</button></div>`;
  $("modal").classList.add("on");
  $("mNo").onclick = () => $("modal").classList.remove("on");
  $("mYes").onclick = () => { $("modal").classList.remove("on"); onOk(); };
}
window.addEventListener("beforeunload", e => { if (S && !S.result) { e.preventDefault(); e.returnValue = ""; } });

/* ===================== HOME & INFO ===================== */
let totalPG = 0, totalES = 0, totalIV = 0;
function renderStatic() {
  totalPG = BANK.pg.length; totalES = BANK.esai.length; totalIV = BANK.iv.length;
  $("modList").innerHTML = MODS.map((m, i) => `<li><span class="num">${i + 1}</span>${esc(m.name)}</li>`).join("");
  $("facts").innerHTML = `<div><b>${totalPG}</b><span>soal pilihan ganda</span></div><div><b>${totalES}</b><span>soal esai</span></div><div><b>${totalIV}</b><span>pertanyaan wawancara</span></div>`;
  $("infoBox").innerHTML = infoHTML();
  $("p23Count").textContent = ESAI_2023.length + " soal esai asli beserta contoh jawabannya";
  if (window.renderLearnList) renderLearnList();
}
function infoHTML() {
  const w = CFG.BOBOT;
  return `<h3>Struktur Ujian</h3><ol>
  <li><b>Pilihan Ganda</b> – ${CFG.PG_PER_MODUL * MODS.length} soal acak (${CFG.PG_PER_MODUL} per modul), waktu ${CFG.PG_MENIT} menit.</li>
  <li><b>Esai</b> – ${CFG.ES_JUMLAH} soal uraian (${CFG.ES_POP2023} di antaranya dari soal ujian POP 2023), waktu ${CFG.ES_MENIT} menit.</li>
  <li><b>Wawancara</b> – ${ivCount()} pertanyaan lisan oleh penguji virtual. Jawab dengan suara (mikrofon) atau ketik.</li></ol>
  <h3>Penilaian</h3><ul>
  <li>Nilai akhir = PG × ${w.pg * 100}% + Esai × ${w.es * 100}% + Wawancara × ${w.iv * 100}%.</li>
  <li>Esai & wawancara dinilai otomatis berdasarkan <b>poin kunci</b> materi yang Anda sebutkan. Jawablah lengkap dengan istilah yang tepat.</li>
  <li><b>LULUS</b> bila nilai akhir ≥ ${CFG.LULUS}. Peserta lulus mendapat <b>Sertifikat Simulasi Ujian POP Online</b> dengan nilai tertulis.</li></ul>
  <h3>Bank Soal</h3><p class="mut">${totalPG} soal pilihan ganda, ${totalES} soal esai, dan ${totalIV} pertanyaan wawancara dari ${MODS.length} modul. Soal diacak setiap ujian.</p>
  <h3>Tips</h3><ul><li>Gunakan Chrome di HP Android agar fitur suara berfungsi optimal.</li><li>Jangan menutup/refresh halaman selama ujian.</li></ul>
  <p class="mut" style="margin-top:12px">⚠️ Aplikasi ini adalah sarana latihan. Sertifikat yang dihasilkan adalah sertifikat simulasi, bukan sertifikat kompetensi resmi.</p>`;
}

/* ===================== REGISTRASI & MULAI ===================== */
function goRegister() {
  $("briefBox").innerHTML = `<h3>Sebelum mulai</h3><ul class="info" style="padding-left:20px;margin:6px 0">
    <li>Tahap 1: ${CFG.PG_PER_MODUL * MODS.length} soal PG · ${CFG.PG_MENIT} menit</li>
    <li>Tahap 2: ${CFG.ES_JUMLAH} soal esai · ${CFG.ES_MENIT} menit</li>
    <li>Tahap 3: wawancara ${ivCount()} pertanyaan</li>
    <li>Lulus bila nilai akhir ≥ <b>${CFG.LULUS}</b></li></ul>`;
  go("reg");
}
function ivCount() { return Math.min(CFG.IV_TENGAH, WAWANCARA.length) + (WAWANCARA_PEMBUKA ? 1 : 0) + (WAWANCARA_PENUTUP ? 1 : 0); }
function startExam() {
  const nm = $("nm").value.trim().replace(/\s+/g, " ");
  if (nm.length < 3) { $("nm").focus(); $("nm").style.borderColor = "var(--red)"; $("nmErr").style.display = "block"; return; }
  $("nm").style.borderColor = ""; $("nmErr").style.display = "none";
  const pg = [];
  PG.forEach((rows, m) => shuffle(rows).slice(0, CFG.PG_PER_MODUL).forEach(r => pg.push(mkPG(m, r))));
  // esai: sebagian dari soal POP 2023, sisanya dari modul lain (tiap soal dari modul berbeda bila memungkinkan)
  const p23 = shuffle(ESAI_2023).filter((e, i, a) => a.findIndex(x => x.m === e.m) === i).slice(0, CFG.ES_POP2023);
  const used = new Set(p23.map(e => e.m)), picked = new Set(p23);
  let rest = shuffle(ESAI.map((arr, m) => ({ m, item: shuffle(arr.filter(e => !e.src))[0] })).filter(x => x.item && !used.has(x.m)));
  let es = [...p23.map(item => ({ m: item.m, item })), ...rest];
  rest.forEach(x => picked.add(x.item));
  if (es.length < CFG.ES_JUMLAH) es = es.concat(shuffle(BANK.esai.filter(e => !picked.has(e))).map(item => ({ m: item.m, item })));
  es = es.slice(0, CFG.ES_JUMLAH).sort((a, b) => a.m - b.m).map(x => ({ ...x, text: "" }));
  const mids = shuffle(WAWANCARA).slice(0, CFG.IV_TENGAH).sort((a, b) => a.m - b.m);
  const iv = [WAWANCARA_PEMBUKA, ...mids, WAWANCARA_PENUTUP].filter(Boolean).map(item => ({ item, m: item.m, text: "" }));
  if (!pg.length || !es.length || !iv.length) { confirmBox("Bank soal belum lengkap", "Ujian membutuhkan minimal 1 soal pilihan ganda, 1 soal esai, dan 1 pertanyaan wawancara. Hubungi admin.", "Mengerti", () => { }); return; }
  S = { user: { nm, co: $("co").value.trim(), jb: $("jb").value.trim() }, pg: shuffle(pg), pgi: 0, es, esi: 0, iv, ivi: 0, voice: true, start: new Date() };
  startTimer(CFG.PG_MENIT * 60, () => finishPG(true));
  go("pg"); renderPG();
}

/* ===================== TIMER ===================== */
let tId = null;
function startTimer(sec, onEnd) {
  stopTimer(); let left = sec; const el = $("timer"); el.style.display = "block";
  const draw = () => { const m = Math.floor(left / 60), s = left % 60; el.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`; el.classList.toggle("warn", left <= 60); };
  draw();
  tId = setInterval(() => { left--; draw(); if (left <= 0) { stopTimer(); onEnd(); } }, 1000);
}
function stopTimer() { clearInterval(tId); tId = null; $("timer").style.display = "none"; }

/* ===================== PILIHAN GANDA ===================== */
function renderPG() {
  const i = S.pgi, it = S.pg[i], n = S.pg.length;
  $("pgProg").style.width = ((i + 1) / n * 100) + "%";
  $("pgCard").innerHTML = `<div class="qhead"><span>Soal <b>${i + 1}</b> dari ${n}</span><span class="tag">${MODS[it.m].short}</span></div>
    <div class="q">${esc(it.q)}</div>
    ${it.opts.map((o, k) => `<button class="opt ${it.sel === k ? "sel" : ""}" onclick="pickPG(${k})"><span class="l">${LET[k]}</span><span>${esc(o)}</span></button>`).join("")}
    <button class="flagbtn ${it.flag ? "on" : ""}" onclick="flagPG()">${it.flag ? "Ditandai ragu-ragu (ketuk untuk hapus)" : "Tandai ragu-ragu"}</button>`;
  $("pgGrid").innerHTML = S.pg.map((q, k) => `<button class="${q.flag ? "fl" : q.sel !== null ? "a" : ""} ${k === i ? "cur" : ""}" onclick="jumpPG(${k})">${k + 1}</button>`).join("");
  $("pgAns").textContent = `${S.pg.filter(q => q.sel !== null).length}/${n} terjawab`;
  setNav(`<button class="btn sec" ${i === 0 ? "disabled" : ""} onclick="jumpPG(${i - 1})">Sebelumnya</button>` +
    (i < n - 1 ? `<button class="btn dark" onclick="jumpPG(${i + 1})">Berikutnya</button>` : `<button class="btn ok" onclick="finishPG()">Selesai</button>`));
}
function pickPG(k) { S.pg[S.pgi].sel = k; renderPG(); }
function flagPG() { S.pg[S.pgi].flag = !S.pg[S.pgi].flag; renderPG(); }
function jumpPG(k) { S.pgi = k; renderPG(); window.scrollTo(0, 0); }
function finishPG(timeout) {
  const doIt = () => {
    stopTimer(); setNav("");
    S.pgDone = true;
    startTimer(CFG.ES_MENIT * 60, () => finishES(true));
    go("es"); renderES();
  };
  if (timeout === true) { alert("Waktu pilihan ganda habis. Lanjut ke tahap Esai."); return doIt(); }
  const un = S.pg.filter(q => q.sel === null).length, fl = S.pg.filter(q => q.flag).length;
  confirmBox("Selesaikan pilihan ganda?", (un ? `Masih ada <b>${un} soal belum dijawab</b>. ` : "Semua soal sudah dijawab. ") + (fl ? `${fl} soal ditandai ragu. ` : "") + "Setelah lanjut, jawaban PG tidak bisa diubah.", "Lanjut ke Esai", doIt, "Periksa lagi");
}

/* ===================== ESAI ===================== */
function renderES() {
  const i = S.esi, it = S.es[i], n = S.es.length;
  $("esProg").style.width = ((i + 1) / n * 100) + "%";
  $("esCard").innerHTML = `<div class="qhead"><span>Esai <b>${i + 1}</b> dari ${n}</span><span>${it.item.src ? `<span class="tag y">Soal ${it.item.src}</span> ` : ""}<span class="tag">${MODS[it.m].short}</span></span></div>
    <div class="q">${esc(it.item.q)}</div>
    <textarea class="t" id="esTxt" placeholder="Tulis jawaban Anda di sini secara lengkap dan jelas…">${esc(it.text)}</textarea>
    <div class="mut" style="font-size:12px;margin-top:4px" id="esWc"></div>
    <p class="mut" style="font-size:13px;margin:6px 0 0">Bisa juga mengetik dengan suara lewat ikon mikrofon di keyboard HP.</p>`;
  const ta = $("esTxt"), wc = () => { const w = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0; $("esWc").textContent = w + " kata"; };
  ta.oninput = () => { S.es[S.esi].text = ta.value; wc(); }; wc();
  setNav(`<button class="btn sec" ${i === 0 ? "disabled" : ""} onclick="moveES(-1)">Sebelumnya</button>` +
    (i < n - 1 ? `<button class="btn dark" onclick="moveES(1)">Berikutnya</button>` : `<button class="btn ok" onclick="finishES()">Selesai</button>`));
}
function moveES(d) { S.esi += d; renderES(); window.scrollTo(0, 0); }
function finishES(timeout) {
  const doIt = () => { stopTimer(); setNav(""); go("iv"); startIV(); };
  if (timeout === true) { alert("Waktu esai habis. Lanjut ke tahap Wawancara."); return doIt(); }
  const empty = S.es.filter(e => !e.text.trim()).length;
  confirmBox("Selesaikan esai?", (empty ? `<b>${empty} soal esai masih kosong.</b> ` : "") + "Berikutnya adalah sesi wawancara dengan penguji virtual.", "Mulai Wawancara", doIt, "Periksa lagi");
}

/* ===================== WAWANCARA ===================== */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, recOn = false;
function speak(t) {
  if (!S || !S.voice || !("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); u.lang = "id-ID"; u.rate = 1;
    const v = speechSynthesis.getVoices().find(v => /^id/i.test(v.lang)); if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) { }
}
function bubble(cls, html) { const d = document.createElement("div"); d.className = "bub " + cls; d.innerHTML = html; $("chat").appendChild(d); d.scrollIntoView({ behavior: "smooth", block: "end" }); return d; }
function startIV() {
  $("chat").innerHTML = ""; S.ivi = 0;
  const hi = `Selamat datang, ${S.user.nm}. Saya penguji virtual sesi wawancara. Saya akan mengajukan ${S.iv.length} pertanyaan. Jawablah dengan jelas dan lengkap, seperti Anda menjawab penguji sungguhan.`;
  bubble("p", `<div class="who">Penguji</div>${esc(hi)}`);
  speak(hi);
  setTimeout(askIV, 600);
}
function askIV() {
  const it = S.iv[S.ivi];
  bubble("p", `<div class="who">Penguji, pertanyaan ${S.ivi + 1} dari ${S.iv.length}</div>${esc(it.item.q)}`);
  speak(it.item.q);
  $("ivInput").innerHTML = `<label class="f" style="margin-top:0" for="ivTxt">Jawaban Anda</label>
    <textarea class="t" id="ivTxt" style="min-height:120px" placeholder="${SR ? "Ketuk Jawab dengan suara lalu bicara, atau ketik jawaban" : "Ketik jawaban Anda"}"></textarea>
    <div class="mic">${SR ? `<button id="micBtn" onclick="toggleMic()">Jawab dengan suara</button>` : ""}
    <button onclick="speak(S.iv[S.ivi].item.q)">Dengarkan lagi</button>
    <button onclick="S.voice=!S.voice;if(!S.voice)speechSynthesis.cancel();this.textContent=S.voice?'Suara penguji: aktif':'Suara penguji: mati'">${S.voice ? "Suara penguji: aktif" : "Suara penguji: mati"}</button></div>
    ${SR ? "" : `<p class="mut" style="font-size:12px">Perangkat/browser ini tidak mendukung pengenalan suara. Gunakan ikon mikrofon di keyboard HP atau ketik jawaban.</p>`}
    <button class="btn dark" onclick="sendIV()">Kirim jawaban</button>`;
}
function toggleMic() {
  if (recOn) return stopMic();
  try {
    rec = new SR(); rec.lang = "id-ID"; rec.continuous = true; rec.interimResults = true;
    const ta = $("ivTxt"); const base = ta.value ? ta.value.trim() + " " : ""; let fin = "";
    rec.onresult = e => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) fin += r[0].transcript + " "; else interim += r[0].transcript; }
      ta.value = base + fin + interim;
    };
    rec.onend = () => { recOn = false; const b = $("micBtn"); if (b) { b.classList.remove("rec"); b.textContent = "Jawab dengan suara"; } };
    rec.onerror = ev => { if (ev.error === "not-allowed" || ev.error === "service-not-allowed") alert("Izin mikrofon ditolak atau tidak tersedia. Silakan ketik jawaban Anda."); };
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    rec.start(); recOn = true;
    const b = $("micBtn"); b.classList.add("rec"); b.textContent = "Berhenti merekam";
  } catch (e) { alert("Mikrofon tidak dapat digunakan di perangkat ini. Silakan ketik jawaban."); }
}
function stopMic() { try { rec && rec.stop(); } catch (e) { } recOn = false; }
function sendIV() {
  stopMic();
  const txt = $("ivTxt").value.trim();
  if (!txt) { $("ivTxt").focus(); return; }
  const it = S.iv[S.ivi]; it.text = txt; it.res = scoreKW(txt, it.item);
  bubble("u", esc(txt));
  const s = it.res.score;
  const fb = s >= 80 ? "Baik sekali, jawaban Anda sudah mencakup poin-poin penting." : s >= 50 ? "Cukup baik. Ada beberapa poin yang masih bisa dilengkapi." : "Terima kasih. Jawaban Anda masih kurang lengkap.";
  S.ivi++;
  const last = S.ivi >= S.iv.length;
  setTimeout(() => {
    bubble("p fb", `<div class="who">Penguji</div>${fb}`);
    if (!last) { speak(fb); setTimeout(askIV, 900); }
    else {
      const bye = "Sesi wawancara selesai. Terima kasih atas jawaban Anda. Silakan lihat hasil ujian.";
      speak(fb + " " + bye);
      bubble("p", `<div class="who">Penguji</div>${bye}`);
      $("ivInput").innerHTML = `<button class="btn ok" onclick="finishExam()">Lihat hasil ujian</button>`;
    }
  }, 400);
  $("ivInput").innerHTML = `<p class="mut" style="margin:0">Penguji sedang menilai…</p>`;
}

/* ===================== HASIL ===================== */
function predikat(v) { return v >= 90 ? "Sangat Memuaskan" : v >= 80 ? "Memuaskan" : v >= CFG.LULUS ? "Baik" : "Belum Lulus"; }
function finishExam() {
  try { speechSynthesis.cancel(); } catch (e) { }
  const pgOk = S.pg.filter(q => q.sel === q.ans).length;
  const pg = pgOk / S.pg.length * 100;
  S.es.forEach(e => e.res = scoreKW(e.text, e.item));
  const es = S.es.reduce((a, e) => a + e.res.score, 0) / S.es.length;
  const iv = S.iv.reduce((a, e) => a + e.res.score, 0) / S.iv.length;
  const total = pg * CFG.BOBOT.pg + es * CFG.BOBOT.es + iv * CFG.BOBOT.iv;
  S.result = { pg, es, iv, total, pgOk, pass: total >= CFG.LULUS, date: new Date() };
  S.result.no = certNo();
  renderResult(); go("res");
}
function renderResult() {
  const r = S.result;
  $("resTop").innerHTML = `<div class="ltag ${r.pass ? "pass" : "fail"}"><span class="hole"></span><div class="hd">${r.pass ? "LULUS" : "BELUM LULUS"}</div>
    <div class="val">${fmt(r.total)}</div><div class="cap">Nilai akhir, batas lulus ${CFG.LULUS}</div>
    <div class="who"><b>${esc(S.user.nm)}</b>${r.pass ? `Predikat ${predikat(r.total)}. Sertifikat simulasi siap diunduh.` : `Kurang ${fmt(CFG.LULUS - r.total)} poin. Pelajari pembahasan di bawah lalu coba lagi.`}</div></div>`;
  const cls = v => v < 60 ? "lo" : v >= 80 ? "hi" : "";
  const bar = (l, v, ex) => `<div class="b"><div><span>${l}</span><span>${fmt(v)}</span></div><div class="tr"><i class="${cls(v)}" style="width:${v}%"></i></div>${ex ? `<div class="mut" style="font-size:13px;font-weight:400">${ex}</div>` : ""}</div>`;
  $("resBars").innerHTML = `<h3>Rincian nilai</h3>` +
    bar(`Pilihan ganda (bobot ${CFG.BOBOT.pg * 100}%)`, r.pg, `${r.pgOk} benar dari ${S.pg.length} soal`) +
    bar(`Esai (bobot ${CFG.BOBOT.es * 100}%)`, r.es) + bar(`Wawancara (bobot ${CFG.BOBOT.iv * 100}%)`, r.iv) +
    `<h3 style="margin-top:20px">Pilihan ganda per modul</h3><p class="mut" style="margin:0">Merah berarti modul ini perlu dipelajari lagi.</p>` +
    MODS.map((m, k) => { const qs = S.pg.filter(q => q.m === k); if (!qs.length) return ""; const ok = qs.filter(q => q.sel === q.ans).length; return bar(`${k + 1}. ${m.short}`, ok / qs.length * 100, `${ok} dari ${qs.length} benar`); }).join("");
  $("resActions").innerHTML = (r.pass ? `<button class="btn" onclick="showCert()">Lihat dan unduh sertifikat</button>` : "") +
    `<div class="row"><button class="btn sec" onclick="goRegister()">Ulangi ujian</button><button class="btn sec" onclick="go('learn')">Belajar lagi</button></div>`;
  document.querySelectorAll("#rvTabs button").forEach(b => b.onclick = () => { document.querySelectorAll("#rvTabs button").forEach(x => x.classList.toggle("on", x === b)); renderReview(b.dataset.t); });
  document.querySelectorAll("#rvTabs button").forEach((x, k) => x.classList.toggle("on", k === 0));
  renderReview("pg");
}
function kwPills(res) { return res.hit.map(h => `<span class="pill y">✓ ${esc(h)}</span>`).join("") + res.miss.map(h => `<span class="pill n">○ ${esc(h)}</span>`).join(""); }
function renderReview(t) {
  let h = "";
  if (t === "pg") {
    h = `<p class="mut" style="margin:0 4px 8px">Ketuk soal untuk melihat pembahasan. Soal salah ditampilkan lebih dulu.</p>` +
      S.pg.map((q, i) => ({ q, i })).sort((a, b) => (a.q.sel === a.q.ans) - (b.q.sel === b.q.ans)).map(({ q, i }) => {
        const ok = q.sel === q.ans;
        return `<details class="rv"><summary><span class="dot ${ok ? "y" : "n"}">${ok ? "✓" : "✕"}</span><span>${i + 1}. ${esc(q.q)}</span></summary><div class="bd">
          ${q.opts.map((o, k) => `<div class="opt ${k === q.ans ? "right" : k === q.sel ? "wrong" : ""}" style="padding:8px;margin-bottom:6px"><span class="l">${LET[k]}</span><span>${esc(o)}</span></div>`).join("")}
          ${q.sel === null ? `<p class="mut">Tidak dijawab.</p>` : ""}${q.e ? `<div class="expl">${esc(q.e)}</div>` : ""}<p class="mut" style="font-size:12px">Modul: ${MODS[q.m].name}</p></div></details>`;
      }).join("");
  } else {
    const arr = t === "es" ? S.es : S.iv;
    h = arr.map((e, i) => `<details class="rv"><summary><span class="dot ${e.res.score >= 60 ? "y" : "n"}">${Math.round(e.res.score)}</span><span>${i + 1}. ${esc(e.item.q)}</span></summary><div class="bd">
      <b>Jawaban Anda:</b><p style="white-space:pre-wrap;margin:4px 0 10px">${e.text ? esc(e.text) : "<i class='mut'>(kosong)</i>"}</p>
      <b>Poin kunci</b> (${e.res.hit.length} terpenuhi, butuh ${e.item.need} untuk nilai penuh):<div style="margin:6px 0 10px">${kwPills(e.res)}</div>
      <div class="expl"><b>Contoh jawaban:</b> ${esc(e.item.model)}</div></div></details>`).join("");
  }
  $("rvBody").innerHTML = h;
}

/* ===================== SERTIFIKAT ===================== */
function certNo() {
  const d = new Date(), s = S.user.nm + "|" + d.getTime() + "|" + S.result.total;
  let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `SIM-POP/${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}/${(h >>> 0).toString(36).toUpperCase().padStart(7, "0").slice(0, 7)}`;
}
function fitText(ctx, txt, maxW, size, font) { let s = size; do { ctx.font = font.replace("{s}", s); s -= 2; } while (ctx.measureText(txt).width > maxW && s > 20); }
function drawCert() {
  const c = $("cert"), x = c.getContext("2d"), W = c.width, H = c.height, r = S.result, CX = W / 2;
  const NAVY = "#22333b", YEL = "#ffc20e", ORG = "#005eb8", GOLD = "#c9971c", SERIF = "Georgia,'Times New Roman',serif", SANS = "system-ui,'Segoe UI',Roboto,Arial,sans-serif";
  x.clearRect(0, 0, W, H);
  x.fillStyle = "#fffdf6"; x.fillRect(0, 0, W, H);
  // watermark
  x.save(); x.globalAlpha = .04; x.fillStyle = NAVY; x.font = `900 360px ${SANS}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("POP", CX, H / 2 + 40); x.restore();
  // borders
  x.strokeStyle = NAVY; x.lineWidth = 28; x.strokeRect(30, 30, W - 60, H - 60);
  x.strokeStyle = GOLD; x.lineWidth = 4; x.strokeRect(62, 62, W - 124, H - 124);
  x.lineWidth = 1.5; x.strokeRect(72, 72, W - 144, H - 144);
  // hazard stripes top
  x.save(); x.beginPath(); x.rect(74, 74, W - 148, 22); x.clip();
  for (let i = -40; i < W; i += 44) { x.fillStyle = YEL; x.beginPath(); x.moveTo(i, 96); x.lineTo(i + 22, 74); x.lineTo(i + 44, 74); x.lineTo(i + 22, 96); x.fill(); x.fillStyle = NAVY; x.beginPath(); x.moveTo(i + 22, 96); x.lineTo(i + 44, 74); x.lineTo(i + 66, 74); x.lineTo(i + 44, 96); x.fill(); }
  x.restore();
  // emblem
  x.beginPath(); x.arc(CX, 200, 74, 0, Math.PI * 2); x.fillStyle = NAVY; x.fill();
  x.lineWidth = 8; x.strokeStyle = YEL; x.stroke();
  x.beginPath(); x.arc(CX, 200, 60, 0, Math.PI * 2); x.lineWidth = 2; x.strokeStyle = "rgba(245,179,1,.6)"; x.stroke();
  // helmet icon
  x.fillStyle = YEL; x.beginPath(); x.arc(CX, 196, 34, Math.PI, 0); x.fill(); x.fillRect(CX - 46, 194, 92, 10); x.fillStyle = NAVY; x.fillRect(CX - 5, 162, 10, 32);
  x.fillStyle = "#fff"; x.font = `800 22px ${SANS}`; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillText("POP", CX, 240);
  // titles
  x.fillStyle = NAVY; x.font = `700 96px ${SERIF}`; if ("letterSpacing" in x) x.letterSpacing = "14px";
  x.fillText("SERTIFIKAT", CX + 7, 360); if ("letterSpacing" in x) x.letterSpacing = "4px";
  x.fillStyle = ORG; x.font = `800 36px ${SANS}`; x.fillText("SIMULASI UJIAN POP ONLINE", CX + 2, 418); if ("letterSpacing" in x) x.letterSpacing = "0px";
  x.fillStyle = "#5b6675"; x.font = `400 24px ${SANS}`; x.fillText("Pengawas Operasional Pertama · Pertambangan Mineral dan Batubara", CX, 460);
  x.font = `600 20px ${SANS}`; x.fillStyle = "#7a8594"; x.fillText("Nomor: " + r.no, CX, 498);
  x.fillStyle = "#3a4552"; x.font = `italic 28px ${SERIF}`; x.fillText("Diberikan kepada:", CX, 568);
  // name
  x.fillStyle = NAVY; fitText(x, S.user.nm, 1300, 76, `italic 700 {s}px ${SERIF}`); x.fillText(S.user.nm, CX, 650);
  x.strokeStyle = GOLD; x.lineWidth = 3; x.beginPath(); x.moveTo(CX - 480, 676); x.lineTo(CX + 480, 676); x.stroke();
  const sub = [S.user.jb, S.user.co].filter(Boolean).join(" · ");
  if (sub) { x.fillStyle = "#5b6675"; fitText(x, sub, 1200, 26, `500 {s}px ${SANS}`); x.fillText(sub, CX, 716); }
  x.fillStyle = "#3a4552"; x.font = `400 26px ${SANS}`;
  x.fillText("telah mengikuti Simulasi Ujian POP Online dan dinyatakan LULUS dengan nilai akhir:", CX, 768);
  // score box
  const bw = 380, bh = 116, bx = CX - bw / 2, by = 792;
  x.fillStyle = NAVY; x.beginPath(); if (x.roundRect) x.roundRect(bx, by, bw, bh, 18); else x.rect(bx, by, bw, bh); x.fill();
  x.strokeStyle = YEL; x.lineWidth = 4; x.stroke();
  x.fillStyle = YEL; x.font = `900 84px ${SANS}`; x.fillText(fmt(r.total), CX, by + 88);
  x.fillStyle = "#1d9a58"; x.font = `800 30px ${SANS}`; x.fillText("Predikat: " + predikat(r.total).toUpperCase(), CX, 958);
  x.fillStyle = "#3a4552"; x.font = `500 24px ${SANS}`;
  x.fillText(`Pilihan Ganda: ${fmt(r.pg)}   •   Esai: ${fmt(r.es)}   •   Wawancara: ${fmt(r.iv)}`, CX, 1004);
  // date & signature
  const dStr = r.date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  x.textAlign = "center"; x.fillStyle = "#5b6675"; x.font = `400 22px ${SANS}`; x.fillText("Diterbitkan pada", 380, 1058);
  x.fillStyle = NAVY; x.font = `700 28px ${SANS}`; x.fillText(dStr, 380, 1096);
  x.strokeStyle = "#9aa4b1"; x.lineWidth = 2; x.beginPath(); x.moveTo(1210, 1080); x.lineTo(1540, 1080); x.stroke();
  x.fillStyle = NAVY; x.font = `700 24px ${SANS}`; fitText(x, CFG.PENYELENGGARA || "Sistem Simulasi Ujian POP", 420, 24, `700 {s}px ${SANS}`); x.fillText(CFG.PENYELENGGARA || "Sistem Simulasi Ujian POP", 1375, 1112);
  x.fillStyle = "#5b6675"; x.font = `italic 20px ${SERIF}`; x.fillText("penilaian otomatis", 1375, 1060);
  // small seal
  x.beginPath(); x.arc(CX, 1080, 46, 0, Math.PI * 2); x.fillStyle = YEL; x.fill(); x.strokeStyle = NAVY; x.lineWidth = 4; x.stroke();
  x.fillStyle = NAVY; x.font = `900 20px ${SANS}`; x.fillText("LULUS", CX, 1088);
  // disclaimer
  x.fillStyle = "#8a94a1"; x.font = `400 17px ${SANS}`;
  x.fillText("Sertifikat ini adalah bukti kelulusan simulasi/latihan dan BUKAN sertifikat kompetensi resmi Pengawas Operasional.", CX, 1150);
}
function showCert() { go("cert"); drawCert(); $("shareBtn").style.display = navigator.canShare ? "block" : "none"; }
function certFile(cb) { $("cert").toBlob(b => cb(b, `Sertifikat_Simulasi_POP_${S.user.nm.replace(/[^a-z0-9]+/gi, "_")}.png`), "image/png"); }
function downloadCert() {
  certFile((b, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); });
}
function shareCert() {
  certFile(async (b, name) => {
    const f = new File([b], name, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: "Sertifikat Simulasi Ujian POP", text: `Saya lulus Simulasi Ujian POP dengan nilai ${fmt(S.result.total)}!` }); } catch (e) { } }
    else downloadCert();
  });
}

/* ===================== MODE BELAJAR ===================== */
let L = null;
window.renderLearnList = function () {
  $("learnList").innerHTML = MODS.map((m, i) => `<button class="sign" onclick="openMod(${i})"><div class="pict" style="background:var(--slate);width:64px"><span class="disp" style="color:var(--yel);font-size:30px;font-weight:700">${i + 1}</span></div><div class="tx"><b>${esc(m.name)}</b><span>${PG[i].length} soal pilihan ganda, ${ESAI[i].length} soal esai</span></div></button>`).join("");
};
function openMod(i) {
  L = { m: i, tab: "sum" };
  go("mod", MODS[i].short);
  document.querySelectorAll("#modTabs button").forEach(b => { b.classList.toggle("on", b.dataset.t === "sum"); b.onclick = () => { document.querySelectorAll("#modTabs button").forEach(x => x.classList.toggle("on", x === b)); modTab(b.dataset.t); }; });
  modTab("sum");
}
function practiceHTML(items, pre, labelFn) {
  L.items = items; L.pre = pre;
  return items.map((it, k) => `<div class="card"><div class="qhead"><span>${labelFn(it, k)}</span>${it.src ? `<span class="tag y">Soal ${it.src}</span>` : ""}</div><div class="q" style="font-size:17px">${esc(it.q)}</div>
      <textarea class="t" id="${pre}x${k}" style="min-height:120px" placeholder="Tulis jawaban latihan Anda"></textarea>
      <div class="row"><button class="btn dark" onclick="checkLx(${k})">Periksa jawaban</button><button class="btn sec" onclick="showLx(${k})">Lihat contoh</button></div><div id="${pre}r${k}"></div></div>`).join("");
}
function modTab(t) {
  L.tab = t; setNav("");
  if (t === "sum") $("modBody").innerHTML = `<div class="card sum"><h3 style="margin-bottom:12px">${L.m + 1}. ${MODS[L.m].name}</h3>${RINGKASAN[L.m] || "<p class='mut'>Ringkasan untuk modul ini belum tersedia.</p>"}</div>
    <button class="btn" onclick="document.querySelector('#modTabs [data-t=quiz]').click()">Latihan soal modul ini</button>`;
  if (t === "quiz") { L.qs = shuffle(PG[L.m]).map(r => mkPG(L.m, r)); L.qi = 0; L.ok = 0; if (!L.qs.length) { $("modBody").innerHTML = "<p class='mut'>Belum ada soal pilihan ganda untuk modul ini.</p>"; return; } renderQuiz(); }
  if (t === "es") {
    const items = [...ESAI[L.m], ...WAWANCARA.filter(w => w.m === L.m)], ne = ESAI[L.m].length;
    $("modBody").innerHTML = `<p class="mut" style="margin:0 2px 12px">Tulis jawaban, lalu ketuk <b>Periksa jawaban</b> untuk melihat poin kunci yang sudah Anda sebut.</p>` +
      practiceHTML(items, "m", (it, k) => k < ne ? `Esai <b>${k + 1}</b>` : `Wawancara <b>${k - ne + 1}</b>`);
  }
}
function openPOP2023() {
  L = { m: null };
  go("p23");
  $("p23Body").innerHTML = `<div class="card" style="border-left:5px solid var(--yel)"><h3>Soal esai ujian POP 2023</h3><p class="mut" style="margin:0">${ESAI_2023.length} soal dari ujian POP 2023. Contoh jawaban diambil dari dokumen jawaban POP 2023. Dua soal dari daftar ini juga muncul di setiap simulasi ujian.</p></div>` +
    practiceHTML(ESAI_2023, "p", (it, k) => `Soal <b>${k + 1}</b> <span class="mut">${MODS[it.m].short}</span>`);
}
function checkLx(k) {
  const it = L.items[k], res = scoreKW($(L.pre + "x" + k).value, it);
  $(L.pre + "r" + k).innerHTML = `<p style="margin:12px 0 6px"><b>Skor ${Math.round(res.score)}</b> <span class="mut">${res.hit.length} poin kunci disebut, perlu ${it.need} untuk nilai penuh</span></p>${kwPills(res)}`;
}
function showLx(k) { const it = L.items[k]; $(L.pre + "r" + k).innerHTML = `<div class="expl" style="margin-top:12px"><b>Contoh jawaban:</b> ${esc(it.model)}</div><div style="margin-top:8px">${it.k.map(p => `<span class="pill n">${esc(p.split("|")[0])}</span>`).join("")}</div>`; }
function renderQuiz() {
  const n = L.qs.length;
  if (L.qi >= n) {
    const v = L.ok / n * 100;
    $("modBody").innerHTML = `<div class="card score"><div class="mut">Hasil latihan</div><div class="big">${Math.round(v)}</div><p class="mut">${L.ok} benar dari ${n} soal</p></div>
      <button class="btn" onclick="modTab('quiz')">Ulangi latihan</button><button class="btn sec" onclick="go('learn')">Pilih modul lain</button>`;
    setNav(""); return;
  }
  const it = L.qs[L.qi], done = it.sel !== null;
  $("modBody").innerHTML = `<div class="prog"><i style="width:${(L.qi + 1) / n * 100}%"></i></div><div class="card"><div class="qhead"><span>Latihan <b>${L.qi + 1}</b>/${n}</span><span class="tag">Benar: ${L.ok}</span></div>
    <div class="q">${esc(it.q)}</div>
    ${it.opts.map((o, k) => `<button class="opt ${done ? (k === it.ans ? "right" : k === it.sel ? "wrong" : "") : ""}" ${done ? "disabled" : ""} onclick="pickQuiz(${k})"><span class="l">${LET[k]}</span><span>${esc(o)}</span></button>`).join("")}
    ${done ? `<div class="expl"><b>${it.sel === it.ans ? "Benar." : "Kurang tepat."}</b> Jawaban: ${LET[it.ans]}. ${esc(it.opts[it.ans])}${it.e ? "<br>" + esc(it.e) : ""}</div>` : ""}</div>`;
  setNav(done ? `<button class="btn dark" onclick="L.qi++;renderQuiz();window.scrollTo(0,0)">${L.qi < n - 1 ? "Soal berikutnya" : "Lihat hasil latihan"}</button>` : "");
}
function pickQuiz(k) { const it = L.qs[L.qi]; if (it.sel !== null) return; it.sel = k; if (k === it.ans) L.ok++; renderQuiz(); }

if ("speechSynthesis" in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }

renderStatic();
