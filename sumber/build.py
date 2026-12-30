# Menggabungkan sumber menjadi satu file ../SIMULASI_UJIAN_POP.html
# Bank soal diambil dari bank.json (dibuat dari bank-soal.js lewat: node make-bank.js)
import sys, os, json, subprocess
d = os.path.dirname(os.path.abspath(__file__))
if not os.path.exists(os.path.join(d, 'bank.json')):
    subprocess.run(['node', os.path.join(d, 'make-bank.js')], check=True)
rd = lambda f: open(os.path.join(d, f), encoding='utf-8').read()
bank = json.loads(rd('bank.json'))
data = 'window.BANK=' + json.dumps(bank, ensure_ascii=False).replace('<', '\\u003c') + ';/*END_BANK*/\n' + rd('ringkasan.js')
app = rd('app.js') + '\n' + rd('admin.js')
t = rd('template.html').replace('/*DATA*/', data).replace('/*APP*/', app)
open(os.path.join(d, '..', 'SIMULASI_UJIAN_POP.html'), 'w', encoding='utf-8').write(t)
print('OK', len(bank['pg']), 'PG', len(bank['esai']), 'esai', len(bank['iv']), 'wawancara')
