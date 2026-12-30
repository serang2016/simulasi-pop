/* ===================== PANEL ADMIN BANK SOAL =====================
   Admin dapat menambah, mengubah, dan menghapus soal PG/esai/wawancara serta mengatur ujian.
   Perubahan berlaku langsung di aplikasi yang sedang dibuka, dan disimpan permanen dengan
   mengunduh file aplikasi baru (tombol "Unduh aplikasi terbaru"). */
TITLES.admin = "Admin bank soal"; TITLES.admform = "Admin bank soal";
BACK.admin = "home"; BACK.admform = "admin";
const ADM = { ok: false, tab: "pg", m: "all", q: "", changes: 0 };
const hashPin = p => { let h = 5381; for (const c of String(p)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return "h" + h.toString(36); };
if (!CFG.PIN_HASH) CFG.PIN_HASH = hashPin("1234");
window.addEventListener("beforeunload", e => { if (ADM.changes > 0) { e.preventDefault(); e.returnValue = ""; } });

function openAdmin() {
  if (ADM.ok) { go("admin"); return admRender(); }
  $("modalBox").innerHTML = `<h3>Masuk admin</h3><p class="mut">Masukkan PIN admin. PIN bawaan: 1234 (segera ganti di menu Simpan & atur).</p>
    <input class="t" id="pinIn" type="password" inputmode="numeric" autocomplete="off" placeholder="PIN">
    <div class="mut" id="pinErr" style="color:var(--red);display:none;margin-top:6px">PIN salah. Coba lagi.</div>
    <div class="row"><button class="btn sec" id="mNo">Batal</button><button class="btn dark" id="mYes">Masuk</button></div>`;
  $("modal").classList.add("on"); setTimeout(() => $("pinIn").focus(), 50);
  const tryPin = () => { if (hashPin($("pinIn").value) === CFG.PIN_HASH) { ADM.ok = true; $("modal").classList.remove("on"); go("admin"); admRender(); } else $("pinErr").style.display = "block"; };
  $("mNo").onclick = () => $("modal").classList.remove("on");
  $("mYes").onclick = tryPin; $("pinIn").onkeydown = e => { if (e.key === "Enter") tryPin(); };
}
document.querySelectorAll("#admTabs button").forEach(b => b.onclick = () => { ADM.tab = b.dataset.t; ADM.q = ""; admRender(); });

function changed(msg) {
  ADM.changes++; rebuildData(); renderStatic();
  if (msg) toast(msg);
}
function toast(msg) {
  let t = $("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); t.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#22333b;color:#fff;padding:10px 16px;border-radius:6px;z-index:60;font-size:14px;max-width:90%;text-align:center"; document.body.appendChild(t); }
  t.textContent = msg; t.style.display = "block"; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = "none", 2600);
}
function admBanner() {
  const b = $("admBanner");
  if (!ADM.changes) { b.style.display = "none"; return; }
  b.style.display = "block";
  b.innerHTML = `<b>${ADM.changes} perubahan belum disimpan ke file.</b><p class="mut" style="margin:4px 0 0">Perubahan sudah berlaku di layar ini, tetapi akan hilang bila halaman ditutup. Unduh aplikasi terbaru lalu bagikan file itu ke peserta.</p><button class="btn" onclick="downloadApp()">Unduh aplikasi terbaru</button>`;
}
const KIND = { pg: { arr: () => BANK.pg, nama: "soal pilihan ganda" }, esai: { arr: () => BANK.esai, nama: "soal esai" }, iv: { arr: () => BANK.iv, nama: "pertanyaan wawancara" } };
const modOpts = (sel, withAll, counts) => (withAll ? `<option value="all">Semua modul${counts ? ` (${counts.all})` : ""}</option>` : "") + MODS.map((m, i) => `<option value="${i}" ${String(sel) === String(i) ? "selected" : ""}>${i + 1}. ${esc(m.short)}${counts ? ` (${counts[i]})` : ""}</option>`).join("");

function admRender() {
  document.querySelectorAll("#admTabs button").forEach(b => b.classList.toggle("on", b.dataset.t === ADM.tab));
  admBanner(); setNav("");
  if (ADM.tab === "set") return admSettings();
  const kind = KIND[ADM.tab], all = kind.arr();
  const counts = { all: all.length }; MODS.forEach((_, i) => counts[i] = all.filter(x => x.m === i).length);
  const qn = norm(ADM.q).trim();
  const list = all.filter(x => (ADM.m === "all" || x.m === +ADM.m) && (!qn || norm(x.q + " " + (x.a || "")).includes(qn)));
  let warn = "";
  if (ADM.tab === "pg") { const low = MODS.map((m, i) => counts[i] < CFG.PG_PER_MODUL ? `${i + 1}. ${m.short} (${counts[i]})` : "").filter(Boolean); if (low.length) warn = `<div class="warnbox">Modul berikut punya kurang dari ${CFG.PG_PER_MODUL} soal PG, sehingga ujian mengambil lebih sedikit soal: ${esc(low.join(", "))}.</div>`; }
  if (ADM.tab === "iv" && (!WAWANCARA_PEMBUKA || !WAWANCARA_PENUTUP)) warn = `<div class="warnbox">Belum ada pertanyaan ${!WAWANCARA_PEMBUKA ? "pembuka" : "penutup"}. Wawancara tetap berjalan tanpa pertanyaan itu.</div>`;
  if (ADM.tab === "esai" && ESAI_2023.length < CFG.ES_POP2023) warn = `<div class="warnbox">Soal berlabel POP 2023 hanya ${ESAI_2023.length}, kurang dari pengaturan ${CFG.ES_POP2023} per ujian.</div>`;
  $("admBody").innerHTML = `<button class="btn" onclick="admEdit('${ADM.tab}', null)">Tambah ${kind.nama}</button>
    <div class="filters" style="margin-top:12px"><select id="admMod" aria-label="Filter modul">${modOpts(ADM.m, true, counts)}</select><input id="admQ" type="search" placeholder="Cari kata dalam soal" value="${esc(ADM.q)}"></div>
    ${warn}<p class="mut" style="margin:10px 2px 6px">${list.length} ${kind.nama} ditampilkan</p>
    <div class="admlist">${list.map((x, k) => `<div class="admrow"><div class="t">${esc(x.q.length > 150 ? x.q.slice(0, 150) + "…" : x.q)}<small>${x.m + 1}. ${esc(MODS[x.m] ? MODS[x.m].short : "?")}${x.src ? " · Soal " + esc(x.src) : ""}${x.role ? " · Pertanyaan " + x.role : ""}${ADM.tab === "pg" ? " · Jawaban: " + esc(x.a) : ""}</small></div>
      <div class="act"><button class="mini" onclick="admEdit('${ADM.tab}','${x.id}')">Ubah</button><button class="mini del" onclick="admDel('${ADM.tab}','${x.id}')">Hapus</button></div></div>`).join("") || `<p class="mut" style="padding:14px">Tidak ada soal yang cocok. Ubah filter atau tambah soal baru.</p>`}</div>`;
  $("admMod").onchange = e => { ADM.m = e.target.value; admRender(); };
  $("admQ").oninput = e => { ADM.q = e.target.value; clearTimeout(ADM._t); ADM._t = setTimeout(() => { admRender(); const i = $("admQ"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 350); };
}
function admDel(kind, id) {
  const arr = KIND[kind].arr(), i = arr.findIndex(x => x.id === id); if (i < 0) return;
  confirmBox("Hapus soal ini?", esc(arr[i].q.slice(0, 200)), "Hapus", () => { arr.splice(i, 1); changed("Soal dihapus."); admRender(); });
}
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const kwToText = k => (k || []).map(p => { const a = p.split("|"); return a[0] + (a.length > 1 ? ": " + a.slice(1).join(", ") : ""); }).join("\n");
const textToKw = t => t.split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf(":"); if (i < 0) return l.replace(/\|/g, " "); const label = l.slice(0, i).trim().replace(/\|/g, " "), alts = l.slice(i + 1).split(/[,;]/).map(x => x.trim().replace(/\|/g, " ")).filter(Boolean); return [label, ...(alts.length ? alts : [label])].join("|"); });
const STOPW = new Set("yang dan di dari ke dengan untuk adalah dalam pada atau ini itu sebagai berikut kecuali disebut termasuk oleh jika bila apa sebutkan jelaskan serta saudara anda tersebut harus akan dapat".split(" "));
const wset = t => new Set(norm(t).trim().split(" ").filter(x => x.length > 2 && !STOPW.has(x)));
const jac = (a, b) => { let i = 0; a.forEach(x => b.has(x) && i++); return a.size + b.size - i ? i / (a.size + b.size - i) : 0; };
function similarTo(kind, text, selfId) {
  const w = wset(text); let best = null, bs = 0;
  KIND[kind].arr().forEach(x => { if (x.id === selfId) return; const s = jac(w, wset(x.q + " " + (x.a || ""))); if (s > bs) { bs = s; best = x; } });
  return bs >= 0.6 ? { item: best, s: bs } : null;
}

function admEdit(kind, id) {
  const arr = KIND[kind].arr(), it = id ? arr.find(x => x.id === id) : null;
  const m = it ? it.m : (ADM.m === "all" ? 0 : +ADM.m);
  let f = `<div class="card"><h3>${it ? "Ubah" : "Tambah"} ${KIND[kind].nama}</h3>
    <label class="f" for="fM">Modul</label><select class="t" id="fM">${modOpts(m)}</select>
    <label class="f" for="fQ">Pertanyaan</label><textarea class="t" id="fQ" style="min-height:100px">${esc(it ? it.q : "")}</textarea>`;
  if (kind === "pg") {
    f += `<label class="f" for="fA">Jawaban benar</label><input class="t" id="fA" value="${esc(it ? it.a : "")}">
      <label class="f" for="fW0">Pilihan salah 1</label><input class="t" id="fW0" value="${esc(it ? it.w[0] : "")}">
      <label class="f" for="fW1">Pilihan salah 2</label><input class="t" id="fW1" value="${esc(it ? it.w[1] : "")}">
      <label class="f" for="fW2">Pilihan salah 3</label><input class="t" id="fW2" value="${esc(it ? it.w[2] : "")}">
      <label class="f" for="fE">Pembahasan <span class="mut">(opsional, tampil setelah menjawab)</span></label><textarea class="t" id="fE" style="min-height:80px">${esc(it ? it.e : "")}</textarea>
      <p class="mut" style="font-size:13px">Urutan pilihan diacak otomatis saat ujian. Hindari pilihan seperti "semua benar" atau "a dan b benar".</p>`;
  } else {
    f += `<label class="f" for="fModel">Contoh jawaban</label><textarea class="t" id="fModel" style="min-height:120px">${esc(it ? it.model : "")}</textarea>
      <label class="f" for="fK">Poin kunci penilaian <span class="mut">(satu poin per baris)</span></label>
      <textarea class="t" id="fK" style="min-height:140px" placeholder="Contoh:&#10;Eliminasi: eliminasi, menghilangkan&#10;Substitusi: substitusi, mengganti&#10;APD: apd, alat pelindung diri">${esc(it ? kwToText(it.k) : "")}</textarea>
      <p class="mut" style="font-size:13px;margin:4px 0 0">Tulis nama poin, titik dua, lalu kata kunci yang dianggap benar dipisah koma. Poin terpenuhi bila salah satu kata kuncinya ada di jawaban peserta.</p>
      <label class="f" for="fNeed">Jumlah poin untuk nilai 100</label><input class="t" id="fNeed" type="number" min="1" value="${it ? it.need : 3}">`;
    if (kind === "esai") f += `<label class="f" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="fSrc" ${it && it.src ? "checked" : ""} style="width:22px;height:22px"> Tandai sebagai soal ujian POP 2023</label>`;
    if (kind === "iv") f += `<label class="f" for="fRole">Jenis pertanyaan</label><select class="t" id="fRole"><option value="">Pertanyaan biasa (diacak)</option><option value="pembuka" ${it && it.role === "pembuka" ? "selected" : ""}>Pembuka (selalu pertama)</option><option value="penutup" ${it && it.role === "penutup" ? "selected" : ""}>Penutup (selalu terakhir)</option></select>`;
    f += `<details style="margin-top:14px"><summary class="mut" style="cursor:pointer">Uji penilaian dengan contoh jawaban peserta</summary><textarea class="t" id="fTry" style="min-height:90px;margin-top:8px" placeholder="Tulis jawaban percobaan"></textarea><button class="btn sec" onclick="admTry()">Hitung nilai</button><div id="fTryRes"></div></details>`;
  }
  f += `<div id="fErr"></div><div class="row"><button class="btn sec" onclick="go('admin');admRender()">Batal</button><button class="btn dark" onclick="admSave('${kind}', ${it ? `'${it.id}'` : "null"})">Simpan</button></div></div>`;
  go("admform", it ? "Ubah soal" : "Tambah soal");
  $("admForm").innerHTML = f;
}
function admTry() {
  const item = { k: textToKw($("fK").value), need: Math.max(1, +$("fNeed").value || 1) };
  if (!item.k.length) { $("fTryRes").innerHTML = `<p class="mut">Isi poin kunci dulu.</p>`; return; }
  const r = scoreKW($("fTry").value, item);
  $("fTryRes").innerHTML = `<p style="margin:10px 0 4px"><b>Nilai ${Math.round(r.score)}</b></p>${kwPills(r)}`;
}
function admSave(kind, id, force) {
  const err = msg => { $("fErr").innerHTML = `<div class="warnbox">${msg}</div>`; $("fErr").scrollIntoView({ block: "center" }); };
  const arr = KIND[kind].arr(), old = id ? arr.find(x => x.id === id) : null;
  const m = +$("fM").value, q = $("fQ").value.trim();
  if (q.length < 10) return err("Pertanyaan terlalu pendek (minimal 10 huruf).");
  let rec;
  if (kind === "pg") {
    const a = $("fA").value.trim(), w = [0, 1, 2].map(i => $("fW" + i).value.trim()), e = $("fE").value.trim();
    if (!a || w.some(x => !x)) return err("Isi jawaban benar dan ketiga pilihan salah.");
    if (new Set([a, ...w].map(x => norm(x))).size < 4) return err("Keempat pilihan jawaban harus berbeda satu sama lain.");
    rec = { m, q, a, w, e };
  } else {
    const model = $("fModel").value.trim(), k = textToKw($("fK").value), need = Math.round(+$("fNeed").value);
    if (model.length < 10) return err("Isi contoh jawaban.");
    if (!k.length) return err("Isi minimal satu poin kunci penilaian.");
    if (!(need >= 1) || need > k.length) return err(`Jumlah poin untuk nilai 100 harus antara 1 dan ${k.length} (jumlah poin kunci).`);
    rec = { m, q, model, k, need };
    if (kind === "esai") rec.src = $("fSrc").checked ? "POP 2023" : "";
    if (kind === "iv") rec.role = $("fRole").value;
  }
  if (!force) {
    const sim = similarTo(kind, q + " " + (rec.a || ""), id);
    if (sim) {
      $("fErr").innerHTML = `<div class="warnbox"><b>Mirip dengan soal yang sudah ada (${Math.round(sim.s * 100)}%):</b><br>${esc(sim.item.q)}<div class="row" style="margin-top:6px"><button class="btn sec" onclick="admEdit('${kind}','${sim.item.id}')">Buka soal itu</button><button class="btn dark" onclick="admSave('${kind}', ${id ? `'${id}'` : "null"}, true)">Tetap simpan</button></div></div>`;
      $("fErr").scrollIntoView({ block: "center" }); return;
    }
  }
  if (kind === "iv" && rec.role) BANK.iv.forEach(x => { if (x.role === rec.role && x.id !== id) x.role = ""; });
  if (old) Object.assign(old, rec); else arr.push({ id: newId(kind), ...rec });
  changed(old ? "Soal diperbarui." : "Soal ditambahkan.");
  ADM.m = String(m); go("admin"); admRender();
}

/* ---------- Pengaturan, simpan, ekspor/impor ---------- */
function admSettings() {
  const c = CFG, num = (id, v, min, max, step) => `<input id="${id}" type="number" min="${min}" max="${max}" step="${step || 1}" value="${v}">`;
  $("admBody").innerHTML = `
  <div class="card"><h3>Simpan perubahan</h3><p class="mut" style="margin-top:0">Unduh file aplikasi berisi bank soal dan pengaturan terbaru. File inilah yang dibagikan ke peserta. Simpan juga salinannya sebagai cadangan.</p>
    <button class="btn" onclick="downloadApp()">Unduh aplikasi terbaru (HTML)</button>
    <div class="row"><button class="btn sec" onclick="exportJSON()">Cadangkan bank soal (JSON)</button><button class="btn sec" onclick="$('impJ').click()">Pulihkan dari JSON</button></div>
    <input type="file" id="impJ" accept=".json,application/json" style="display:none"></div>
  <div class="card"><h3>Lewat Excel</h3><p class="mut" style="margin-top:0">Untuk menambah banyak soal pilihan ganda sekaligus. Unduh daftar soal (bisa dibuka di Excel), tambahkan baris baru dengan kolom yang sama, simpan sebagai CSV, lalu impor. Kolom modul diisi nomor 1–${MODS.length}.</p>
    <div class="row"><button class="btn sec" onclick="exportCSV()">Unduh soal PG (CSV)</button><button class="btn sec" onclick="$('impC').click()">Impor soal PG (CSV)</button></div>
    <input type="file" id="impC" accept=".csv,text/csv" style="display:none"><div id="csvRes"></div></div>
  <div class="card"><h3>Pengaturan ujian</h3>
    <div class="cfg">
      <label for="cPG">Soal PG per modul</label>${num("cPG", c.PG_PER_MODUL, 1, 50)}
      <label for="cPGm">Waktu PG (menit)</label>${num("cPGm", c.PG_MENIT, 5, 300)}
      <label for="cES">Jumlah soal esai</label>${num("cES", c.ES_JUMLAH, 1, 20)}
      <label for="cES23">…dari soal POP 2023</label>${num("cES23", c.ES_POP2023, 0, 20)}
      <label for="cESm">Waktu esai (menit)</label>${num("cESm", c.ES_MENIT, 5, 300)}
      <label for="cIV">Pertanyaan wawancara acak</label>${num("cIV", c.IV_TENGAH, 0, 20)}
      <label for="cBpg">Bobot PG (%)</label>${num("cBpg", Math.round(c.BOBOT.pg * 100), 0, 100)}
      <label for="cBes">Bobot esai (%)</label>${num("cBes", Math.round(c.BOBOT.es * 100), 0, 100)}
      <label for="cBiv">Bobot wawancara (%)</label>${num("cBiv", Math.round(c.BOBOT.iv * 100), 0, 100)}
      <label for="cLulus">Nilai minimal lulus</label>${num("cLulus", c.LULUS, 1, 100)}
    </div>
    <label class="f" for="cOrg">Nama penyelenggara di sertifikat</label><input class="t" id="cOrg" maxlength="60" value="${esc(c.PENYELENGGARA || "")}">
    <div id="cfgErr"></div><button class="btn dark" onclick="saveCfg()">Simpan pengaturan</button></div>
  <div class="card"><h3>Ganti PIN admin</h3><p class="mut" style="margin-top:0">PIN mencegah peserta membuka menu admin tanpa sengaja. PIN tidak mengunci isi file, jadi simpan file induk di tempat yang aman.</p>
    <input class="t" id="pin1" type="password" inputmode="numeric" placeholder="PIN baru (minimal 4 angka/huruf)" autocomplete="new-password">
    <input class="t" id="pin2" type="password" inputmode="numeric" placeholder="Ulangi PIN baru" style="margin-top:8px" autocomplete="new-password">
    <div id="pinRes"></div><button class="btn dark" onclick="savePin()">Simpan PIN</button></div>
  <button class="btn sec" onclick="ADM.ok=false;go('home')">Keluar dari admin</button>`;
  $("impJ").onchange = e => readFile(e, importJSON);
  $("impC").onchange = e => readFile(e, importCSV);
}
function saveCfg() {
  const g = id => +$(id).value, bp = g("cBpg"), be = g("cBes"), bi = g("cBiv");
  if (bp + be + bi !== 100) { $("cfgErr").innerHTML = `<div class="warnbox">Jumlah bobot harus 100%. Saat ini ${bp + be + bi}%.</div>`; return; }
  if (g("cES23") > g("cES")) { $("cfgErr").innerHTML = `<div class="warnbox">Soal POP 2023 tidak boleh lebih banyak dari jumlah soal esai.</div>`; return; }
  Object.assign(CFG, { PG_PER_MODUL: g("cPG"), PG_MENIT: g("cPGm"), ES_JUMLAH: g("cES"), ES_POP2023: g("cES23"), ES_MENIT: g("cESm"), IV_TENGAH: g("cIV"), LULUS: g("cLulus"), BOBOT: { pg: bp / 100, es: be / 100, iv: bi / 100 }, PENYELENGGARA: $("cOrg").value.trim() || "Sistem Simulasi Ujian POP" });
  changed("Pengaturan disimpan."); admRender();
}
function savePin() {
  const a = $("pin1").value, b = $("pin2").value;
  if (a.length < 4) { $("pinRes").innerHTML = `<div class="warnbox">PIN minimal 4 karakter.</div>`; return; }
  if (a !== b) { $("pinRes").innerHTML = `<div class="warnbox">Kedua PIN tidak sama.</div>`; return; }
  CFG.PIN_HASH = hashPin(a); changed("PIN diganti. Unduh aplikasi terbaru agar PIN baru tersimpan."); admRender();
}
function saveFile(name, content, type) {
  const blob = new Blob([content], { type }), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
}
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
function downloadApp() {
  const KEY = "window.BANK" + "=", END = "/*END" + "_BANK*/";
  const s = APP_SRC.indexOf(KEY), e = APP_SRC.indexOf(END, s);
  if (s < 0 || e < 0) { alert("Struktur file tidak dikenali, tidak dapat membuat file baru. Gunakan Cadangkan bank soal (JSON)."); return; }
  BANK.versi = (BANK.versi || 1) + 1; BANK.diubah = new Date().toISOString();
  const out = APP_SRC.slice(0, s) + KEY + JSON.stringify(BANK).replace(/</g, "\\u003c") + ";" + APP_SRC.slice(e);
  saveFile(`SIMULASI_UJIAN_POP_${stamp()}.html`, out, "text/html");
  ADM.changes = 0; admBanner(); toast("File aplikasi terbaru diunduh. Bagikan file ini ke peserta.");
}
function exportJSON() { saveFile(`bank-soal-pop_${stamp()}.json`, JSON.stringify(BANK, null, 1), "application/json"); }
function readFile(ev, fn) { const f = ev.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => fn(String(r.result)); r.readAsText(f, "utf-8"); ev.target.value = ""; }
function importJSON(txt) {
  let b; try { b = JSON.parse(txt); } catch (e) { return alert("File bukan JSON yang valid."); }
  if (!b || !Array.isArray(b.pg) || !Array.isArray(b.esai) || !Array.isArray(b.iv) || !Array.isArray(b.mods)) return alert("File JSON tidak berisi bank soal yang dikenali.");
  confirmBox("Ganti seluruh bank soal?", `File berisi ${b.pg.length} soal PG, ${b.esai.length} esai, dan ${b.iv.length} pertanyaan wawancara. Bank soal yang sekarang akan diganti.`, "Ganti", () => {
    ["pg", "esai", "iv"].forEach(k => b[k].forEach(x => { if (!x.id) x.id = newId(k); }));
    BANK.mods = b.mods; BANK.pg = b.pg; BANK.esai = b.esai; BANK.iv = b.iv;
    if (b.config) { const pin = CFG.PIN_HASH; Object.assign(CFG, b.config); CFG.PIN_HASH = b.config.PIN_HASH || pin; }
    changed("Bank soal dipulihkan dari JSON."); admRender();
  });
}
const csvCell = v => { v = String(v == null ? "" : v); return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
function exportCSV() {
  const rows = [["modul", "pertanyaan", "jawaban_benar", "salah_1", "salah_2", "salah_3", "pembahasan"], ...BANK.pg.map(x => [x.m + 1, x.q, x.a, x.w[0], x.w[1], x.w[2], x.e || ""])];
  saveFile(`soal-pg-pop_${stamp()}.csv`, "\ufeff" + rows.map(r => r.map(csvCell).join(";")).join("\r\n"), "text/csv");
}
function parseCSV(txt) {
  txt = txt.replace(/^\ufeff/, "");
  const first = txt.split(/\r?\n/)[0], d = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === d) { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && txt[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
function importCSV(txt) {
  const rows = parseCSV(txt); if (!rows.length) return;
  if (/modul/i.test(rows[0][0])) rows.shift();
  const exist = new Set(BANK.pg.map(x => norm(x.q))); let add = 0; const bad = [], dup = [];
  rows.forEach((r, i) => {
    const [m, q, a, w1, w2, w3, e] = r.map(x => (x || "").trim()), mi = parseInt(m, 10) - 1;
    if (!(mi >= 0 && mi < MODS.length) || !q || !a || !w1 || !w2 || !w3 || new Set([a, w1, w2, w3].map(norm)).size < 4) { bad.push(i + 2); return; }
    if (exist.has(norm(q))) { dup.push(i + 2); return; }
    BANK.pg.push({ id: newId("pg"), m: mi, q, a, w: [w1, w2, w3], e: e || "" }); exist.add(norm(q)); add++;
  });
  if (add) changed(`${add} soal PG ditambahkan dari CSV.`);
  admRender();
  setTimeout(() => { const el = $("csvRes"); if (el) el.innerHTML = `<p style="margin:10px 0 0"><b>${add} soal ditambahkan.</b>${dup.length ? ` ${dup.length} dilewati karena sudah ada (baris ${dup.slice(0, 15).join(", ")}${dup.length > 15 ? "…" : ""}).` : ""}${bad.length ? ` ${bad.length} baris tidak lengkap atau nomor modul salah (baris ${bad.slice(0, 15).join(", ")}${bad.length > 15 ? "…" : ""}).` : ""}</p>`; }, 30);
}
