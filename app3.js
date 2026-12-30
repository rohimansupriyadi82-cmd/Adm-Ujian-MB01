
/* ===== MODUL KARTU NISN / NUPTK / NRG (menu terpisah) =====
   Ukuran kartu: 85,6 mm x 54 mm (8,56 cm x 5,4 cm). Data tersimpan di localStorage. */
(function () {
    'use strict';
    /* Gambar template kartu dimuat dari berkas di folder yang sama dengan index.html (repositori GitHub).
       Jika gambar disimpan di alamat lain, isi KD_IMG_BASE, mis. 'https://rohimansupriyadi82-cmd.github.io/aplikasi-cetak-kartu/' */
    var KD_IMG_BASE = '';
    var BG = {
        nisn_photo: ASET[23],
        nisn_qr: ASET[24], nisn_back: 'nisn-belakang.png',
        nuptk_front: 'nuptk-depan.png', nuptk_back: 'nuptk-belakang.png',
        nrg_front: 'nrg-depan.png', nrg_back: 'nrg-belakang.png'
    };

    var TYPES = {
        nisn: {
            label: 'NISN', name: 'Kartu NISN', icon: 'fa-user-graduate', key: 'kdNisn', idKey: 'nisn',
            fields: [
                { k: 'nisn', l: 'NISN', ph: 'Nomor Induk Siswa Nasional', c: 12, im: 'numeric' },
                { k: 'nama', l: 'Nama', c: 6 },
                { k: 'gender', l: 'Jenis Kelamin', t: 'gender', c: 6 },
                { k: 'tempat', l: 'Tempat Lahir', c: 6 },
                { k: 'tanggal', l: 'Tanggal Lahir', t: 'date', c: 6 },
                { k: 'ibu', l: 'Nama Ibu Kandung', ph: 'Nama lengkap ibu kandung', c: 12 }
            ],
            req: ['nisn', 'nama'],
            tpl: [['NISN', 'nisn'], ['Nama', 'nama'], ['Tempat Lahir', 'tempat'], ['Tanggal Lahir', 'tanggal'], ['Jenis Kelamin', 'gender'], ['Nama Ibu Kandung', 'ibu']],
            alias: { nisn: ['NISN'], nama: ['Nama', 'Nama Lengkap', 'Nama Siswa', 'Nama Peserta'], tempat: ['Tempat Lahir', 'Tempat'], tanggal: ['Tanggal Lahir', 'Tgl Lahir'], gender: ['Jenis Kelamin', 'JK', 'L/P'], ibu: ['Nama Ibu Kandung', 'Nama Ibu', 'Ibu Kandung', 'Nama Ibu Kandung Siswa', 'Ibu'] },
            cols: [['nisn', 'NISN'], ['nama', 'Nama'], ['ttl', 'Tempat, Tgl Lahir'], ['ibu', 'Nama Ibu Kandung']]
        },
        nuptk: {
            label: 'NUPTK', name: 'Kartu NUPTK', icon: 'fa-chalkboard-user', key: 'kdNuptk', idKey: 'nuptk',
            fields: [
                { k: 'nuptk', l: 'NUPTK', ph: 'Nomor Unik Pendidik dan Tenaga Kependidikan', c: 12, im: 'numeric' },
                { k: 'nama', l: 'Nama', c: 12 },
                { k: 'tanggal', l: 'Tanggal Lahir', t: 'date', c: 6 },
                { k: 'tempat', l: 'Tempat Lahir', c: 6 },
                { k: 'gender', l: 'Jenis Kelamin', t: 'gender', c: 6 }
            ],
            req: ['nuptk', 'nama'],
            tpl: [['NUPTK', 'nuptk'], ['Nama', 'nama'], ['Tempat Lahir', 'tempat'], ['Tanggal Lahir', 'tanggal'], ['Jenis Kelamin', 'gender']],
            alias: { nuptk: ['NUPTK'], nama: ['Nama', 'Nama Lengkap', 'Nama Guru'], tempat: ['Tempat Lahir', 'Tempat'], tanggal: ['Tanggal Lahir', 'Tgl Lahir'], gender: ['Jenis Kelamin', 'JK', 'L/P'] },
            cols: [['nuptk', 'NUPTK'], ['nama', 'Nama'], ['ttl', 'Tempat, Tgl Lahir']]
        },
        nrg: {
            label: 'NRG', name: 'Kartu NRG', icon: 'fa-medal', key: 'kdNrg', idKey: 'nrg',
            fields: [
                { k: 'nama', l: 'Nama', c: 12 },
                { k: 'nuptk', l: 'NUPTK', c: 12, im: 'numeric' },
                { k: 'peserta', l: 'Nomor Peserta', c: 12 },
                { k: 'tahun', l: 'Tahun Sertifikasi', c: 6, im: 'numeric' },
                { k: 'bidang', l: 'Bidang Studi', c: 6 },
                { k: 'nrg', l: 'Nomor Registrasi Guru (NRG)', c: 12, im: 'numeric' }
            ],
            req: ['nama', 'nrg'],
            tpl: [['Nama', 'nama'], ['NUPTK', 'nuptk'], ['Nomor Sertifikat', 'peserta'], ['Tahun Sertifikasi', 'tahun'], ['Bidang Studi', 'bidang'], ['NRG', 'nrg']],
            alias: { nama: ['Nama', 'Nama Lengkap', 'Nama Guru'], nuptk: ['NUPTK'], peserta: ['Nomor Sertifikat', 'Nomor Peserta', 'No Peserta'], tahun: ['Tahun Sertifikasi', 'Tahun'], bidang: ['Bidang Studi', 'Bidang'], nrg: ['NRG', 'Nomor Registrasi Guru'] },
            cols: [['nrg', 'NRG'], ['nama', 'Nama'], ['bt', 'Bidang Studi / Tahun']]
        }
    };
    var COLORS = { blue: '#1686c9', red: '#d62839', green: '#16845b', purple: '#7450a5', gold: '#b28a2e', navy: '#163b70', teal: '#138c91' };
    var PER_PAGE = 10; // 2 kolom x 5 baris per lembar A4
    var ST = {}, BUILT = {}, bgInjected = false;

    /* ---------- util ---------- */
    function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function uid() { return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
    function eid(t, n) { return 'kd-' + t + '-' + n; }
    function $(t, n) { return document.getElementById(eid(t, n)); }
    function nk(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
    function note(title, text, icon) {
        if (window.Swal) Swal.fire({ title: title, text: text || '', icon: icon || 'info', confirmButtonText: 'OK' });
        else alert(title + (text ? '\n' + text : ''));
    }
    function toast(title) {
        if (window.Swal) Swal.fire({ toast: true, position: 'top-end', timer: 1800, showConfirmButton: false, icon: 'success', title: title });
    }
    function ask(title, text, cb) {
        if (window.Swal) Swal.fire({ title: title, text: text, icon: 'question', showCancelButton: true, confirmButtonText: 'Ya', cancelButtonText: 'Batal' }).then(function (r) { if (r.isConfirmed) cb(); });
        else if (confirm(title + '\n' + text)) cb();
    }
    function injectBg() {
        if (bgInjected) return; bgInjected = true;
        var css = '';
        Object.keys(BG).forEach(function (k) { css += '.id-card.ref-card.kd-bg-' + k.replace(/_/g, '-') + '{background-image:url("' + KD_IMG_BASE + BG[k] + '")}'; });
        var st = document.createElement('style'); st.id = 'kd-bg-style'; st.textContent = css; document.head.appendChild(st);
    }

    var bgReady = null;
    function preloadBg() {
        if (bgReady) return bgReady;
        var miss = [];
        bgReady = Promise.all(Object.keys(BG).map(function (k) {
            return new Promise(function (res) { var i = new Image(); i.onload = function () { res(); }; i.onerror = function () { miss.push(BG[k]); res(); }; i.src = KD_IMG_BASE + BG[k]; });
        })).then(function () {
            if (miss.length) note('Gambar template kartu belum ditemukan', 'Pastikan berkas ini ada di folder yang sama dengan index.html di GitHub: ' + miss.join(', ') + '.', 'warning');
        });
        return bgReady;
    }

    /* ---------- state & penyimpanan ---------- */
    function load(t) {
        var o = ST[t] || { sel: {}, active: null, edit: null, q: '', photo: '' };
        o.list = []; o.color = o.color || 'blue'; o.custom = o.custom || '#1686c9'; o.mode = o.mode || 'qr'; o.side = o.side || 'both'; o.zoom = o.zoom || 1.3;
        try {
            var raw = localStorage.getItem(TYPES[t].key);
            if (raw) {
                var d = JSON.parse(raw);
                if (d && Array.isArray(d.list)) { o.list = d.list; o.color = d.color || o.color; o.custom = d.custom || o.custom; o.mode = d.mode || o.mode; o.side = d.side || o.side; o.zoom = d.zoom || o.zoom; }
            }
        } catch (e) { }
        if (!o.list.some(function (r) { return r.id === o.active; })) o.active = o.list.length ? o.list[0].id : null;
        ST[t] = o; return o;
    }
    function st(t) { return ST[t] || load(t); }
    function save(t) {
        var s = st(t);
        try { localStorage.setItem(TYPES[t].key, JSON.stringify({ list: s.list, color: s.color, custom: s.custom, mode: s.mode, side: s.side, zoom: s.zoom })); return true; }
        catch (e) { note('Penyimpanan browser penuh', 'Data tersimpan sementara saja. Kurangi jumlah foto atau hapus data yang tidak dipakai.', 'warning'); return false; }
    }

    /* ---------- format ---------- */
    var BULAN = { januari: 1, jan: 1, februari: 2, feb: 2, maret: 3, mar: 3, april: 4, apr: 4, mei: 5, juni: 6, jun: 6, juli: 7, jul: 7, agustus: 8, agu: 8, agt: 8, aug: 8, september: 9, sep: 9, sept: 9, oktober: 10, okt: 10, oct: 10, november: 11, nov: 11, desember: 12, des: 12, dec: 12 };
    function pad(n) { return String(n).padStart(2, '0'); }
    function ymd(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
    function parseDate(v) {
        if (v === '' || v == null) return '';
        if (v instanceof Date) { var x = new Date(v.getTime() + 12 * 3600 * 1000); return ymd(x.getFullYear(), x.getMonth() + 1, x.getDate()); }
        if (typeof v === 'number') { var u = new Date(Math.round((v - 25569) * 86400000)); return ymd(u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate()); }
        var s = String(v).trim(), m;
        if ((m = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/.exec(s))) return ymd(m[1], +m[2], +m[3]);
        if ((m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/.exec(s))) return ymd(m[3], +m[2], +m[1]);
        if ((m = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(s)) && BULAN[m[2].toLowerCase()]) return ymd(m[3], BULAN[m[2].toLowerCase()], +m[1]);
        return '';
    }
    function fmtDate(v) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return v || '';
        return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    }
    function fmtDateShort(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : (v || ''); }
    function normGender(v) {
        var s = String(v || '').trim().toLowerCase(); if (!s) return '';
        if (s === 'l' || s.indexOf('laki') === 0 || s === 'pria' || s === 'male') return 'Laki-laki';
        if (s === 'p' || s.indexOf('perempuan') === 0 || s === 'wanita' || s === 'female') return 'Perempuan';
        return '';
    }
    function cellStr(v) {
        if (v == null) return '';
        if (typeof v === 'number') return Number.isInteger(v) ? v.toFixed(0) : String(v);
        return String(v).trim();
    }
    function cellText(r, c) {
        if (c === 'ttl') return [r.tempat, fmtDate(r.tanggal)].filter(Boolean).join(', ');
        if (c === 'bt') return [r.bidang, r.tahun].filter(Boolean).join(' / ');
        return r[c] || '';
    }

    /* ---------- kartu ---------- */
    function accent(s) { return COLORS[s.color] || (/^#[0-9a-f]{6}$/i.test(s.custom) ? s.custom : '#1686c9'); }
    function qrSvg(text) {
        try {
            qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
            var q = qrcode(0, 'L'); q.addData(String(text || 'Kartu Identitas'), 'Byte'); q.make();
            var n = q.getModuleCount(), m = 3, d = '';
            for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
            var w = n + 2 * m;
            var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + w + '" shape-rendering="crispEdges"><rect width="' + w + '" height="' + w + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
            return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        } catch (e) { return ''; }
    }
    /* Isi barcode = seluruh data yang tertera pada kartu (terbaca di pemindai QR mana pun) */
    function qrPayload(t, r) {
        var d = fmtDateShort(r.tanggal), L = [];
        if (t === 'nisn') L = [['NISN', r.nisn], ['Nama', r.nama], ['Tempat Lahir', r.tempat], ['Tanggal Lahir', d], ['Jenis Kelamin', r.gender], ['Nama Ibu Kandung', r.ibu]];
        else if (t === 'nuptk') L = [['NUPTK', r.nuptk], ['Nama', r.nama], ['Tempat Lahir', r.tempat], ['Tanggal Lahir', d], ['JK', r.gender]];
        else L = [['NRG', r.nrg], ['Nama', r.nama], ['NUPTK', r.nuptk], ['No Peserta', r.peserta], ['Tahun Sertifikasi', r.tahun], ['Bidang Studi', r.bidang]];
        return L.filter(function (x) { return x[1]; }).map(function (x) { return x[0] + ': ' + x[1]; }).join('\n');
    }
    function qrImg(t, r) { return '<img class="ref-qr" alt="QR" src="' + qrSvg(qrPayload(t, r)) + '">'; }
    function photoBox(p) { return p ? '<img class="ref-photo" alt="" src="' + p + '">' : '<div class="ref-photo blank"></div>'; }
    function dataBlock(rows) { return '<div class="ref-data">' + rows.map(function (r) { return '<div><span>' + r[0] + '</span><b>:</b><strong>' + esc(r[1]) + '</strong></div>'; }).join('') + '</div>'; }
    function schoolName() {
        var n = '';
        try { if (typeof dbSekolah !== 'undefined' && dbSekolah && dbSekolah.nama) n = dbSekolah.nama; } catch (e) { }
        if (!n) { try { var o = JSON.parse(localStorage.getItem('dbSekolah') || '{}'); n = (o && o.nama) || ''; } catch (e) { } }
        return String(n || '').trim();
    }
    function printedBy() { var n = schoolName(); return n ? '<span class="kd-printed">Dicetak oleh : ' + esc(n) + '</span>' : ''; }
    /* Warna bagian atas kartu mengikuti pilihan "Warna Kartu" */
    var TINT = {};
    function tint(cls, acc) {
        var key = Object.keys(BG).filter(function (k) { return cls === 'kd-bg-' + k.replace(/_/g, '-'); })[0];
        if (!key || !/^#[0-9a-f]{6}$/i.test(acc) || acc.toLowerCase() === COLORS.blue) return '';
        var name = 'kd-c-' + acc.slice(1).toLowerCase(), id = cls + '.' + name;
        if (!TINT[id]) TINT[id] = new Promise(function (done) {
            var img = new Image();
            img.onerror = function () { delete TINT[id]; done(); };
            img.onload = function () {
                try {
                    var cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
                    var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
                    var im = cx.getImageData(0, 0, cv.width, cv.height), d = im.data, T = hsv(parseInt(acc.substr(1, 2), 16), parseInt(acc.substr(3, 2), 16), parseInt(acc.substr(5, 2), 16));
                    var sf = Math.min(T[1] / .89, 1.1), vf = T[2] / .788 - 1;
                    for (var i = 0; i < d.length; i += 4) {
                        var c = hsv(d[i], d[i + 1], d[i + 2]), h = c[0];
                        var w = Math.max(0, Math.min(1, (h - 170) / 15, (260 - h) / 15));
                        if (!w) continue;
                        var H = (T[0] + (h - 202) * .2 + 360) % 360, S = Math.min(1, c[1] * sf), V = Math.max(0, Math.min(1, c[2] * (1 + vf * c[1])));
                        for (var n = 0; n < 3; n++) {
                            var q = ((n === 0 ? 5 : n === 1 ? 3 : 1) + H / 60) % 6;
                            var out = 255 * (V - V * S * Math.max(0, Math.min(q, 4 - q, 1)));
                            d[i + n] = d[i + n] * (1 - w) + out * w;
                        }
                    }
                    cx.putImageData(im, 0, 0);
                    cv.toBlob(function (b) {
                        var st = document.createElement('style');
                        st.textContent = '.id-card.ref-card.' + cls + '.' + name + '{background-image:url("' + URL.createObjectURL(b) + '")}';
                        document.head.appendChild(st); done();
                    });
                } catch (e) { done(); }
            };
            img.src = KD_IMG_BASE + BG[key];
        });
        return name;
    }
    function hsv(r, g, b) {
        var max = Math.max(r, g, b), c = max - Math.min(r, g, b), h = 0;
        if (c) h = max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
        return [h * 60, max ? c / max : 0, max / 255];
    }
    function card(cls, bg, acc, inner) { return '<div class="id-card ref-card ' + cls + ' ' + bg + ' ' + tint(bg, acc) + '" style="--id-accent:' + acc + '"><div class="ref-mask"></div>' + inner + '<div class="id-color-band">' + printedBy() + '</div></div>'; }
    function front(t, s, r) {
        var acc = accent(s), nama = r.nama || '', date = fmtDate(r.tanggal);
        if (t === 'nisn') {
            var photo = s.mode === 'photo';
            return card('ref-nisn', photo ? 'kd-bg-nisn-photo' : 'kd-bg-nisn-qr', acc,
                (photo ? photoBox(r.photo) : qrImg('nisn', r)) +
                dataBlock([['NISN', r.nisn], ['Nama', nama], ['Tempat Lahir', r.tempat], ['Tanggal Lahir', date], ['Jenis Kelamin', r.gender], ['Nama Ibu', r.ibu]]));
        }
        if (t === 'nuptk') {
            return card('ref-nuptk', 'kd-bg-nuptk-front', acc,
                photoBox(r.photo) + dataBlock([['NUPTK', r.nuptk], ['Nama', nama], ['Tanggal Lahir', date], ['Tempat Lahir', r.tempat], ['Jenis Kelamin', r.gender]]) +
                qrImg('nuptk', r));
        }
        return card('ref-nrg', 'kd-bg-nrg-front', acc,
            photoBox(r.photo) + dataBlock([['Nama', nama], ['NUPTK', r.nuptk], ['Nomor Peserta', r.peserta], ['Tahun Sertifikasi', r.tahun], ['Bidang Studi', r.bidang]]) +
            '<div class="ref-mask2 a"></div><div class="ref-mask2 b"></div><div class="ref-nrg-number"><span>Nomor Registrasi Guru</span><strong>' + esc(r.nrg) + '</strong></div>' +
            qrImg('nrg', r));
    }
    function back(t, s) {
        var acc = accent(s);
        return card('ref-back ref-' + t + '-back', 'kd-bg-' + t + '-back', acc, '');
    }

    /* ---------- formulir ---------- */
    function formVals(t) {
        var o = {}; TYPES[t].fields.forEach(function (f) { var e = $(t, 'f_' + f.k); o[f.k] = e ? e.value : ''; }); return o;
    }
    function formDirty(t) {
        var s = st(t), v = formVals(t);
        return !!(s.edit || s.photo || Object.keys(v).some(function (k) { return String(v[k]).trim() !== ''; }));
    }
    function currentRec(t) {
        var s = st(t);
        if (formDirty(t)) { var v = formVals(t); v.photo = s.photo; return { rec: v, draft: true }; }
        var a = s.list.filter(function (r) { return r.id === s.active; })[0];
        return { rec: a || { photo: '' }, draft: false, empty: !a };
    }
    function clearForm(t) {
        var s = st(t);
        TYPES[t].fields.forEach(function (f) { var e = $(t, 'f_' + f.k); if (e) e.value = ''; });
        s.edit = null; s.photo = '';
        var pi = $(t, 'photo'); if (pi) pi.value = '';
        refreshFormUi(t);
    }
    function refreshFormUi(t) {
        var s = st(t), T = TYPES[t];
        var h = $(t, 'formTitle'); if (h) h.textContent = (s.edit ? 'Edit Biodata ' : 'Tambah Biodata ') + T.label;
        var b = $(t, 'btnSave'); if (b) b.innerHTML = s.edit ? '<i class="fa-solid fa-floppy-disk me-1"></i> Simpan Perubahan' : '<i class="fa-solid fa-plus me-1"></i> Tambah ke Daftar';
        var c = $(t, 'btnCancel'); if (c) c.classList.toggle('d-none', !s.edit);
        var th = $(t, 'thumb');
        if (th) th.innerHTML = s.photo ? '<img src="' + s.photo + '" class="kd-photo-prev" alt="foto"> <button type="button" class="btn btn-sm btn-outline-danger ms-2" onclick="kd.removePhoto(\'' + t + '\')"><i class="fa-solid fa-trash"></i> Hapus foto</button>' : '';
    }

    /* ---------- render ---------- */
    function buildPage(t) {
        var T = TYPES[t], host = document.getElementById('page-kartu-' + t), h = '';
        var fields = T.fields.map(function (f) {
            var inp;
            if (f.t === 'gender') inp = '<select class="form-select" id="' + eid(t, 'f_' + f.k) + '" onchange="kd.live(\'' + t + '\')"><option value="">-- Pilih --</option><option>Laki-laki</option><option>Perempuan</option></select>';
            else inp = '<input class="form-control" id="' + eid(t, 'f_' + f.k) + '"' + (f.t === 'date' ? ' type="date"' : ' type="text"') + (f.im ? ' inputmode="' + f.im + '"' : '') + (f.ph ? ' placeholder="' + f.ph + '"' : '') + ' oninput="kd.live(\'' + t + '\')" onchange="kd.live(\'' + t + '\')">';
            return '<div class="col-md-' + f.c + '"><label class="form-label">' + f.l + '</label>' + inp + '</div>';
        }).join('');
        var modeBlock = t === 'nisn'
            ? '<div class="mb-3"><label class="form-label">Model Kartu NISN</label><div class="btn-group w-100"><input class="btn-check" type="radio" name="kd-nisn-mode" id="kd-nisn-mode-qr" value="qr" onchange="kd.setMode(\'nisn\',\'qr\')"><label class="btn btn-outline-primary" for="kd-nisn-mode-qr">Tanpa Foto (Barcode)</label><input class="btn-check" type="radio" name="kd-nisn-mode" id="kd-nisn-mode-photo" value="photo" onchange="kd.setMode(\'nisn\',\'photo\')"><label class="btn btn-outline-primary" for="kd-nisn-mode-photo">Menggunakan Foto</label></div></div>'
            : '';
        var photoHint = t === 'nisn' ? 'Foto tampil bila Model Kartu "Menggunakan Foto" dipilih.' : 'Foto tampil di sisi depan kartu (rasio 3:4 paling pas).';

        h += '<div class="row g-3">';
        /* kolom kiri */
        h += '<div class="col-xxl-4 col-xl-5">';
        h += '<div class="card mb-3"><div class="card-body p-4" id="' + eid(t, 'form') + '">' +
            '<h5 class="fw-bold mb-1"><i class="fa-solid ' + T.icon + ' me-2 text-warning"></i><span id="' + eid(t, 'formTitle') + '">Tambah Biodata ' + T.label + '</span></h5>' +
            '<p class="small text-muted">Isi biodata langsung di sini. Pratinjau kartu berubah otomatis saat Anda mengetik.</p>' +
            '<div class="row g-2">' + fields + '</div>' +
            '<div class="mt-2"><label class="form-label">Foto</label><input type="file" class="form-control" id="' + eid(t, 'photo') + '" accept="image/*" onchange="kd.photo(\'' + t + '\',this)"><small class="text-muted">' + photoHint + '</small><div id="' + eid(t, 'thumb') + '" class="mt-2"></div></div>' +
            '<div class="d-flex gap-2 mt-3"><button type="button" class="btn btn-primary flex-grow-1" id="' + eid(t, 'btnSave') + '" onclick="kd.saveRec(\'' + t + '\')"></button>' +
            '<button type="button" class="btn btn-outline-secondary d-none" id="' + eid(t, 'btnCancel') + '" onclick="kd.cancelEdit(\'' + t + '\')">Batal</button></div>' +
            '<button type="button" class="btn btn-outline-secondary w-100 mt-2" onclick="kd.resetForm(\'' + t + '\')"><i class="fa-solid fa-rotate me-1"></i> Kosongkan Isian</button>' +
            '</div></div>';

        h += '<div class="card mb-3"><div class="card-body p-3">' +
            '<div class="fw-bold mb-2"><i class="fa-solid fa-file-excel text-success me-1"></i>Impor &amp; Template Excel</div>' +
            '<label class="form-label small mb-1">Impor Biodata ' + T.label + ' (Excel)</label>' +
            '<input type="file" class="form-control form-control-sm" accept=".xlsx,.xls,.csv" onchange="kd.importXlsx(\'' + t + '\',this)">' +
            '<small class="text-muted d-block mt-1">Semua baris data diimpor. Jika nomor sudah ada, datanya diperbarui.</small>' +
            '<div class="d-flex gap-2 mt-2 flex-wrap"><button type="button" class="btn btn-outline-success btn-sm" onclick="kd.template(\'' + t + '\')"><i class="fa-solid fa-download me-1"></i> Unduh Template XLSX</button>' +
            '<button type="button" class="btn btn-outline-secondary btn-sm" onclick="kd.exportXlsx(\'' + t + '\')"><i class="fa-solid fa-file-export me-1"></i> Ekspor Data</button></div>' +
            '<label class="form-label small mb-1 mt-3">Unggah Foto Massal</label>' +
            '<input type="file" class="form-control form-control-sm" accept="image/*" multiple onchange="kd.bulkPhoto(\'' + t + '\',this)">' +
            '<small class="text-muted d-block mt-1">Nama file = nomor ' + T.label + ' (contoh: 0012345678.jpg) agar otomatis cocok dengan biodata.</small>' +
            '</div></div>';

        h += '<div class="card mb-3"><div class="card-body p-3">' +
            '<div class="fw-bold mb-2"><i class="fa-solid fa-sliders me-1 text-primary"></i>Pengaturan Kartu</div>' +
            modeBlock +
            '<div class="mb-3"><label class="form-label">Warna Kartu</label><select class="form-select" id="' + eid(t, 'color') + '" onchange="kd.setColor(\'' + t + '\',this.value)"><option value="blue">Biru Dapodik (Referensi)</option><option value="red">Merah</option><option value="green">Hijau</option><option value="purple">Ungu</option><option value="gold">Emas</option><option value="navy">Navy</option><option value="teal">Toska</option><option value="custom">Warna Kustom</option></select>' +
            '<input class="form-control form-control-color mt-2 d-none" type="color" id="' + eid(t, 'custom') + '" value="#1686c9" onchange="kd.setCustom(\'' + t + '\',this.value)"></div>' +
            '<div class="row g-2"><div class="col-6"><label class="form-label">Sisi yang dicetak</label><select class="form-select" id="' + eid(t, 'side') + '" onchange="kd.setSide(\'' + t + '\',this.value)"><option value="both">Depan &amp; belakang</option><option value="front">Depan saja</option><option value="back">Belakang saja</option></select></div>' +
            '<div class="col-6"><label class="form-label">Zoom pratinjau</label><select class="form-select" id="' + eid(t, 'zoom') + '" onchange="kd.setZoom(\'' + t + '\',this.value)"><option value="1">100% (ukuran asli)</option><option value="1.3">130%</option><option value="1.6">160%</option></select></div></div>' +
            '</div></div>';
        h += '</div>';

        /* kolom kanan */
        h += '<div class="col-xxl-8 col-xl-7">';
        h += '<div class="card mb-3"><div class="card-body p-3">' +
            '<div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-2"><h6 class="fw-bold mb-0"><i class="fa-solid fa-table-list me-2 text-primary"></i>Daftar Biodata ' + T.label + ' <span class="badge bg-secondary" id="' + eid(t, 'count') + '">0</span></h6>' +
            '<input type="search" class="form-control form-control-sm" style="max-width:240px" placeholder="Cari nama / nomor..." id="' + eid(t, 'q') + '" oninput="kd.search(\'' + t + '\',this.value)"></div>' +
            '<div class="table-responsive kd-table-wrap"><table class="table table-sm table-hover align-middle mb-0"><thead class="table-light"><tr><th style="width:32px"><input type="checkbox" class="form-check-input" id="' + eid(t, 'all') + '" onchange="kd.toggleAll(\'' + t + '\',this.checked)"></th><th style="width:34px">No</th><th style="width:44px">Foto</th>' +
            T.cols.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '<th style="width:110px" class="text-end">Aksi</th></tr></thead><tbody id="' + eid(t, 'tbody') + '"></tbody></table></div>' +
            '<div class="d-flex flex-wrap gap-2 mt-3">' +
            '<button type="button" class="btn btn-warning btn-sm fw-bold" id="' + eid(t, 'btnPrintSel') + '" onclick="kd.print(\'' + t + '\',\'selected\')"><i class="fa-solid fa-print me-1"></i> Cetak Terpilih</button>' +
            '<button type="button" class="btn btn-warning btn-sm fw-bold" onclick="kd.print(\'' + t + '\',\'all\')"><i class="fa-solid fa-print me-1"></i> Cetak Semua</button>' +
            '<button type="button" class="btn btn-outline-danger btn-sm ms-auto" onclick="kd.delSelected(\'' + t + '\')"><i class="fa-solid fa-trash me-1"></i> Hapus Terpilih</button>' +
            '<button type="button" class="btn btn-outline-danger btn-sm" onclick="kd.delAll(\'' + t + '\')"><i class="fa-solid fa-trash-can me-1"></i> Hapus Semua</button></div>' +
            '</div></div>';

        h += '<div class="id-preview-stage">' +
            '<div class="small text-white-50 mb-1 text-center" id="' + eid(t, 'prevCap') + '">PRATINJAU KARTU</div>' +
            '<div class="small text-white-50 mb-3 text-center">Ukuran cetak 85,6 mm &times; 54 mm (8,56 cm &times; 5,4 cm)</div>' +
            '<div class="kd-prev-wrap" id="' + eid(t, 'prev') + '"></div>' +
            '<div class="kd-payload-box"><div class="small text-white-50 mb-1">Isi barcode (hasil scan):</div><pre id="' + eid(t, 'payload') + '"></pre></div>' +
            '<div class="text-center mt-3"><button type="button" class="btn btn-warning fw-bold" onclick="kd.print(\'' + t + '\',\'active\')"><i class="fa-solid fa-print me-1"></i> Cetak Kartu yang Ditampilkan</button> ' +
            '<button type="button" class="btn btn-light fw-bold" onclick="kd.renderPreview(\'' + t + '\')"><i class="fa-solid fa-eye me-1"></i> Perbarui Pratinjau</button></div>' +
            '</div>';
        h += '</div></div>';
        host.innerHTML = h;
    }

    function renderSettings(t) {
        var s = st(t), e;
        if ((e = $(t, 'color'))) e.value = s.color;
        if ((e = $(t, 'custom'))) { e.value = s.custom; e.classList.toggle('d-none', s.color !== 'custom'); }
        if ((e = $(t, 'side'))) e.value = s.side;
        if ((e = $(t, 'zoom'))) e.value = String(s.zoom);
        if (t === 'nisn') { var r = document.getElementById('kd-nisn-mode-' + s.mode); if (r) r.checked = true; }
    }
    function renderList(t) {
        var s = st(t), T = TYPES[t], q = (s.q || '').toLowerCase(), n = 0, h = '';
        var view = s.list.filter(function (r) { return !q || Object.keys(r).some(function (k) { return k !== 'photo' && k !== 'id' && String(r[k]).toLowerCase().indexOf(q) > -1; }); });
        view.forEach(function (r) {
            n++;
            h += '<tr class="kd-tr' + (r.id === s.active ? ' active' : '') + '" onclick="kd.pick(\'' + t + '\',\'' + r.id + '\')">' +
                '<td><input type="checkbox" class="form-check-input" ' + (s.sel[r.id] ? 'checked' : '') + ' onclick="event.stopPropagation()" onchange="kd.toggle(\'' + t + '\',\'' + r.id + '\',this.checked)"></td>' +
                '<td>' + n + '</td><td>' + (r.photo ? '<img class="kd-thumb" src="' + r.photo + '" alt="">' : '<span class="kd-thumb kd-thumb-empty"><i class="fa-solid fa-user"></i></span>') + '</td>' +
                T.cols.map(function (c) { return '<td>' + esc(cellText(r, c[0])) + '</td>'; }).join('') +
                '<td class="text-end text-nowrap"><button type="button" class="btn btn-sm btn-outline-primary py-0 px-2" title="Pratinjau" onclick="event.stopPropagation();kd.pick(\'' + t + '\',\'' + r.id + '\')"><i class="fa-solid fa-eye"></i></button> ' +
                '<button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2" title="Edit" onclick="event.stopPropagation();kd.edit(\'' + t + '\',\'' + r.id + '\')"><i class="fa-solid fa-pen"></i></button> ' +
                '<button type="button" class="btn btn-sm btn-outline-danger py-0 px-2" title="Hapus" onclick="event.stopPropagation();kd.del(\'' + t + '\',\'' + r.id + '\')"><i class="fa-solid fa-trash"></i></button></td></tr>';
        });
        if (!view.length) h = '<tr><td colspan="' + (T.cols.length + 4) + '" class="text-center text-muted py-4">' + (s.list.length ? 'Tidak ada data yang cocok.' : 'Belum ada biodata. Tambahkan lewat formulir atau impor dari Excel.') + '</td></tr>';
        $(t, 'tbody').innerHTML = h;
        $(t, 'count').textContent = s.list.length;
        var selN = s.list.filter(function (r) { return s.sel[r.id]; }).length;
        $(t, 'btnPrintSel').innerHTML = '<i class="fa-solid fa-print me-1"></i> Cetak Terpilih (' + selN + ')';
        var all = $(t, 'all'); all.checked = view.length > 0 && view.every(function (r) { return s.sel[r.id]; });
    }
    function renderPreview(t) {
        var s = st(t), c = currentRec(t), host = $(t, 'prev');
        host.style.setProperty('--z', s.zoom);
        host.innerHTML = '<div><div class="kd-prev-lbl">Sisi Depan</div><div class="kd-scale">' + front(t, s, c.rec) + '</div></div>' +
            '<div><div class="kd-prev-lbl">Sisi Belakang</div><div class="kd-scale">' + back(t, s) + '</div></div>';
        var pl = $(t, 'payload'); if (pl) pl.textContent = c.empty ? '(belum ada data)' : qrPayload(t, c.rec);
        fitCards(host);
        $(t, 'prevCap').textContent = c.draft ? 'PRATINJAU LANGSUNG (DARI FORMULIR)' : (c.empty ? 'PRATINJAU KARTU — BELUM ADA DATA' : 'PRATINJAU: ' + (c.rec.nama || '').toUpperCase());
    }
    function renderAll(t) { renderSettings(t); refreshFormUi(t); renderList(t); renderPreview(t); }

    /* ---------- foto ---------- */
    function readPhoto(file, cb) {
        var rd = new FileReader();
        rd.onload = function () {
            var img = new Image();
            img.onload = function () {
                var max = 560, sc = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
                var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
                cb(c.toDataURL('image/jpeg', 0.86));
            };
            img.onerror = function () { cb(''); };
            img.src = rd.result;
        };
        rd.onerror = function () { cb(''); };
        rd.readAsDataURL(file);
    }

    function fitCards(root) {
        /* Ukuran huruf dihitung per kartu: semua baris dalam satu kartu seragam, dan satu nama yang panjang
           tidak lagi mengecilkan huruf kartu lain. Teks panjang dilipat 2 baris sebelum hurufnya dikecilkan. */
        [].slice.call(root.querySelectorAll('.id-card.ref-card')).forEach(function (card) {
            var data = card.querySelector('.ref-data'); if (!data) return;
            var els = [].slice.call(data.querySelectorAll('.ref-data > div, span, b, strong')), rows = [].slice.call(data.children);
            els.forEach(function (el) { el.style.fontSize = ''; el.style.whiteSpace = ''; el.style.lineHeight = ''; el.style.overflowWrap = ''; });
            var base = parseFloat(getComputedStyle(rows[0]).fontSize) || 12, size = base;
            function fits() {
                var cr = card.getBoundingClientRect(), sc = cr.height / (card.offsetHeight || 1);
                var limit = card.classList.contains('ref-nrg') ? cr.top + cr.height * 0.755 : cr.bottom - 3.2 * 3.7795 * sc;
                if (rows[rows.length - 1].getBoundingClientRect().bottom > limit) return false;
                if (card.classList.contains('ref-nisn') && rows[0].getBoundingClientRect().top < cr.top + cr.height * 0.34) return false;
                var qr = card.querySelector('.ref-qr'), q = qr && qr.getBoundingClientRect();
                if (q && [].some.call(data.querySelectorAll('strong'), function (el) {
                    var rg = document.createRange(); rg.selectNodeContents(el);
                    return [].some.call(rg.getClientRects(), function (x) { return x.right > q.left && x.left < q.right && x.bottom > q.top + 1 && x.top < q.bottom; });
                })) return false;
                return els.every(function (el) {
                    if (el.tagName !== 'STRONG' && el.tagName !== 'SPAN') return true;
                    if (el.scrollWidth > el.clientWidth + 1) return false;
                    return el.scrollHeight <= parseFloat(getComputedStyle(el).lineHeight) * 2.5;
                });
            }
            els.forEach(function (el) { if (el.tagName === 'STRONG') { el.style.whiteSpace = 'normal'; el.style.overflowWrap = 'break-word'; } });
            var g = 0;
            while (!fits() && size > base * 0.7 && g++ < 40) {
                size -= 0.2;
                els.forEach(function (el) { el.style.fontSize = size + 'px'; });
            }
        });
    }
    /* ---------- cetak ---------- */
    function waitImgs(root) {
        var pend = [].slice.call(root.querySelectorAll('img')).filter(function (i) { return !i.complete; });
        if (!pend.length) return Promise.resolve();
        var all = Promise.all(pend.map(function (i) { return new Promise(function (r) { i.addEventListener('load', r); i.addEventListener('error', r); }); }));
        return Promise.race([all, new Promise(function (r) { setTimeout(r, 8000); })]);
    }
    function cleanupPrint() {
        document.body.classList.remove('kd-printing');
        var r = document.getElementById('kd-print-root'); if (r) r.innerHTML = '';
    }
    function doPrint(t, scope) {
        var s = st(t), list = [];
        if (scope === 'all') list = s.list.slice();
        else if (scope === 'selected') list = s.list.filter(function (r) { return s.sel[r.id]; });
        else { var c = currentRec(t); if (!c.empty) list = [c.rec]; }
        if (!list.length) {
            note('Tidak ada kartu untuk dicetak', scope === 'selected' ? 'Centang dulu biodata yang ingin dicetak pada daftar.' : 'Tambahkan biodata terlebih dahulu.', 'info');
            return;
        }
        var cells = [], bk = back(t, s);
        list.forEach(function (r) {
            if (s.side !== 'back') cells.push(front(t, s, r));
            if (s.side === 'both' || s.side === 'back') cells.push(bk);
        });
        var html = '';
        for (var i = 0; i < cells.length; i += PER_PAGE) html += '<div class="kd-sheet">' + cells.slice(i, i + PER_PAGE).join('') + '</div>';
        var root = document.getElementById('kd-print-root');
        if (!root) { root = document.createElement('div'); root.id = 'kd-print-root'; document.body.appendChild(root); }
        root.innerHTML = html;
        fitCards(root);
        document.body.classList.add('kd-printing');
        Promise.all([waitImgs(root), preloadBg()].concat(Object.keys(TINT).map(function (k) { return TINT[k]; }))).then(function () { setTimeout(function () { window.print(); }, 80); });
    }
    window.addEventListener('afterprint', cleanupPrint);

    /* ---------- aksi (dipanggil dari HTML) ---------- */
    var kd = {
        live: function (t) { renderPreview(t); },
        renderPreview: function (t) { renderPreview(t); },
        photo: function (t, input) {
            var f = input.files && input.files[0]; if (!f) return;
            readPhoto(f, function (d) { if (!d) { note('Foto tidak dapat dibaca', 'Gunakan berkas gambar JPG atau PNG.', 'error'); return; } st(t).photo = d; refreshFormUi(t); renderPreview(t); });
        },
        removePhoto: function (t) { st(t).photo = ''; var pi = $(t, 'photo'); if (pi) pi.value = ''; refreshFormUi(t); renderPreview(t); },
        saveRec: function (t) {
            var T = TYPES[t], s = st(t), v = formVals(t), miss = [];
            Object.keys(v).forEach(function (k) { v[k] = String(v[k]).trim(); });
            T.req.forEach(function (k) { if (!v[k]) miss.push(T.fields.filter(function (f) { return f.k === k; })[0].l); });
            if (miss.length) { note('Data belum lengkap', 'Mohon isi: ' + miss.join(', ') + '.', 'warning'); return; }
            var dup = s.list.filter(function (r) { return r[T.idKey] === v[T.idKey] && r.id !== s.edit; })[0];
            if (dup) { note('Nomor ' + T.label + ' sudah terdaftar', 'Sudah ada atas nama ' + (dup.nama || '-') + '. Gunakan tombol Edit pada daftar bila ingin mengubahnya.', 'warning'); return; }
            var rec;
            if (s.edit) { rec = s.list.filter(function (r) { return r.id === s.edit; })[0]; }
            if (rec) { Object.keys(v).forEach(function (k) { rec[k] = v[k]; }); rec.photo = s.photo; }
            else { rec = { id: uid(), photo: s.photo }; Object.keys(v).forEach(function (k) { rec[k] = v[k]; }); s.list.push(rec); }
            s.active = rec.id; clearForm(t); save(t); renderList(t); renderPreview(t);
            toast('Biodata tersimpan');
        },
        cancelEdit: function (t) { clearForm(t); renderPreview(t); },
        resetForm: function (t) { clearForm(t); renderPreview(t); },
        edit: function (t, id) {
            var s = st(t), r = s.list.filter(function (x) { return x.id === id; })[0]; if (!r) return;
            TYPES[t].fields.forEach(function (f) { var e = $(t, 'f_' + f.k); if (e) e.value = r[f.k] || ''; });
            s.edit = id; s.photo = r.photo || ''; s.active = id;
            var pi = $(t, 'photo'); if (pi) pi.value = '';
            refreshFormUi(t); renderList(t); renderPreview(t);
            var fm = $(t, 'form'); if (fm && fm.scrollIntoView) fm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        },
        pick: function (t, id) { var s = st(t); clearForm(t); s.active = id; renderList(t); renderPreview(t); },
        del: function (t, id) {
            var s = st(t), r = s.list.filter(function (x) { return x.id === id; })[0]; if (!r) return;
            ask('Hapus biodata ini?', (r.nama || r[TYPES[t].idKey] || '') + ' akan dihapus dari daftar.', function () {
                s.list = s.list.filter(function (x) { return x.id !== id; }); delete s.sel[id];
                if (s.edit === id) clearForm(t);
                if (s.active === id) s.active = s.list.length ? s.list[0].id : null;
                save(t); renderList(t); renderPreview(t);
            });
        },
        delSelected: function (t) {
            var s = st(t), ids = s.list.filter(function (r) { return s.sel[r.id]; }).map(function (r) { return r.id; });
            if (!ids.length) { note('Belum ada yang dipilih', 'Centang biodata yang ingin dihapus.', 'info'); return; }
            ask('Hapus ' + ids.length + ' biodata terpilih?', 'Tindakan ini tidak dapat dibatalkan.', function () {
                s.list = s.list.filter(function (r) { return ids.indexOf(r.id) < 0; }); s.sel = {};
                if (ids.indexOf(s.edit) > -1) clearForm(t);
                if (ids.indexOf(s.active) > -1) s.active = s.list.length ? s.list[0].id : null;
                save(t); renderList(t); renderPreview(t);
            });
        },
        delAll: function (t) {
            var s = st(t); if (!s.list.length) { note('Daftar masih kosong', '', 'info'); return; }
            ask('Hapus SEMUA biodata ' + TYPES[t].label + '?', s.list.length + ' data akan dihapus permanen dari browser ini.', function () {
                s.list = []; s.sel = {}; s.active = null; clearForm(t); save(t); renderList(t); renderPreview(t);
            });
        },
        toggle: function (t, id, on) { var s = st(t); if (on) s.sel[id] = true; else delete s.sel[id]; renderList(t); },
        toggleAll: function (t, on) {
            var s = st(t), q = (s.q || '').toLowerCase();
            s.list.forEach(function (r) {
                var ok = !q || Object.keys(r).some(function (k) { return k !== 'photo' && k !== 'id' && String(r[k]).toLowerCase().indexOf(q) > -1; });
                if (ok) { if (on) s.sel[r.id] = true; else delete s.sel[r.id]; }
            });
            renderList(t);
        },
        search: function (t, v) { st(t).q = v || ''; renderList(t); },
        setColor: function (t, v) { var s = st(t); s.color = v; save(t); renderSettings(t); renderPreview(t); },
        setCustom: function (t, v) { var s = st(t); s.custom = v; save(t); renderPreview(t); },
        setMode: function (t, v) { var s = st(t); s.mode = v; save(t); renderPreview(t); },
        setSide: function (t, v) { var s = st(t); s.side = v; save(t); },
        setZoom: function (t, v) { var s = st(t); s.zoom = parseFloat(v) || 1; save(t); renderPreview(t); },
        print: function (t, scope) { doPrint(t, scope); },

        template: function (t) {
            if (typeof XLSX === 'undefined') { note('Pustaka Excel belum tersedia', 'Periksa koneksi internet lalu coba lagi.', 'error'); return; }
            var T = TYPES[t], heads = T.tpl.map(function (x) { return x[0]; }), ws = {}, rows = 200;
            T.tpl.forEach(function (x, c) {
                ws[XLSX.utils.encode_cell({ r: 0, c: c })] = { t: 's', v: x[0] };
                for (var r = 1; r <= rows; r++) {
                    var v = (r === 1 && x[1] === 'gender') ? 'Perempuan' : (r === 1 && x[1] === 'tanggal') ? 'YYYY-MM-DD' : '';
                    ws[XLSX.utils.encode_cell({ r: r, c: c })] = { t: 's', v: v, z: '@' };
                }
            });
            ws['!ref'] = 'A1:' + XLSX.utils.encode_cell({ r: rows, c: heads.length - 1 });
            ws['!cols'] = heads.map(function (h) { return { wch: Math.max(18, h.length + 4) }; });
            var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Template ' + T.label);
            XLSX.writeFile(wb, 'Template_Biodata_' + T.label + '.xlsx');
        },
        exportXlsx: function (t) {
            if (typeof XLSX === 'undefined') { note('Pustaka Excel belum tersedia', 'Periksa koneksi internet lalu coba lagi.', 'error'); return; }
            var T = TYPES[t], s = st(t);
            if (!s.list.length) { note('Tidak ada data untuk diekspor', '', 'info'); return; }
            var aoa = [T.tpl.map(function (x) { return x[0]; })].concat(s.list.map(function (r) { return T.tpl.map(function (x) { return r[x[1]] || ''; }); }));
            var ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = T.tpl.map(function (x) { return { wch: Math.max(18, x[0].length + 4) }; });
            var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Data ' + T.label);
            XLSX.writeFile(wb, 'Data_Biodata_' + T.label + '.xlsx');
        },
        importXlsx: function (t, input) {
            var file = input.files && input.files[0]; if (!file) return;
            if (typeof XLSX === 'undefined') { note('Pustaka Excel belum tersedia', 'Periksa koneksi internet lalu coba lagi.', 'error'); input.value = ''; return; }
            var T = TYPES[t], s = st(t), rd = new FileReader();
            rd.onload = function (e) {
                try {
                    var wb = XLSX.read(e.target.result, { type: 'array', cellDates: true });
                    var rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: true });
                    if (!rows.length) { note('File Excel tidak berisi data', 'Isi baris data setelah judul kolom.', 'warning'); return; }
                    var add = 0, upd = 0, skip = 0, withIbu = 0, firstId = null;
                    rows.forEach(function (row) {
                        var norm = {}; Object.keys(row).forEach(function (k) { norm[nk(k)] = row[k]; });
                        var rec = {};
                        T.fields.forEach(function (f) {
                            var al = T.alias[f.k] || [f.l], val = '';
                            for (var i = 0; i < al.length; i++) { var x = norm[nk(al[i])]; if (x !== undefined && x !== '') { val = x; break; } }
                            if (val === '' && f.k === 'ibu') { /* toleran: judul kolom apa pun yang memuat kata "ibu" */
                                Object.keys(norm).forEach(function (hk) { if (val === '' && /ibu/.test(hk) && norm[hk] !== undefined && norm[hk] !== '') val = norm[hk]; });
                            }
                            rec[f.k] = f.t === 'date' ? parseDate(val) : f.t === 'gender' ? normGender(val) : cellStr(val);
                        });
                        if (!rec.nama && !rec[T.idKey]) { skip++; return; }
                        var ex = rec[T.idKey] ? s.list.filter(function (r) { return r[T.idKey] === rec[T.idKey]; })[0] : null;
                        if (rec.ibu) withIbu++;
                        if (ex) { Object.keys(rec).forEach(function (k) { if (rec[k] !== '') ex[k] = rec[k]; }); upd++; if (!firstId) firstId = ex.id; }
                        else { rec.id = uid(); rec.photo = ''; s.list.push(rec); add++; if (!firstId) firstId = rec.id; }
                    });
                    if (firstId) s.active = firstId;
                    if (!s.active && s.list.length) s.active = s.list[0].id;
                    clearForm(t); /* agar pratinjau memakai data hasil impor, bukan isi formulir lama */
                    save(t); renderList(t); renderPreview(t);
                    var infoIbu = (t === 'nisn') ? (' Nama Ibu Kandung terbaca pada ' + withIbu + ' baris' + (withIbu === 0 ? ' (periksa judul kolom "Nama Ibu Kandung" pada file Excel).' : '.')) : '';
                    note('Impor selesai', add + ' biodata baru, ' + upd + ' diperbarui' + (skip ? ', ' + skip + ' baris kosong dilewati' : '') + '.' + infoIbu, (t === 'nisn' && withIbu === 0) ? 'warning' : 'success');
                } catch (err) { console.error(err); note('Gagal membaca file Excel', 'Pastikan memakai template yang sesuai.', 'error'); }
                finally { input.value = ''; }
            };
            rd.readAsArrayBuffer(file);
        },
        bulkPhoto: function (t, input) {
            var files = [].slice.call(input.files || []); if (!files.length) return;
            var T = TYPES[t], s = st(t), ok = 0, miss = [], p = Promise.resolve();
            files.forEach(function (f) {
                p = p.then(function () {
                    return new Promise(function (res) {
                        var base = nk(f.name.replace(/\.[^.]+$/, ''));
                        var rec = s.list.filter(function (r) { return nk(r[T.idKey] || '') === base || (t === 'nrg' && nk(r.nuptk || '') === base); })[0];
                        if (!rec) { miss.push(f.name); res(); return; }
                        readPhoto(f, function (d) { if (d) { rec.photo = d; ok++; } else miss.push(f.name); res(); });
                    });
                });
            });
            p.then(function () {
                input.value = ''; save(t); renderList(t); renderPreview(t);
                note('Unggah foto massal selesai', ok + ' foto cocok' + (miss.length ? '. Tidak cocok: ' + miss.slice(0, 8).join(', ') + (miss.length > 8 ? ', ...' : '') : '.'), miss.length ? 'warning' : 'success');
            });
        }
    };
    window.kd = kd;

    window.kdInit = function (t) {
        if (!TYPES[t]) return;
        injectBg(); preloadBg();
        if (!BUILT[t]) { buildPage(t); BUILT[t] = true; }
        load(t); renderAll(t);
    };
})();

