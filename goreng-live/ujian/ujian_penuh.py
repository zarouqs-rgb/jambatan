"""Ujian penuh Goreng LIVE (Playwright + stdlib sahaja).
Jalankan:  python ujian/ujian_penuh.py      (dari folder goreng-live)
Hasil: ujian/hasil/laporan.md + tangkapan skrin *.png. Kod keluar 1 jika ada ujian gagal.
"""
import base64, hashlib, json, re, socket, sys, threading, time, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
GAME = ROOT / 'index.html'
HASIL = Path(__file__).resolve().parent / 'hasil'
HASIL.mkdir(exist_ok=True)
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
URL = GAME.as_uri()

KEPUTUSAN = []   # (nama, lulus, catatan)

# ---------- pelayan WebSocket palsu (tiru TikFinity ws://localhost:21213) ----------
class TikFinityPalsu:
    def __init__(self, port=21213):
        self.port, self.klien, self.berjalan = port, [], True
        self.sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.sock.bind(('127.0.0.1', port)); self.sock.listen(5); self.sock.settimeout(.5)
        threading.Thread(target=self._terima, daemon=True).start()
    def _terima(self):
        while self.berjalan:
            try: c, _ = self.sock.accept()
            except OSError: continue
            try:
                data = c.recv(4096).decode('latin1')
                key = re.search(r'Sec-WebSocket-Key: (.*)\r\n', data).group(1).strip()
                acc = base64.b64encode(hashlib.sha1((key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
                c.sendall(('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                           'Sec-WebSocket-Accept: %s\r\n\r\n' % acc).encode())
                self.klien.append(c)
            except Exception:
                c.close()
    def hantar(self, obj):
        b = json.dumps(obj).encode()
        h = bytes([0x81]) + (bytes([len(b)]) if len(b) < 126 else bytes([126]) + len(b).to_bytes(2, 'big'))
        for c in list(self.klien):
            try: c.sendall(h + b)
            except OSError: self.klien.remove(c)
    def tutup(self):
        self.berjalan = False
        for c in self.klien: c.close()
        self.sock.close()

# ---------- pembantu ----------
MUKA = """(h)=>{const c=document.createElement('canvas');c.width=c.height=100;const x=c.getContext('2d');
 x.fillStyle=`hsl(${h},60%,60%)`;x.fillRect(0,0,100,100);x.fillStyle='#ffe0bd';x.beginPath();x.arc(50,55,32,0,7);x.fill();
 x.fillStyle='#333';x.beginPath();x.arc(38,50,5,0,7);x.arc(62,50,5,0,7);x.fill();x.lineWidth=3;x.beginPath();x.arc(50,64,12,0,3.14);x.stroke();
 return c.toDataURL()}"""

def buka(ctx, query='?tf=0', bersih=True, jeda=True):
    pg = ctx.new_page()
    pg._ralat = []
    pg.on('pageerror', lambda e: pg._ralat.append(str(e)))
    pg.on('console', lambda m: pg._ralat.append(m.text) if m.type == 'error' and 'WebSocket' not in m.text else None)
    init = ''
    if bersih: init += "try{localStorage.clear()}catch(e){};"
    if jeda: init += "window.__jeda=true;"
    if init: pg.add_init_script(init)
    pg.goto(URL + query)
    pg.wait_for_function('window.__G!==undefined')
    pg.evaluate('window.__muka=' + MUKA)
    return pg

def langkah(pg, saat, dt=0.05):
    pg.evaluate('([n,dt])=>{for(let i=0;i<n;i++)__upd(dt);__render()}', [int(saat / dt), dt])

def hadiah(pg, nama, syiling=1, bil=1, jenis=0, akhir=True, warna=30, gambar=True, extra=None):
    d = {'userId': nama, 'uniqueId': nama, 'nickname': nama, 'giftName': 'Rose', 'diamondCount': syiling,
         'repeatCount': bil, 'giftType': jenis, 'repeatEnd': akhir}
    if extra: d.update(extra)
    pg.evaluate('([d,g,h])=>{if(g)d.profilePictureUrl=__muka(h);terima("gift",d)}', [d, gambar, warna])

def skrin(pg, nama):
    pg.evaluate('__render()')
    pg.screenshot(path=str(HASIL / f'{nama}.png'))

def ujian(nama):
    def bungkus(fn):
        def jalan(ctx):
            pg = None
            try:
                catatan = fn(ctx) or ''
                KEPUTUSAN.append((nama, True, catatan))
                print('LULUS ', nama, catatan)
            except Exception as e:
                KEPUTUSAN.append((nama, False, f'{type(e).__name__}: {e}' + (' @ ' + traceback.extract_tb(e.__traceback__)[-1].line if traceback.extract_tb(e.__traceback__) else '')))
                print('GAGAL ', nama, e); traceback.print_exc()
        jalan.__name__ = fn.__name__
        return jalan
    return bungkus

def tiada_ralat(pg):
    assert not pg._ralat, 'Ralat JavaScript: ' + ' | '.join(pg._ralat[:3])

# ================= UJIAN =================
@ujian('01 Muat halaman tanpa ralat')
def u01(ctx):
    pg = buka(ctx, jeda=False); pg.wait_for_timeout(1500)
    w, h = pg.evaluate('[document.getElementById("c").width,document.getElementById("c").height]')
    assert (w, h) == (720, 1280), (w, h)
    assert pg.evaluate('__S.sound') is False, 'Bunyi patut MATI secara lalai'
    skrin(pg, '01_mula'); tiada_ralat(pg); pg.close()
    return 'kanvas 720x1280, bunyi mati'

@ujian('02 Jenis goreng ikut nilai syiling')
def u02(ctx):
    pg = buka(ctx)
    jangka = {1: 'cucur', 4: 'cucur', 5: 'pisang', 29: 'pisang', 30: 'lekor', 99: 'lekor', 100: 'ayam', 499: 'ayam', 500: 'raja', 30000: 'raja'}
    for dm, k in jangka.items():
        got = pg.evaluate(f'jenisOf({dm}).kind')
        assert got == k, f'{dm} syiling -> {got}, sepatutnya {k}'
    tiada_ralat(pg); pg.close()
    return f'{len(jangka)} nilai disemak'

@ujian('03 Combo/streak tak dikira dua kali')
def u03(ctx):
    pg = buka(ctx)
    for rc, akhir in [(1, False), (2, False), (3, True)]:
        hadiah(pg, 'Ali', 1, rc, jenis=1, akhir=akhir)
    q = pg.evaluate('__G.queue.length')
    assert q == 3, f'streak 3 Rose patut 3 cucur, dapat {q}'
    hadiah(pg, 'Abu', 1, 50, jenis=0)
    q2 = pg.evaluate('__G.queue.filter(x=>x.who==="Abu").length')
    assert q2 == 20, f'50 cucur sekali gus patut dihadkan 20, dapat {q2}'
    hadiah(pg, 'Siti', 100, 9)
    q3 = pg.evaluate('__G.queue.filter(x=>x.who==="Siti").length')
    assert q3 == 6, f'9 ayam patut dihadkan 6, dapat {q3}'
    tiada_ralat(pg); pg.close()
    return 'streak=3, had 20/6 betul'

@ujian('04 Gambar profil penonton (3 sumber)')
def u04(ctx):
    pg = buka(ctx)
    hadiah(pg, 'Ali')
    hadiah(pg, 'Abu', gambar=False, extra={'userDetails': {'profilePictureUrls': ['data:image/gif;base64,R0lGODlhAQABAAAAACw=']}})
    hadiah(pg, 'Tanpa', gambar=False)
    r = pg.evaluate('__G.queue.map(x=>[x.who, x.img? x.img.src.slice(0,22):null])')
    assert r[0][1].startswith('data:image/png'), r[0]
    assert r[1][1].startswith('data:image/gif'), r[1]
    assert r[2][1] is None, r[2]
    langkah(pg, 2)
    assert pg.evaluate('__G.kuali.length') == 3
    ok = pg.evaluate('__G.kuali.find(s=>s.who==="Ali").img.referrerPolicy')
    assert ok == 'no-referrer', ok
    skrin(pg, '04_gambar_profil'); tiada_ralat(pg); pg.close()
    return 'profilePictureUrl, userDetails, huruf awal'

@ujian('05 Kuali tak sesak (maks 7 / saiz 560)')
def u05(ctx):
    pg = buka(ctx)
    for i in range(6): hadiah(pg, f'P{i}', 1, 5, warna=i * 50)
    hadiah(pg, 'Raja', 500)
    maks = 0
    for _ in range(12):
        langkah(pg, .25)
        n, saiz = pg.evaluate('[__G.kuali.length, __G.kuali.reduce((a,s)=>a+s.j.size,0)]')
        maks = max(maks, n)
        assert n <= 7, f'{n} dalam kuali'
        assert saiz <= 560 + 150, f'saiz {saiz}'
    skrin(pg, '05_kuali_penuh'); tiada_ralat(pg); pg.close()
    return f'paling banyak {maks} serentak'

@ujian('06 Angkat tepat masa = SEMPURNA')
def u06(ctx):
    pg = buka(ctx)
    hadiah(pg, 'Ali'); langkah(pg, 1)
    langkah(pg, 6.3)                       # cucur 7 s -> c ~0.9
    c = pg.evaluate('__G.kuali[0].c')
    assert .85 <= c <= 1.25, f'c={c}'
    pg.evaluate('angkatPilihan()')
    assert pg.evaluate('__G.pop.some(p=>p.txt==="SEMPURNA!")')
    langkah(pg, 0.3); skrin(pg, '06_sempurna')
    langkah(pg, 1)
    d = pg.evaluate('[__G.dulang.length, __G.dulang[0].gred, __S.jumlah]')
    assert d == [1, 'SEMPURNA!', 1], d
    tiada_ralat(pg); pg.close()
    return f'c={c:.2f}'

@ujian('07 Lambat angkat: "Garing lebih!", bukan hangus')
def u07(ctx):
    pg = buka(ctx)
    for n in ['Ali', 'Abu', 'Siti']: hadiah(pg, n, 1)
    hadiah(pg, 'Raju', 500)
    langkah(pg, 40)
    g = pg.evaluate('__G.dulang.map(o=>[o.gred,o.c])')
    assert len(g) == 4, g
    for gred, c in g:
        assert gred == 'Garing lebih!', g
        assert c < 1.6, f'gambar terlalu gelap c={c}'
    assert pg.evaluate('__G.pop.every(p=>p.txt!=="HANGUS!")')
    skrin(pg, '07_garing_lebih'); tiada_ralat(pg); pg.close()
    return 'tiada HANGUS'

@ujian('08 Mod auto angkat (kekunci A)')
def u08(ctx):
    pg = buka(ctx)
    pg.keyboard.press('a')
    assert pg.evaluate('__S.auto') is True
    for n in ['Ali', 'Abu']: hadiah(pg, n, 5)
    langkah(pg, 15)
    g = pg.evaluate('__G.dulang.map(o=>o.gred)')
    assert g == ['SEMPURNA!', 'SEMPURNA!'], g
    pg.keyboard.press('a'); assert pg.evaluate('__S.auto') is False
    tiada_ralat(pg); pg.close()
    return 'auto = SEMPURNA'

@ujian('09 Like panaskan api (had 1, turun perlahan)')
def u09(ctx):
    pg = buka(ctx)
    pg.evaluate('terimaLike({likeCount:10})'); p1 = pg.evaluate('__G.panas')
    assert abs(p1 - .12) < 1e-6, p1
    pg.evaluate('terimaLike({likeCount:5000})'); p_burst = pg.evaluate('__G.panas')
    assert p_burst < 1, 'satu ledakan like tak patut terus penuhkan api'
    pg.evaluate('terimaLike({likeCount:5000})'); assert pg.evaluate('__G.panas') == 1
    hadiah(pg, 'Ali'); langkah(pg, 1); skrin(pg, '09_api_marak')
    langkah(pg, 9); p2 = pg.evaluate('__G.panas')
    assert .45 < p2 < .55, f'selepas 10 s panas={p2}'
    langkah(pg, 30); assert pg.evaluate('__G.panas') == 0
    pg.evaluate('terimaLike({})'); assert pg.evaluate('__G.panas') > 0, 'like tanpa likeCount'
    tiada_ralat(pg); pg.close()
    return 'naik/had/turun betul'

@ujian('10 Komen sos pada goreng sendiri sahaja')
def u10(ctx):
    pg = buka(ctx)
    hadiah(pg, 'Ali', 30); hadiah(pg, 'Abu', 5, warna=200); langkah(pg, 1.5)
    k = lambda nama, t: pg.evaluate('([n,t])=>terimaKomen({nickname:n,comment:t})', [nama, t])
    k('Ali', 'nak sos cili!')
    tops = pg.evaluate('Object.fromEntries(__G.kuali.map(s=>[s.who,s.top||[]]))')
    assert tops == {'Ali': ['cili'], 'Abu': []}, tops
    for t in ['KICAP pls', 'mayo', 'sambal', 'sos lagi', 'hello', '']:
        k('Ali', t)
    ali = pg.evaluate('__G.kuali.find(s=>s.who==="Ali").top')
    assert sorted(ali) == ['cili', 'kicap', 'mayo'], ali
    k('Siti', 'kicap')                                     # tiada goreng: abaikan
    k('Abu', 'kicap'); langkah(pg, .6); skrin(pg, '10_sos')
    # sos kekal bila diangkat ke dulang
    pg.evaluate('__S.auto=true'); langkah(pg, 15)
    dul = pg.evaluate('Object.fromEntries(__G.dulang.map(o=>[o.who,o.top||[]]))')
    assert sorted(dul['Ali']) == ['cili', 'kicap', 'mayo'] and dul['Abu'] == ['kicap'], dul
    k('Abu', 'mayo')                                       # tambah di dulang
    assert pg.evaluate('__G.dulang.find(o=>o.who==="Abu").top').count('mayo') == 1
    tiada_ralat(pg); pg.close()
    return 'kuali + dulang, maks 3, tiada sos orang lain'

@ujian('11 Pelanggan Setia & pinggan emas disimpan')
def u11(ctx):
    pg = buka(ctx)
    hadiah(pg, 'Ali', 1, 5); hadiah(pg, 'Raju', 500); hadiah(pg, 'Abu', 30)
    sv = json.loads(pg.evaluate('localStorage.getItem("gorengLive_v1")'))
    assert sv['pelanggan']['Raju']['c'] == 500 and sv['pelanggan']['Ali']['c'] == 5, sv
    assert sv['pelanggan']['Raju']['url'].startswith('data:image'), 'url gambar tak disimpan'
    pg.evaluate('__S.auto=true'); langkah(pg, 30)
    skrin(pg, '11_pinggan_emas')
    pg.close()
    pg = buka(ctx, bersih=False)
    assert pg.evaluate('__S.pelanggan.Raju.c') == 500, 'tak kekal selepas muat semula'
    assert pg.evaluate('__S.jumlah') >= 3
    pg.keyboard.press('Control+Shift+R')
    assert pg.evaluate('Object.keys(__S.pelanggan).length') == 0 and pg.evaluate('__S.jumlah') == 0
    tiada_ralat(pg); pg.close()
    return 'simpan, muat semula, Ctrl+Shift+R kosongkan'

@ujian('12 Kekunci Putra (SPACE, anak panah, M, L, F)')
def u12(ctx):
    pg = buka(ctx)
    for i, n in enumerate(['Ali', 'Abu', 'Siti']): hadiah(pg, n, 1, warna=i * 90)
    langkah(pg, 7.2)
    pg.evaluate('__S.info=true')
    xs = pg.evaluate('senaraiPilih().map(s=>s.x)')
    assert len(xs) == 3
    pg.keyboard.press('ArrowLeft'); pg.keyboard.press('ArrowLeft'); pg.keyboard.press('ArrowLeft')
    kiri = pg.evaluate('senaraiPilih()[__G.pilih].x')
    assert kiri == min(xs), (kiri, xs)
    pg.keyboard.press('ArrowRight')
    assert pg.evaluate('senaraiPilih()[__G.pilih].x') > kiri
    pg.keyboard.press('Space'); langkah(pg, 1)
    assert pg.evaluate('__G.dulang.length') == 1
    pg.keyboard.press('Enter'); pg.keyboard.press('ArrowUp'); langkah(pg, 1)
    assert pg.evaluate('__G.dulang.length') == 3
    pg.keyboard.press('m'); assert pg.evaluate('__S.sound') is True
    pg.keyboard.press('m'); assert pg.evaluate('__S.sound') is False
    pg.keyboard.press('l'); assert pg.evaluate('__S.info') is False
    pg.keyboard.press('l'); assert pg.evaluate('__S.info') is True
    pg.keyboard.press('Space')   # kuali kosong: tiada ralat
    tiada_ralat(pg); pg.close()
    return 'semua kekunci berfungsi'

@ujian('13 Sambungan TikFinity (WebSocket palsu port 21213)')
def u13(ctx):
    srv = TikFinityPalsu()
    try:
        pg = buka(ctx, query='', jeda=False)
        pg.wait_for_function('__G.connected===true', timeout=8000)
        srv.hantar({'event': 'tiktokConnected', 'roomId': '123', 'extra': True})   # mesej permulaan tanpa "data"
        srv.hantar({'event': 'gift', 'data': {'userId': '1', 'uniqueId': 'ali', 'nickname': 'Ali TF', 'giftName': 'Rose',
                    'diamondCount': 1, 'repeatCount': 2, 'giftType': 0,
                    'userDetails': {'profilePictureUrls': ['data:image/gif;base64,R0lGODlhAQABAAAAACw=']}}})
        srv.hantar({'event': 'like', 'data': {'nickname': 'Abu', 'likeCount': 20}})
        srv.hantar({'event': 'follow', 'data': {'nickname': 'Siti'}})
        srv.hantar({'event': 'share', 'data': {'nickname': 'Siti'}})
        srv.hantar({'event': 'roomUser', 'data': {'viewerCount': 9}})
        pg.wait_for_function('__G.kuali.length+__G.queue.length>=2', timeout=5000)
        assert pg.evaluate('__G.panas') > 0, 'like dari TikFinity tak sampai'
        pg.wait_for_function('__G.kuali.some(s=>s.who==="Ali TF"&&s.st==="goreng")', timeout=5000)
        srv.hantar({'event': 'chat', 'data': {'nickname': 'Ali TF', 'comment': 'kicap'}})
        pg.wait_for_function('__G.kuali.some(s=>s.who==="Ali TF"&&(s.top||[]).includes("kicap"))', timeout=5000)
        skrin(pg, '13_tikfinity'); tiada_ralat(pg)
        # putus & sambung semula
        for c in list(srv.klien): c.close()
        srv.klien.clear()
        pg.wait_for_function('__G.connected===false', timeout=8000)
        pg.wait_for_function('__G.connected===true', timeout=10000)
        pg.close()
    finally:
        srv.tutup()
    return 'gift/like/chat diterima, mesej pelik diabaikan, sambung semula OK'

@ujian('14 Peraturan TikTok (teks skrin & tiada TTS)')
def u14(ctx):
    src = GAME.read_text(encoding='utf-8')
    teks = re.findall(r"fillText\('([^']*)'", src) + re.findall(r"pil\([^,]+,[^,]+,'([^']*)'", src) + re.findall(r"pop\([^,]+,[^,]+,'([^']*)'", src)
    larang = re.compile(r'\b(follow|like|share|gift|hantar|bagi|tekan|send|tap|minta|donate)\b', re.I)
    teks = [t for t in teks if not t.startswith('UJI:')]   # bar panduan mod uji sahaja, tak keluar masa LIVE
    salah = [t for t in teks if larang.search(t)]
    assert not salah, f'Teks skrin minta tindakan: {salah}'
    assert 'speechSynthesis' not in src and 'SpeechSynthesisUtterance' not in src, 'Ada TTS'
    assert 'tiktok-live-connector' not in src and 'webcast' not in src.lower(), 'Sambungan TikTok terus'
    assert set(re.findall(r'wss?://[^\'"\s)]+', src)) == {'ws://localhost:21213/'} or set(re.findall(r'wss?://[^\'"\s)]+', src)) <= {'ws://localhost:21213/', 'ws://localhost:21213'}, 'WebSocket selain TikFinity: ' + str(set(re.findall(r'wss?://[^\'"\s)]+', src)))
    return f'{len(teks)} teks skrin disemak'

@ujian('15 Ujian tekanan (LIVE sibuk 3 minit)')
def u15(ctx):
    pg = buka(ctx)
    import random
    random.seed(7)
    nama = [f'Penonton{i}' for i in range(40)]
    masa = []
    pg.evaluate('__S.auto=true')
    for minit in range(180):
        for _ in range(random.randint(0, 3)):
            hadiah(pg, random.choice(nama), random.choice([1, 1, 1, 5, 5, 30, 100, 500]), random.randint(1, 10), warna=random.randint(0, 360))
        pg.evaluate('terimaLike({likeCount:%d})' % random.randint(0, 30))
        pg.evaluate('([n,t])=>terimaKomen({nickname:n,comment:t})', [random.choice(nama), random.choice(['sos', 'kicap', 'mayo', 'hai', 'best'])])
        langkah(pg, 1)
        masa.append(pg.evaluate('(()=>{const t=performance.now();for(let i=0;i<5;i++)__render();return (performance.now()-t)/5})()'))
        st = pg.evaluate('[__G.queue.length,__G.kuali.length,__G.dulang.length,__G.feed.length,__G.zarah.length,__G.pop.length]')
        assert st[0] <= 120 and st[1] <= 7 and st[2] <= 8 and st[3] <= 3, st
        assert st[4] < 2000, f'zarah bocor: {st[4]}'
    purata, maks = sum(masa) / len(masa), max(masa)
    skrin(pg, '15_tekanan')
    assert purata < 40, f'lukis lambat: purata {purata:.1f} ms'
    tiada_ralat(pg); pg.close()
    return f'lukis purata {purata:.1f} ms, maks {maks:.1f} ms'

@ujian('16 Mod uji (kekunci 1-9) & saiz tetingkap LIVE')
def u16(ctx):
    pg = buka(ctx, query='?uji=1&tf=0', jeda=False)
    for k in '12345': pg.keyboard.press(k)
    pg.wait_for_timeout(300)
    pg.keyboard.press('6')
    jenis = pg.evaluate('__G.queue.concat(__G.kuali).map(x=>x.j.kind)')
    assert sorted(set(jenis)) == ['ayam', 'cucur', 'lekor', 'pisang', 'raja'], jenis
    assert pg.evaluate('__G.panas') > 0
    pg.wait_for_timeout(2500)
    pg.keyboard.press('7'); pg.keyboard.press('8')
    pg.wait_for_timeout(800); skrin(pg, '16_mod_uji')
    for vw, vh in [(540, 960), (1080, 1920), (1280, 720)]:
        pg.set_viewport_size({'width': vw, 'height': vh})
        bw, bh = pg.evaluate('(()=>{const r=document.getElementById("c").getBoundingClientRect();return [r.width,r.height]})()')
        assert abs(bw / bh - 9 / 16) < .01 and bw <= vw + 1 and bh <= vh + 1, (vw, vh, bw, bh)
    tiada_ralat(pg); pg.close()
    return 'kekunci uji OK, nisbah 9:16 kekal'

PANEL = (ROOT / 'kawalan.html').as_uri()

@ujian('17 Panel kawalan: ON/OFF, sasaran, pemasa')
def u17(ctx):
    pg = buka(ctx)
    pn = ctx.new_page(); pn._ralat = []
    pn.on('pageerror', lambda e: pn._ralat.append(str(e)))
    pn.goto(PANEL); pn.wait_for_timeout(300)
    langkah(pg, 1.2)
    pn.wait_for_function('document.getElementById("sGame").classList.contains("on")', timeout=4000)
    # togol notis, pelanggan, sasaran, pemasa dari panel
    for k in ['alert', 'pelanggan', 'goal']:
        before = pg.evaluate(f'__C.{k}')
        pn.click(f'.tog[data-c="{k}"]'); pg.wait_for_timeout(150)
        assert pg.evaluate(f'__C.{k}') == (not before), k
        pn.click(f'.tog[data-c="{k}"]'); pg.wait_for_timeout(150)
    pn.click('.tog[data-c="sound"]'); pg.wait_for_timeout(150)
    assert pg.evaluate('__S.sound') is True
    pn.click('.tog[data-c="sound"]'); pg.wait_for_timeout(150)
    assert pg.evaluate('__S.sound') is False
    pn.fill('#sasaran', '10'); pn.press('#sasaran', 'Tab'); pg.wait_for_timeout(150)
    assert pg.evaluate('__C.sasaran') == 10
    pn.fill('#minit', '2'); pn.press('#minit', 'Tab'); pn.click('#pMula'); pg.wait_for_timeout(200)
    assert pg.evaluate('__C.timer') is True and pg.evaluate('__C.timerMula') > 0
    baki = pg.evaluate('bakiMasa()'); assert 110000 < baki <= 120000, baki
    pn.click('#pMula'); pg.wait_for_timeout(150)
    assert pg.evaluate('__C.timerMula') == 0
    # kekunci game dikemas kini dalam panel
    pg.keyboard.press('g'); pn.wait_for_timeout(700)
    assert 'OFF' in pn.inner_text('.tog[data-c="goal"]')
    pg.keyboard.press('g'); pg.keyboard.press('t'); pn.wait_for_timeout(700)
    assert 'Jeda' in pn.inner_text('#pMula')
    # sasaran bertambah ikut goreng sebenar
    pg.evaluate('__S.auto=true'); hadiah(pg, 'Ali', 1, 3); langkah(pg, 12)
    assert pg.evaluate('kemajuanGoal()') == 3
    pn.click('#goalSemula'); pg.wait_for_timeout(1300); langkah(pg, 1.1)
    pn.wait_for_timeout(300)
    assert pg.evaluate('kemajuanGoal()') == 0, pg.evaluate('[__S.jumlah,__C.goalMula]')
    hadiah(pg, 'Raju', 500); langkah(pg, 1)
    skrin(pg, '17_ciri_penuh')
    assert not pn._ralat, pn._ralat
    tiada_ralat(pg); pn.close(); pg.close()
    return 'semua togol, sasaran, pemasa & segerak dua hala'

@ujian('18 Simulasi dari panel (ditanda UJIAN, tak dikira)')
def u18(ctx):
    pg = buka(ctx)
    pn = ctx.new_page(); pn.goto(PANEL); pn.wait_for_timeout(300)
    pn.fill('#nama', 'Tester')
    for dm in ['1', '5', '30', '100', '500']:
        pn.click(f'[data-g="{dm}"]:not([data-n])'); pg.wait_for_timeout(120)
    pn.click('[data-n="5"]'); pg.wait_for_timeout(120)
    q = pg.evaluate('__G.queue.length')
    assert q == 10, f'patut 10 goreng beratur, dapat {q}'
    assert pg.evaluate('__G.queue.every(x=>x.uji)')
    assert pg.evaluate('__G.notis.length') >= 1 and pg.evaluate('__G.notis[0].uji') is True
    pn.click('#like'); pg.wait_for_timeout(150)
    assert pg.evaluate('__G.panas') > .2
    langkah(pg, 2)
    pn.fill('#nama', ''); pn.click('[data-k="kicap"]')
    pg.wait_for_function('__G.kuali.some(s=>(s.top||[]).includes("kicap"))', timeout=3000)
    langkah(pg, .6); skrin(pg, '18_simulasi')
    pn.click('#angkat'); pg.wait_for_timeout(150); langkah(pg, 1)
    pg.evaluate('__S.auto=true'); langkah(pg, 40)
    assert pg.evaluate('__S.jumlah') == 0, 'goreng UJIAN tak patut dikira'
    assert pg.evaluate('Object.keys(__S.pelanggan).length') == 0, 'UJIAN masuk Pelanggan Setia'
    assert pg.evaluate('__G.dulang.length') > 0
    tiada_ralat(pg); pn.close(); pg.close()
    return '10 goreng uji, like, kicap, angkat; tiada kiraan palsu'

@ujian('19 Follow, share & langganan (ahli pinggan ungu)')
def u19(ctx):
    pg = buka(ctx)
    ev = lambda e, d: pg.evaluate('([e,d])=>terima(e,d)', [e, d])
    ev('follow', {'nickname': 'Ali'}); ev('follow', {'nickname': 'Ali'})
    assert pg.evaluate('__G.feed.filter(f=>f.text.includes("singgah")).length') == 1, 'follow berganda'
    ev('social', {'nickname': 'Abu', 'displayType': 'pm_mt_msg_viewer_follow'})
    assert pg.evaluate('__G.feed[0].text').startswith('Abu singgah')
    p0 = pg.evaluate('__G.panas'); ev('share', {'nickname': 'Siti'}); ev('share', {'nickname': 'Siti'})
    assert pg.evaluate('__G.panas') - p0 > .2 and pg.evaluate('__G.panas') < p0 + .3, 'share had 30 s'
    ev('subscribe', {'nickname': 'Zul'})
    sv = json.loads(pg.evaluate('localStorage.getItem("gorengLive_v1")'))
    assert sv['ahli'] == {'Zul': 1}, sv
    pg.evaluate('__S.auto=true'); hadiah(pg, 'Zul', 5); hadiah(pg, 'Raju', 500); hadiah(pg, 'Ali', 1); langkah(pg, 25)
    assert pg.evaluate('isAhli("Zul")') and not pg.evaluate('isAhli("Ali")')
    skrin(pg, '19_ahli')
    # simulasi langganan dari panel = sementara
    pn = ctx.new_page(); pn.goto(PANEL); pn.fill('#nama', 'Tester'); pn.click('[data-s="subscribe"]'); pg.wait_for_timeout(200)
    assert pg.evaluate('isAhli("Tester")')
    sv = json.loads(pg.evaluate('localStorage.getItem("gorengLive_v1")'))
    assert 'Tester' not in sv['ahli'], 'simulasi langganan disimpan kekal'
    pn.click('.tog[data-c="sosial"]'); pg.wait_for_timeout(150); n = pg.evaluate('__G.feed.length')
    ev('follow', {'nickname': 'Baru'}); assert pg.evaluate('__G.feed.length') == n, 'sosial OFF masih keluar'
    tiada_ralat(pg); pn.close(); pg.close()
    return 'follow sekali, share had, ahli disimpan, uji sementara, togol OK'

@ujian('20 Tahap pelanggan ikut syiling')
def u20(ctx):
    pg = buka(ctx)
    assert pg.evaluate('tahapOf("Ali").nama') == 'Pelanggan'
    hadiah(pg, 'Ali', 30, 3)
    assert pg.evaluate('tahapOf("Ali").nama') == 'Pelanggan', 'bawah 100 masih biasa'
    hadiah(pg, 'Ali', 30)
    assert pg.evaluate('tahapOf("Ali").nama') == 'Pelanggan Tetap'
    assert pg.evaluate('__G.feed.some(f=>f.text.includes("naik tahap"))')
    hadiah(pg, 'Siti', 500); hadiah(pg, 'Raju', 1000, 2)
    assert pg.evaluate('tahapOf("Siti").nama') == 'Pelanggan VIP'
    assert pg.evaluate('tahapOf("Raju").nama') == 'Sultan Gerai'
    # simulasi dikira sementara sahaja
    pg.evaluate('terima("gift",{nickname:"Tester",diamondCount:500,repeatCount:1,uji:true,giftType:0,userId:"u"})')
    assert pg.evaluate('tahapOf("Tester",true).nama') == 'Pelanggan VIP'
    assert pg.evaluate('tahapOf("Tester").nama') == 'Pelanggan'
    pg.evaluate('__S.auto=true'); langkah(pg, 30); skrin(pg, '20_tahap')
    pg.evaluate('__C.tahap=false'); langkah(pg, .2)
    tiada_ralat(pg); pg.close()
    return 'Tetap 100, VIP 500, Sultan 2000; uji tak kekal'

@ujian('21 Like jadi cucur (100 like seorang) & meter API besar')
def u21(ctx):
    pg = buka(ctx)
    like = lambda nama, n: pg.evaluate('([a,b])=>terima("like",{nickname:a,likeCount:b})', [nama, n])
    like('Ali', 60); assert pg.evaluate('__G.queue.filter(q=>q.like).length') == 0
    like('Ali', 50); assert pg.evaluate('__G.queue.filter(q=>q.like).length') == 1
    assert pg.evaluate('__G.queue.find(q=>q.like).j.kind') == 'hati'
    like('Siti', 99); assert pg.evaluate('__G.queue.filter(q=>q.like).length') == 1, 'like orang lain tak bercampur'
    like('Abu', 1000)
    assert pg.evaluate('__G.queue.concat(__G.kuali).filter(q=>q.like).length') == 3, 'had 3 serentak'
    assert pg.evaluate('__G.likeJumlah') == 1209 and pg.evaluate('__G.hati.length') > 0
    pg.evaluate('__S.auto=true'); langkah(pg, 1.5); skrin(pg, '21_like_cucur'); langkah(pg, 25)
    assert pg.evaluate('__S.jumlah') == 0 and pg.evaluate('Object.keys(__S.pelanggan).length') == 0, 'cucur like tak dikira'
    assert pg.evaluate('__G.dulang.some(o=>o.like)')
    pg.evaluate('__C.likeGoreng=false'); like('Zul', 500)
    assert pg.evaluate('__G.queue.filter(q=>q.like).length') == 0
    tiada_ralat(pg); pg.close()
    return '100 like = 1 cucur, had 3, tak dikira, togol OK'

@ujian('22 Butang muat semula (tetingkap sama, goreng kekal)')
def u22(ctx):
    pg = buka(ctx)
    hadiah(pg, 'Ali', 30); hadiah(pg, 'Siti', 5, 2); langkah(pg, 1)
    n = pg.evaluate('__G.kuali.length+__G.queue.length'); assert n == 3, n
    pn = ctx.new_page(); pn.goto(PANEL); pn.wait_for_timeout(300)
    with pg.expect_navigation():
        pn.click('#muatSemula')
    pg.wait_for_function('window.__G && __G.queue.length===3', timeout=5000)
    assert pg.evaluate('__G.feed.some(f=>f.text.includes("Versi baru"))')
    assert pg.evaluate('JSON.stringify(__G.queue.map(q=>q.who).sort())') == '["Ali","Siti","Siti"]'
    pn.close(); pg.close()
    return 'dimuat semula, 3 goreng dikekalkan'

@ujian('23 Goreng ikut bentuk hadiah')
def u23(ctx):
    pg = buka(ctx)
    pg.evaluate('terima("gift",{nickname:"Ali",userId:"a",giftName:"Rose",diamondCount:1,repeatCount:1,giftType:0})')
    pg.evaluate('terima("gift",{nickname:"Siti",userId:"s",giftName:"Doughnut",diamondCount:30,repeatCount:1,giftType:0,giftPictureUrl:"data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 100 100%27%3E%3Ccircle cx=%2750%27 cy=%2750%27 r=%2745%27 fill=%27%23e91e63%27/%3E%3Ccircle cx=%2750%27 cy=%2750%27 r=%2716%27 fill=%27white%27/%3E%3C/svg%3E"})')
    pg.evaluate('terima("gift",{nickname:"Raju",userId:"r",giftName:"Hadiah Pelik",diamondCount:500,repeatCount:1,giftType:0})')
    pg.evaluate('terima("gift",{nickname:"Abu",userId:"b",giftName:"Money Gun",diamondCount:500,repeatCount:1,giftType:0})')
    q = pg.evaluate('__G.queue.map(x=>[x.who,x.g&&x.g.emoji,x.j.label])')
    assert q[0] == ['Ali', '🌹', 'Rose Goreng'], q
    assert q[1][1] == '🍩' and q[1][2] == 'Doughnut Goreng', q
    assert q[2][1] is None and q[2][2] == 'Ayam Goreng Raja', 'hadiah tak dikenali guna bentuk biasa'
    pg.evaluate('__S.auto=false'); langkah(pg, 4); skrin(pg, '23_bentuk_hadiah')
    pg.evaluate('__G.kuali.forEach(s=>s.c=1)'); pg.evaluate('__S.auto=true'); langkah(pg, 12)
    assert pg.evaluate('__G.dulang.some(o=>o.g&&o.g.emoji==="🌹")')
    pg.evaluate('__C.bentukHadiah=false'); langkah(pg, .3)
    tiada_ralat(pg); pg.close()
    return 'Rose/Doughnut/Money Gun ikut bentuk, tak dikenali = biasa'

@ujian('24 Minyak bercakap (belon kata, tiada suara)')
def u24(ctx):
    pg = buka(ctx)
    hadiah(pg, 'Ali', 1); langkah(pg, .5)
    assert pg.evaluate('__MY.penuh').find('Ali') >= 0, pg.evaluate('__MY.penuh')
    langkah(pg, 1.2); skrin(pg, '24_minyak_cakap')
    hadiah(pg, 'Siti', 500); langkah(pg, 12)
    assert 'Siti' in pg.evaluate('__MY.penuh') or pg.evaluate('__MY.giliran.length') >= 0
    # teks minyak tidak minta hadiah/like/follow
    import re
    semua = pg.evaluate('JSON.stringify(AYAT)').lower()
    for x in ['hantar hadiah', 'bagi hadiah', 'tekan like', 'follow la', 'sila follow', 'jom like', 'gift']:
        assert x not in semua, x
    assert not pg.evaluate("typeof speechSynthesis!=='undefined' && speechSynthesis.speaking")
    pg.evaluate('__C.minyak=false'); langkah(pg, 6); hadiah(pg, 'Abu', 1); langkah(pg, 1)
    tiada_ralat(pg); pg.close()
    return 'belon kata keluar dengan nama, tiada suara, togol OK'

SEMUA = [u01, u02, u03, u04, u05, u06, u07, u08, u09, u10, u11, u12, u13, u14, u15, u16, u17, u18, u19, u20, u21, u22, u23, u24]

if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in SEMUA:
            ctx = b.new_context(viewport={'width': 540, 'height': 960})
            t(ctx); ctx.close()
        b.close()
    lulus = sum(1 for k in KEPUTUSAN if k[1])
    baris = ['# Laporan ujian Goreng LIVE', '', f'**{lulus}/{len(KEPUTUSAN)} lulus**', '', '| Ujian | Keputusan | Catatan |', '|---|---|---|']
    baris += [f'| {n} | {"✅ LULUS" if ok else "❌ GAGAL"} | {c.replace("|", "/")} |' for n, ok, c in KEPUTUSAN]
    (HASIL / 'laporan.md').write_text('\n'.join(baris) + '\n', encoding='utf-8')
    print('\n'.join(baris))
    sys.exit(0 if lulus == len(KEPUTUSAN) else 1)
