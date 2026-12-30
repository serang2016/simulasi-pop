// Mengubah bank-soal.js + esai-pop-2023.js menjadi bank.json (bank soal awal aplikasi).
// Pemakaian: node make-bank.js   (dijalankan otomatis oleh build.py bila bank.json belum ada)
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/bank-soal.js', 'utf8') + '\n' + fs.readFileSync(__dirname + '/esai-pop-2023.js', 'utf8');
const out = new Function(src + '; return {MODS, PG, ESAI, WAWANCARA, WAWANCARA_PEMBUKA, WAWANCARA_PENUTUP};')();
let id = 1; const nid = p => p + (id++);
const bank = {
  versi: 1,
  config: { PG_PER_MODUL: 5, PG_MENIT: 60, ES_JUMLAH: 5, ES_MENIT: 30, ES_POP2023: 2, IV_TENGAH: 3, BOBOT: { pg: 0.5, es: 0.3, iv: 0.2 }, LULUS: 70, PENYELENGGARA: "Sistem Simulasi Ujian POP" },
  mods: out.MODS.map(m => ({ name: m.name, short: m.short })),
  pg: out.PG.flatMap((rows, m) => rows.map(r => ({ id: nid('pg'), m, q: r[0], a: r[1], w: [r[2], r[3], r[4]], e: r[5] || '' }))),
  esai: out.ESAI.flatMap((arr, m) => arr.map(e => ({ id: nid('es'), m, q: e.q, model: e.model, need: e.need, k: e.k, src: e.src || '' }))),
  iv: [{ ...out.WAWANCARA_PEMBUKA, role: 'pembuka' }, ...out.WAWANCARA.map(e => ({ ...e, role: '' })), { ...out.WAWANCARA_PENUTUP, role: 'penutup' }]
        .map(e => ({ id: nid('iv'), m: e.m, q: e.q, model: e.model, need: e.need, k: e.k, role: e.role }))
};
fs.writeFileSync(__dirname + '/bank.json', JSON.stringify(bank, null, 1));
console.log('bank.json:', bank.pg.length, 'PG,', bank.esai.length, 'esai,', bank.iv.length, 'wawancara');
