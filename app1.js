
    (function() {
        'use strict';

        var sessionToken = localStorage.getItem('sessionToken') || null;
        var currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
        var activePage = localStorage.getItem('activePage') || 'dashboard';
        var modeKartu = localStorage.getItem('modeKartu') || 'foto';
        var TUTWURI = 'https://iili.io/oKUtMMB.md.png';
        function tw() { try { return localStorage.getItem('tutwuriData') || TUTWURI; } catch (e) { return TUTWURI; } }
        function fixTutWuri(u) { return (!u || /Logo_Tut_Wuri_Handayani/i.test(u) || u === TUTWURI) ? tw() : u; }
        (function cacheTutWuri() {
            try { if (localStorage.getItem('tutwuriData')) return; } catch (e) { return; }
            fetch(TUTWURI, { mode: 'cors' }).then(function(r) { return r.blob(); }).then(function(b) {
                var fr = new FileReader();
                fr.onload = function() { try { if (String(fr.result).indexOf('data:image') === 0) localStorage.setItem('tutwuriData', fr.result); } catch (e) {} };
                fr.readAsDataURL(b);
            }).catch(function() {});
        })();
        var kartuKelas = localStorage.getItem('kartuKelas') || 'all';
        var VALID_TEMAS = ['royal-blue-gold','emerald-fresh','black-gold-luxury','geometric-blue','botanical-green','purple-elegance','rose-gold-blush','teal-coral','crimson-maroon','sunset-peach','lavender-mint','mocha-champagne','desain-imut','desain-imut-2'];
        var savedTema = localStorage.getItem('kartuTema');
        var kartuTema = VALID_TEMAS.indexOf(savedTema) !== -1 ? savedTema : 'royal-blue-gold';
        var modeJadwal = localStorage.getItem('modeJadwal') || 'dengan_jadwal';

        // Link logo presisi 
        const LOGO_L_PRESISI = "https://iili.io/oKG0wF4.md.png"; 
        const LOGO_R_PRESISI = "https://iili.io/oKGMU5Q.png"; 

        var dbSekolah = {};
        var dbSiswa = [];
        var dbJadwal = [];
        var jadwalKelasAktif = 'pagi';
        var kartuJadwalKelas = localStorage.getItem('kartuJadwalKelas') || 'pagi';
        var isSekolahLoaded = false;
        var isSiswaLoaded = false;
        var isJadwalLoaded = false;
        
        // State Khusus Untuk Menu Cetak No Meja (Presisi)
        var dbSiswaPresisi = [];

        /* DATA SK & PANITIA */
        var dbSK = {};
        var dbPanitia = [];
        var isSKLoaded = false;

        var mockSekolah = {
            instansi: "PEMERINTAH KABUPATEN BEKASI",
            dinas: "DINAS PENDIDIKAN",
            nama: "SDN MUARA BAKTI 01",
            kecamatan: "",
            alamat: "Jl. Bayangkara Rt. 12/07 Ds. Muara Bakti",
            kegiatan: "PENILAIAN AKHIR TAHUN 2025/2026",
            tempat_tgl_ttd: "Bekasi, 09 Mei 2022",
            nama_kepsek: "ROHIMAN SUPRIYADI",
            nip_kepsek: "112222222222222222",
            logo: "https://iili.io/oKUtMMB.md.png",
            stempel: "",
            ttd: "",
            judul1: "KARTU PESERTA",
            judul2: "PENILAIAN AKHIR TAHUN",
            judul3: "TAHUN PELAJARAN 2025 / 2023"
        };

        var mockSiswa = [
            { id: 1, no_peserta: "2602126401", nisn: "3130369278", nama: "Aditia Ramadan", jk: "L", tempat_lahir: "Bekasi", tgl_lahir: "11/07/2013", kelas: "6", foto: "" }
        ];
        var mockJadwal = [
            { id: 1, kelas: "pagi", hari: "Senin,", tahun: "08-06-2026", pukul: "07.30 - 09.00", mapel: "PABP" },
            { id: 2, kelas: "pagi", hari: "", tahun: "", pukul: "09.30 - 11.00", mapel: "PPKN" }
        ];
        
        var mockSK = {
            instansi: "PEMERINTAH KABUPATEN BEKASI",
            dinas: "DINAS PENDIDIKAN",
            sekolah: "SD NEGERI MUARA BAKTI 01",
            kecamatan: "KECAMATAN BABELAN",
            alamat: "Jl. Bayangkara RT. 12/07 Ds. Muara Bakti",
            email: "Email : sdnmuarabakti1@gmail.com",
            logo: "https://iili.io/oKGMU5Q.png",
            nomor: "421.2/001/SD.MB.01/2026",
            tempat_tgl: "Babelan, 15 November 2026",
            nama_kepsek: "ROHIMAN SUPRIYADI, S.Pd",
            nip_kepsek: "19800101 200501 1 001"
        };
        var mockPanitia = [
            { id: 1, nama: "Rohiman Supriyadi, S.Pd", nip: "19800101 200501 1 001", jabatan_dinas: "Kepala Sekolah", jabatan_panitia: "Penanggung Jawab" },
            { id: 2, nama: "Budi Santoso, S.Pd", nip: "19820202 200604 1 002", jabatan_dinas: "Wakasek Kurikulum", jabatan_panitia: "Ketua" },
            { id: 3, nama: "Siti Aminah, S.Pd", nip: "19850303 200705 2 003", jabatan_dinas: "Guru", jabatan_panitia: "Sekretaris" }
        ];

        function escapeHTML(str) {
            if (!str && str !== 0) return '';
            return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        }

        /* ===== KEAMANAN: validasi sumber gambar, QR lokal, sesi, pembatasan login ===== */
        function safeImg(u) {
            u = String(u || '').trim();
            if (/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+\/=]+$/.test(u)) return u;
            if (/^https:\/\/[^\s"'<>]+$/.test(u)) return u;
            return '';
        }
        function qrLocal(text) {
            try { var q = qrcode(0, 'L'); q.addData(String(text)); q.make(); return q.createDataURL(4, 0); } catch (e) { return ''; }
        }
        var SESSION_MAX_MS = 8 * 60 * 60 * 1000, IDLE_MAX_MS = 30 * 60 * 1000, LOGIN_MAX_FAIL = 5, LOGIN_LOCK_MS = 5 * 60 * 1000;
        function isLocalDemo() { return location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); }
        function loginLockLeft() {
            try { var u = parseInt(sessionStorage.getItem('lg_lock') || '0', 10); return Math.max(0, u - Date.now()); } catch (e) { return 0; }
        }
        function loginFailed() {
            try {
                var n = parseInt(sessionStorage.getItem('lg_fail') || '0', 10) + 1;
                if (n >= LOGIN_MAX_FAIL) { sessionStorage.setItem('lg_lock', String(Date.now() + LOGIN_LOCK_MS)); n = 0; }
                sessionStorage.setItem('lg_fail', String(n));
            } catch (e) {}
        }
        function loginOk() { try { sessionStorage.removeItem('lg_fail'); sessionStorage.removeItem('lg_lock'); } catch (e) {} }
        function markSession() { try { var n = Date.now(); localStorage.setItem('sessionStart', String(n)); localStorage.setItem('lastActive', String(n)); } catch (e) {} }
        function sessionExpired() {
            try {
                var now = Date.now(), st = parseInt(localStorage.getItem('sessionStart') || '0', 10), la = parseInt(localStorage.getItem('lastActive') || '0', 10);
                if (!st || !la) return true;
                return (now - st > SESSION_MAX_MS) || (now - la > IDLE_MAX_MS);
            } catch (e) { return true; }
        }

        function gasRun(funcName) {
            var args = Array.prototype.slice.call(arguments, 1);
            return new Promise(function(resolve, reject) {
                var runner = google.script.run
                    .withSuccessHandler(function(res) { resolve(res); })
                    .withFailureHandler(function(err) { reject(err); });
                runner[funcName].apply(runner, args);
            });
        }

        function showFullPageLoading(msg) {
            var loader = document.getElementById('fullPageLoader');
            if (!loader) return;
            if (msg) { var p = loader.querySelector('p'); if (p) p.innerText = msg; }
            loader.style.display = 'flex';
        }

        function hideFullPageLoading() {
            var loader = document.getElementById('fullPageLoader');
            if (loader) loader.style.display = 'none';
        }

        function showSectionLoading(containerId) {
            var container = document.getElementById(containerId);
            if (!container) return;
            container.innerHTML = '<div class="text-center p-5"><div class="spinner-border text-primary"></div></div>';
        }

        function handleSessionExpired(res) {
            if (res && res.sessionExpired) {
                window.logout();
                Swal.fire('Session Expired', 'Silakan login ulang.', 'warning');
                return true;
            }
            return false;
        }

        /* ===== Akun mandiri (tanpa server): hash PBKDF2-SHA256 + garam acak, tersimpan di browser ===== */
        function b64enc(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))); }
        function b64dec(s) { return Uint8Array.from(atob(s), function(c) { return c.charCodeAt(0); }); }
        function hashPw(pw, salt, iter) {
            if (!window.crypto || !crypto.subtle) return Promise.reject(new Error('no-crypto'));
            return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']).then(function(k) {
                return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, k, 256);
            }).then(b64enc);
        }
        function localLogin(u, p) {
            /* Akun bawaan: username "admin", password "bismillah" */
            try { localStorage.removeItem('localCred'); } catch (e) {}
            return Promise.resolve({ ok: (u === 'admin' && p === 'bismillah') });
        }
        function forceSetupLocalAccount() {
            if (!window.crypto || !crypto.subtle) { Swal.fire('Peringatan', 'Browser ini tidak mendukung penyimpanan password aman. Gunakan browser terbaru.', 'warning'); return; }
            Swal.fire({
                title: 'Buat akun admin Anda',
                html: '<p class="small text-muted mb-2">Password bawaan harus diganti sebelum aplikasi dipakai.</p>' +
                    '<input id="np_u" class="swal2-input" placeholder="Username baru" autocomplete="username" maxlength="60">' +
                    '<input id="np_p" type="password" class="swal2-input" placeholder="Password baru (min. 8 karakter)" autocomplete="new-password" maxlength="128">' +
                    '<input id="np_p2" type="password" class="swal2-input" placeholder="Ulangi password" autocomplete="new-password" maxlength="128">',
                allowOutsideClick: false, allowEscapeKey: false, confirmButtonText: 'Simpan Akun',
                preConfirm: function() {
                    var u = document.getElementById('np_u').value.trim(), p1 = document.getElementById('np_p').value, p2 = document.getElementById('np_p2').value;
                    if (!/^[A-Za-z0-9._-]{3,60}$/.test(u)) return Swal.showValidationMessage('Username 3-60 karakter (huruf, angka, titik, strip).');
                    if (p1.length < 8) return Swal.showValidationMessage('Password minimal 8 karakter.');
                    if (p1 === 'bismillah' || p1.toLowerCase() === u.toLowerCase()) return Swal.showValidationMessage('Password terlalu mudah ditebak.');
                    if (p1 !== p2) return Swal.showValidationMessage('Ulangi password tidak sama.');
                    var salt = crypto.getRandomValues(new Uint8Array(16)), iter = 150000;
                    return hashPw(p1, salt, iter).then(function(h) { return { u: u, s: b64enc(salt), i: iter, h: h }; });
                }
            }).then(function(r) {
                if (!r.isConfirmed || !r.value) return forceSetupLocalAccount();
                localStorage.setItem('localCred', JSON.stringify(r.value));
                currentUser = { username: r.value.u, fullname: 'Tukang Input Data', role: 'Admin' };
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                Swal.fire('Akun tersimpan', 'Gunakan username dan password baru saat login berikutnya.', 'success');
            });
        }

        window.handleLogin = function() {
            var u = document.getElementById('username').value.trim();
            var p = document.getElementById('password').value.trim();
            if (!u || !p) return Swal.fire('Oops', 'Masukkan username & password', 'warning');
            var lockLeft = loginLockLeft();
            if (lockLeft > 0) return Swal.fire('Terlalu banyak percobaan', 'Login dikunci sementara. Coba lagi dalam ' + Math.ceil(lockLeft / 60000) + ' menit.', 'warning');

            showFullPageLoading('Logging in...');
            if (typeof google === 'undefined') {
                /* Mode mandiri (GitHub Pages / tanpa Google Apps Script): akun disimpan sebagai hash PBKDF2 di browser */
                localLogin(u, p).then(function(r) {
                    hideFullPageLoading();
                    if (!r.ok) { loginFailed(); return Swal.fire('Error', 'Username/Password salah', 'error'); }
                    loginOk(); markSession();
                    sessionToken = 'local-' + Date.now().toString(36) + Math.random().toString(36).slice(2);
                    currentUser = { username: u, fullname: 'Tukang Input Data', role: 'Admin' };
                    localStorage.setItem('sessionToken', sessionToken);
                    localStorage.setItem('currentUser', JSON.stringify(currentUser));
                    checkLoginState();
                }).catch(function() { hideFullPageLoading(); Swal.fire('Error', 'Gagal memproses login di browser ini.', 'error'); });
            } else {
                gasRun('loginUser', u, p).then(function(res) {
                    hideFullPageLoading();
                    if (res && res.success) {
                        loginOk(); markSession();
                        sessionToken = res.token;
                        currentUser = res.user;
                        localStorage.setItem('sessionToken', sessionToken);
                        localStorage.setItem('currentUser', JSON.stringify(currentUser));
                        checkLoginState();
                    } else {
                        loginFailed();
                        Swal.fire('Login Gagal', (res && res.message) || 'Username/Password salah', 'error');
                    }
                }).catch(function(err) {
                    hideFullPageLoading();
                    Swal.fire('Error', 'Tidak dapat terhubung ke server. Coba lagi.', 'error');
                });
            }
        };

        window.logout = function() {
            if (typeof google !== 'undefined' && sessionToken) {
                google.script.run.destroySession(sessionToken);
            }
            sessionToken = null; currentUser = null;
            localStorage.removeItem('sessionToken');
            localStorage.removeItem('currentUser'); localStorage.removeItem('sessionStart'); localStorage.removeItem('lastActive');
            if (typeof google !== 'undefined') { ['dbSekolah','dbSiswa','dbJadwal','dbSK','dbPanitia','db_murid_presisi'].forEach(function(k) { try { localStorage.removeItem(k); } catch (e) {} }); }
            dbSekolah = {}; dbSiswa = []; dbJadwal = []; dbSK = {}; dbPanitia = [];
            isSekolahLoaded = false; isSiswaLoaded = false; isJadwalLoaded = false; isSKLoaded = false;
            activePage = 'dashboard';
            localStorage.setItem('activePage', activePage);
            checkLoginState();
        };

        function checkLoginState() {
            var loginPage = document.getElementById('loginPage');
            var mainApp = document.getElementById('mainApp');
            if (sessionToken && currentUser) {
                loginPage.classList.add('d-none');
                mainApp.classList.remove('d-none');
                var visibleName = (currentUser.fullname || 'User').toString();
                var isSuperAdminName = visibleName.trim().toLowerCase() === 'super admin';
                if (isSuperAdminName) visibleName = 'Tukang Input Data';
                document.getElementById('displayUser').innerText = visibleName;
                var visibleRole = (currentUser.role || 'Role').toString();
                if (visibleRole.trim().toLowerCase() === 'super admin') visibleRole = isSuperAdminName ? 'Admin' : 'Tukang Input Data';
                document.getElementById('displayRole').innerText = visibleRole;
                window.showPage(activePage);
            } else {
                mainApp.classList.add('d-none');
                loginPage.classList.remove('d-none');
                document.getElementById('password').value = '';
            }
        }

        window.showPage = function(pageName, navEl) {
            if (!sessionToken || !currentUser) { window.logout(); return; }
            if (pageName === 'cetak-identitas') pageName = 'kartu-nisn';
            activePage = pageName;
            localStorage.setItem('activePage', activePage);

            var titles = { 'panitia':'Data Panitia', 'cetak-ba':'Cetak Berita Acara', 'cetak-hadir-panitia':'Cetak Daftar Hadir Panitia', 'cetak-pos':'Cetak POS Kegiatan', 'kartu-nisn':'Cetak Kartu NISN', 'kartu-nuptk':'Cetak Kartu NUPTK', 'kartu-nrg':'Cetak Kartu NRG', 'cetak-panitia':'Cetak ID Card Panitia', 'cetak-denah':'Cetak Denah', 'cetak-ljk':'Cetak LJK', 'dashboard':'Dashboard', 'sekolah':'Data Sekolah', 'siswa':'Data Siswa', 'jadwal':'Jadwal Ujian', 'cetak':'Cetak Kartu Ujian', 'cetak-presisi':'Cetak No Meja', 'sk':'Data Kepanitiaan SK', 'cetak-sk':'Cetak SK Panitia' };
            document.getElementById('pageTitle').innerText = titles[pageName];
            var subs = { 'panitia':'Daftar susunan panitia, impor Excel, dan pengawas otomatis', 'cetak-ba':'Berita acara pelaksanaan, otomatis sesuai jenis kegiatan (F4)', 'cetak-hadir-panitia':'Daftar hadir panitia dari Data SK (F4)', 'cetak-pos':'Prosedur Operasional Standar kegiatan, unduh Word F4 (judul & redaksi otomatis)', 'kartu-nisn':'Biodata, pratinjau, dan cetak kartu NISN (8,56 x 5,4 cm)', 'kartu-nuptk':'Biodata, pratinjau, dan cetak kartu NUPTK (8,56 x 5,4 cm)', 'kartu-nrg':'Biodata, pratinjau, dan cetak kartu NRG (8,56 x 5,4 cm)', 'cetak-panitia':'Kartu panitia ukuran 10,5 x 8,5 cm (muat cardcase mika)', 'cetak-denah':'Album foto dan denah tempat duduk (F4)', 'cetak-ljk':'Lembar jawaban komputer siap cetak A4', 'dashboard':'Ringkasan data kartu ujian & SK', 'sekolah':'Kop, judul kartu, dan tanda tangan', 'siswa':'Kelola peserta dan foto', 'jadwal':'Atur mata pelajaran dan waktu ujian', 'cetak':'Pratinjau dan cetak ke PDF', 'cetak-presisi':'Pratinjau Nomor Meja F4','sk':'Pengaturan Kop, Identitas, dan Daftar Panitia', 'cetak-sk':'Pratinjau Surat Keputusan ke PDF' };
            var subEl = document.getElementById('pageSub'); if (subEl) subEl.innerText = subs[pageName] || '';

            document.querySelectorAll('.nav-item-custom').forEach(function(n) { n.classList.remove('active'); });
            if (navEl) navEl.classList.add('active');
            else {
                var links = document.querySelectorAll('.nav-item-custom');
                for(var i=0; i<links.length; i++){ if(links[i].getAttribute('onclick').indexOf("'" + pageName + "'") > -1) { links[i].classList.add('active'); break; } }
            }

            if (window.syncNavGroups) window.syncNavGroups();
            document.querySelectorAll('.page-section').forEach(function(p) { p.classList.add('d-none'); });
            document.getElementById('page-' + pageName).classList.remove('d-none');

            loadPageData(pageName);
        };

        function loadPageData(pageName) {
            if (!sessionToken) return;
            if (pageName === 'dashboard') renderDashboard();
            else if (pageName === 'cetak-ljk') renderLJK();
            else if (pageName === 'cetak-denah') { dnInit(); if (window.dnJadwalRefresh) window.dnJadwalRefresh(); if (window.dnSwitch) window.dnSwitch('main'); if (window.dnPanitiaSync) window.dnPanitiaSync(); if (window.dnKelasRefresh) window.dnKelasRefresh(); }
            else if (pageName === 'cetak-panitia') kpInit();
            else if (pageName === 'cetak-ba') baInit();
            else if (pageName === 'cetak-hadir-panitia') hpInit();
            else if (pageName === 'cetak-pos') posInit();
            else if (pageName.indexOf('kartu-') === 0) { if (window.kdInit) window.kdInit(pageName.slice(6)); }
            else if (pageName === 'sekolah') { if (!isSekolahLoaded) fetchSekolah(); else renderSekolah(); }
            else if (pageName === 'siswa') { if (!isSiswaLoaded) fetchSiswa(); else renderSiswa(); }
            else if (pageName === 'jadwal') { if (!isJadwalLoaded) fetchJadwal(); else renderJadwal(); }
            else if (pageName === 'sk' || pageName === 'panitia') { if (!isSKLoaded) fetchSKData(); else renderSKPage(); }
            else if (pageName === 'cetak') {
                showSectionLoading('cetakContainer');
                if (typeof google === 'undefined') {
                    setTimeout(function() {
                        dbSekolah = JSON.parse(localStorage.getItem('dbSekolah')) || (isSekolahLoaded ? dbSekolah : mockSekolah); isSekolahLoaded = true;
                        dbSiswa = JSON.parse(localStorage.getItem('dbSiswa')) || (isSiswaLoaded ? dbSiswa : mockSiswa); isSiswaLoaded = true;
                        dbJadwal = JSON.parse(localStorage.getItem('dbJadwal')) || (isJadwalLoaded ? dbJadwal : mockJadwal); isJadwalLoaded = true;
                        try { if (!dbSK || !Object.keys(dbSK).length) dbSK = JSON.parse(localStorage.getItem('dbSK')) || {}; } catch (e) {}
                        renderCetak();
                    }, 500);
                } else {
                    gasRun('getPrintData', sessionToken).then(function(res) {
                        if (handleSessionExpired(res)) return;
                        if (res.success) {
                            dbSekolah = res.sekolah || {}; dbSiswa = res.siswa || []; dbJadwal = res.jadwal || []; applyJadwalKelasMetadata();
                            isSekolahLoaded = true; isSiswaLoaded = true; isJadwalLoaded = true;
                            renderCetak();
                        }
                    });
                }
            } else if (pageName === 'cetak-presisi') {
                 showSectionLoading('preview-container');
                 
                 // Restore Config Presisi
                 ['schoolNamePresisi', 'examTitlePresisi', 'yearNamePresisi', 'filterKelasPresisi'].forEach(id => {
                    const val = localStorage.getItem('cfg_' + id);
                    if (val !== null && val !== undefined) {
                        let el = document.getElementById(id);
                        if(el) el.value = val;
                    }
                 });
                 var savedNumberColor = localStorage.getItem('cfg_warnaNomorPresisi') || '#0b5f66';
                 var numberColorPresets = ['#0b5f66','#0b3c8c','#0b5d3b','#8f1d2c','#4b2a8f','#b34700','#1b2540','#111111'];
                 if (document.getElementById('warnaNomorPresisi')) document.getElementById('warnaNomorPresisi').value = numberColorPresets.includes(savedNumberColor) ? savedNumberColor : '#0b5f66';
                 if (document.getElementById('warnaCustomPresisi')) { document.getElementById('warnaCustomPresisi').value = savedNumberColor; document.getElementById('warnaCustomPresisi').dataset.active = numberColorPresets.includes(savedNumberColor) ? 'preset' : 'custom'; }
                 var savedSeatDesign=localStorage.getItem('cfg_desainNoMejaPresisi')||'teal'; if(document.getElementById('desainNoMejaPresisi')) document.getElementById('desainNoMejaPresisi').value=savedSeatDesign; if(savedSeatDesign==='custom' && document.getElementById('warnaCustomPresisi')) document.getElementById('warnaCustomPresisi').dataset.active='custom';
                 
                 let localDbPresisi = localStorage.getItem('db_murid_presisi');
                 if(localDbPresisi) {
                     dbSiswaPresisi = JSON.parse(localDbPresisi);
                 }
                 
                 setTimeout(function() {
                     renderCetakPresisi();
                 }, 500);

            } else if (pageName === 'cetak-sk') {
                showSectionLoading('cetakSKContainer');
                if (typeof google === 'undefined') {
                    setTimeout(function() {
                        if (!isSKLoaded) { 
                            dbSK = JSON.parse(localStorage.getItem('dbSK')) || mockSK; 
                            dbPanitia = JSON.parse(localStorage.getItem('dbPanitia')) || mockPanitia; 
                            isSKLoaded = true; 
                        }
                        renderCetakSK();
                    }, 500);
                } else {
                    gasRun('getSKData', sessionToken).then(function(res) {
                        if (res.success) {
                            dbSK = res.sk || {}; dbPanitia = res.panitia || [];
                            isSKLoaded = true; renderCetakSK();
                        }
                    });
                }
            }
        }

        function fetchSekolah() {
            showSectionLoading('sekolahContainer');
            if (typeof google === 'undefined') {
                setTimeout(function() {
                    dbSekolah = JSON.parse(localStorage.getItem('dbSekolah')) || mockSekolah;
                    isSekolahLoaded = true; renderSekolah();
                }, 500);
            } else {
                gasRun('getSekolah', sessionToken).then(function(res) {
                    if (handleSessionExpired(res)) return;
                    if (res.success) { dbSekolah = res.data || {}; isSekolahLoaded = true; renderSekolah(); }
                });
            }
        }

        function fetchSiswa(silent) {
            if(!silent) showSectionLoading('siswaContainer');
            if (typeof google === 'undefined') {
                setTimeout(function() {
                    dbSiswa = JSON.parse(localStorage.getItem('dbSiswa')) || mockSiswa;
                    isSiswaLoaded = true; renderSiswa();
                }, 500);
            } else {
                gasRun('getSiswa', sessionToken).then(function(res) {
                    if (handleSessionExpired(res)) return;
                    if (res.success) { dbSiswa = res.data || []; isSiswaLoaded = true; renderSiswa(); }
                });
            }
        }

        function fetchJadwal(silent) {
            if(!silent) showSectionLoading('jadwalContainer');
            if (typeof google === 'undefined') {
                setTimeout(function() {
                    dbJadwal = JSON.parse(localStorage.getItem('dbJadwal')) || mockJadwal; applyJadwalKelasMetadata();
                    isJadwalLoaded = true; renderJadwal();
                }, 500);
            } else {
                gasRun('getJadwal', sessionToken).then(function(res) {
                    if (handleSessionExpired(res)) return;
                    if (res.success) { dbJadwal = res.data || []; applyJadwalKelasMetadata(); isJadwalLoaded = true; renderJadwal(); }
                });
            }
        }
        
        function fetchSKData() {
            if (typeof google === 'undefined') {
                setTimeout(function() {
                    dbSK = JSON.parse(localStorage.getItem('dbSK')) || mockSK;
                    dbPanitia = JSON.parse(localStorage.getItem('dbPanitia')) || mockPanitia;
                    isSKLoaded = true; renderSKPage();
                }, 500);
            } else {
                isSKLoaded = true; renderSKPage(); 
            }
        }

        function renderSekolah() {
            var s = dbSekolah;
            var html = '<form onsubmit="event.preventDefault(); saveSekolah();">' +
                '<h5 class="mb-3 text-primary border-bottom pb-2">Informasi Kop & Stempel (Untuk Kartu Ujian)</h5>' +
                '<div class="row"><div class="col-md-6 mb-3"><label class="small text-muted">Instansi (KOP Baris 1)</label><input type="text" id="kInstansi" class="form-control" value="'+escapeHTML(s.instansi)+'" required></div>' +
                '<div class="col-md-6 mb-3"><label class="small text-muted">Dinas Pendidikan (KOP Baris 2)</label><input type="text" id="kDinas" class="form-control" value="'+escapeHTML(s.dinas)+'"></div></div>' +
                '<div class="row"><div class="col-md-6 mb-3"><label class="small text-muted">Nama Sekolah (KOP Baris 3)</label><input type="text" id="kNama" class="form-control" value="'+escapeHTML(s.nama)+'" required></div>' +
                '<div class="col-md-6 mb-3"><label class="small text-muted">Kecamatan (KOP Baris 4)</label><input type="text" id="kKecamatan" class="form-control" value="'+escapeHTML(s.kecamatan)+'"></div></div>' +
                '<div class="mb-3"><label class="small text-muted">Alamat & Kontak (KOP Baris 5)</label><textarea id="kAlamat" class="form-control" rows="2" required>'+escapeHTML(s.alamat)+'</textarea></div>' +

                '<h5 class="mb-3 text-primary border-bottom pb-2 mt-4">Judul Kartu Ujian (Tengah)</h5>' +
                '<div class="row">' +
                    '<div class="col-md-4 mb-3"><label class="small text-muted">Judul Baris 1</label><input type="text" id="kJudul1" class="form-control" value="'+escapeHTML(s.judul1 || '')+'"></div>' +
                    '<div class="col-md-4 mb-3"><label class="small text-muted">Judul Baris 2</label><input type="text" id="kJudul2" class="form-control" value="'+escapeHTML(s.judul2 || s.kegiatan || '')+'"></div>' +
                    '<div class="col-md-4 mb-3"><label class="small text-muted">Judul Baris 3</label><input type="text" id="kJudul3" class="form-control" value="'+escapeHTML(s.judul3 || '')+'"></div>' +
                '</div>' +

                '<div class="row"><div class="col-md-12 mb-3"><label class="small text-muted">Tahun Pelajaran (otomatis mengisi baris 3 judul kartu, cth: 2026/2027)</label><input type="text" id="kTahun" class="form-control" placeholder="Cth: 2026/2027" value="'+escapeHTML(s.tahun_pelajaran || ((String(s.judul3||'').match(/\d{4}\s*\/\s*\d{4}/)||[''])[0].replace(/\s+/g,'')))+'"></div></div>' +
                '<h5 class="mb-3 text-primary border-bottom pb-2 mt-4">Informasi Tanda Tangan</h5>' +
                '<div class="row"><div class="col-md-4 mb-3"><label class="small text-muted">Tempat, Tgl TTD</label><input type="text" id="kTTDText" class="form-control" value="'+escapeHTML(s.tempat_tgl_ttd)+'"></div>' +
                '<div class="col-md-4 mb-3"><label class="small text-muted">Nama Kepala Sekolah</label><input type="text" id="kKepsek" class="form-control" value="'+escapeHTML(s.nama_kepsek)+'"></div>' +
                '<div class="col-md-4 mb-3"><label class="small text-muted">NIP Kepala Sekolah</label><input type="text" id="kNip" class="form-control" value="'+escapeHTML(s.nip_kepsek)+'"></div></div>' +

                '<div class="row mt-3 border-top pt-3">' +
                    '<div class="col-md-4 mb-4"><label class="small text-muted fw-bold">Upload Logo</label><input type="file" class="form-control form-control-sm mb-2" onchange="handleImageUpload(this, \'kLogo\', \'previewLogo\')"><input type="hidden" id="kLogo" value="'+escapeHTML(s.logo)+'"><img id="previewLogo" src="'+escapeHTML(s.logo)+'" style="max-height:60px;"></div>' +
                    '<div class="col-md-4 mb-4"><label class="small text-muted fw-bold">Upload Stempel</label><input type="file" class="form-control form-control-sm mb-2" onchange="handleImageUpload(this, \'kStempel\', \'previewStempel\')"><input type="hidden" id="kStempel" value="'+escapeHTML(s.stempel)+'"><img id="previewStempel" src="'+escapeHTML(s.stempel)+'" style="max-height:60px;"></div>' +
                    '<div class="col-md-4 mb-4"><label class="small text-muted fw-bold">Upload TTD</label><input type="file" class="form-control form-control-sm mb-2" onchange="handleImageUpload(this, \'kTTD\', \'previewTTD\')"><input type="hidden" id="kTTD" value="'+escapeHTML(s.ttd)+'"><img id="previewTTD" src="'+escapeHTML(s.ttd)+'" style="max-height:60px;"></div>' +
                '</div>' +
                '<button type="submit" class="btn btn-primary px-4"><i class="fa-solid fa-save"></i> Simpan Data Sekolah</button></form>';
            document.getElementById('sekolahContainer').innerHTML = html;
        }

        window.handleImageUpload = function(input, targetId, previewId) {
            if (input.files && input.files[0]) {
                var reader = new FileReader();
                reader.onload = function(e) {
                    document.getElementById(targetId).value = e.target.result;
                    document.getElementById(previewId).src = e.target.result;
                };
                reader.readAsDataURL(input.files[0]);
            }
        };

        function renderSiswa() {
            var c = document.getElementById('siswaContainer');
            if(dbSiswa.length === 0) { c.innerHTML = '<div class="text-center py-4 text-muted">Belum ada data siswa</div>'; return; }

            var html = '<table class="table table-hover align-middle table-sm"><thead class="table-light"><tr>' +
                '<th>Foto</th><th>No. Peserta</th><th>NISN</th><th>Nama Peserta</th><th>JK</th><th>Tempat Lahir</th><th>Tgl Lahir</th><th>Kelas</th><th class="text-end">Aksi</th>' +
                '</tr></thead><tbody>';
            dbSiswa.forEach(function(item) {
                var fotoStr = item.foto ? '<img src="'+escapeHTML(item.foto)+'" style="width:30px; height:40px; object-fit:cover;">' : '<i class="fas fa-user-circle fa-2x text-light"></i>';
                html += '<tr>' +
                    '<td>'+fotoStr+'</td>' +
                    '<td>'+escapeHTML(item.no_peserta || '')+'</td>' +
                    '<td>'+escapeHTML(item.nisn)+'</td>' +
                    '<td>'+escapeHTML(item.nama)+'</td>' +
                    '<td>'+escapeHTML(item.jk || '')+'</td>' +
                    '<td>'+escapeHTML(item.tempat_lahir || '')+'</td>' +
                    '<td>'+escapeHTML(item.tgl_lahir || '')+'</td>' +
                    '<td>'+escapeHTML(item.kelas)+'</td>' +
                    '<td class="text-end">' +
                        '<button class="btn btn-sm btn-light border me-1" onclick="editSiswa('+item.id+')"><i class="fa-solid fa-pen"></i></button>' +
                        '<button class="btn btn-sm btn-light border text-danger" onclick="hapusSiswa('+item.id+')"><i class="fa-solid fa-trash"></i></button>' +
                    '</td></tr>';
            });
            html += '</tbody></table>';
            c.innerHTML = html;
        }

        window.setKelasJadwal = function(kelas) {
            jadwalKelasAktif = kelas === 'siang' ? 'siang' : 'pagi';
            renderJadwal();
        };
        function renderJadwal() {
            var c = document.getElementById('jadwalContainer');
            var pagi = document.getElementById('btnJadwalPagi'), siang = document.getElementById('btnJadwalSiang');
            if (pagi) pagi.classList.toggle('active', jadwalKelasAktif === 'pagi');
            if (siang) siang.classList.toggle('active', jadwalKelasAktif === 'siang');
            var label = document.getElementById('jadwalKelasLabel');
            var count = document.getElementById('jadwalKelasCount');
            if (label) label.textContent = 'Jadwal Kelas ' + (jadwalKelasAktif === 'pagi' ? 'Pagi' : 'Siang');
            var filtered = dbJadwal.filter(function(item) { return (item.kelas || 'pagi') === jadwalKelasAktif; });
            if (count) count.textContent = filtered.length + ' jadwal';
            if (!filtered.length) { c.innerHTML = '<div class="text-center py-4 text-muted"><i class="fa-regular fa-calendar-plus fa-2x mb-2"></i><br>Belum ada jadwal untuk kelas ' + (jadwalKelasAktif === 'pagi' ? 'Pagi' : 'Siang') + '.<br><small>Gunakan tombol Tambah Jadwal untuk mengisi jadwal kelas ini.</small></div>'; return; }
            var html = '<table class="table table-hover align-middle"><thead class="table-light"><tr><th>Hari</th><th>Tanggal</th><th>Pukul</th><th>Mapel</th><th class="text-end">Aksi</th></tr></thead><tbody>'; 
            filtered.forEach(function(item) {
                html += '<tr><td>'+escapeHTML(item.hari || '')+'</td><td>'+escapeHTML(item.tahun || '')+'</td><td>'+escapeHTML(item.pukul || '')+'</td><td>'+escapeHTML(item.mapel || '')+'</td><td class="text-end"><button class="btn btn-sm btn-light border me-1" onclick="editJadwal('+item.id+')" title="Edit jadwal"><i class="fa-solid fa-pen"></i></button><button class="btn btn-sm btn-light border text-danger" onclick="hapusJadwal('+item.id+')" title="Hapus jadwal"><i class="fa-solid fa-trash"></i></button></td></tr>';
            });
            c.innerHTML = html + '</tbody></table>';
        }

        function syncModeUI() {
            syncTemaUI();
            var elFoto = document.getElementById(modeKartu === 'tanpa' ? 'modeTanpa' : 'modeFoto');
            if (elFoto) elFoto.checked = true;
            
            var elJadwal = document.getElementById(modeJadwal === 'tanpa_jadwal' ? 'modeTanpaJadwal' : 'modeDenganJadwal');
            if (elJadwal) elJadwal.checked = true;
        }

        /* ===== Daftar kelas dinamis (mengikuti isian kolom Kelas pada data siswa/template) ===== */
        function kelasNorm(k) { return String(k == null ? '' : k).toLowerCase().replace(/[\s\-_.\/]+/g, ''); }
        function kelasSama(a, b) { return kelasNorm(a) !== '' && kelasNorm(a) === kelasNorm(b); }
        function kelasAttr(v) { return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
        function kelasLabel(v) { v = String(v || '').trim(); return /^kelas\b/i.test(v) ? v : 'Kelas ' + v; }
        function kelasUnik(list) {
            var seen = {}, out = [];
            (list || []).forEach(function(x) {
                var raw = String(x == null ? '' : x).replace(/\s+/g, ' ').trim(), key = kelasNorm(raw);
                if (raw && !seen[key]) { seen[key] = raw; out.push(raw); }
            });
            return out.sort(function(a, b) { return a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }); });
        }
        function kelasHitung(list, getter) {
            var c = {}, kosong = 0;
            (list || []).forEach(function(x) { var k = kelasNorm(getter(x)); if (k) c[k] = (c[k] || 0) + 1; else kosong++; });
            return { per: c, kosong: kosong };
        }
        function kelasBangunOpsi(sel, list, getter, want, withCount, allLabel) {
            if (!sel) return 'all';
            var uniq = kelasUnik(list.map(getter)), cnt = kelasHitung(list, getter);
            var h = '<option value="all">' + (allLabel || 'Semua Kelas') + (withCount ? ' (' + list.length + ')' : '') + '</option>';
            uniq.forEach(function(k) { h += '<option value="' + kelasAttr(k) + '">' + escapeHTML(kelasLabel(k)) + (withCount ? ' (' + (cnt.per[kelasNorm(k)] || 0) + ')' : '') + '</option>'; });
            if (cnt.kosong && uniq.length) h += '<option value="lain">Tanpa Kelas' + (withCount ? ' (' + cnt.kosong + ')' : '') + '</option>';
            sel.innerHTML = h;
            var pick = 'all';
            for (var i = 0; i < sel.options.length; i++) { if (sel.options[i].value === want || (want && want !== 'all' && want !== 'lain' && kelasSama(sel.options[i].value, want))) { pick = sel.options[i].value; break; } }
            sel.value = pick;
            return pick;
        }
        function kelasCocok(kelasSiswa, pilihan) {
            if (!pilihan || pilihan === 'all') return true;
            if (pilihan === 'lain') return kelasNorm(kelasSiswa) === '';
            return kelasSama(kelasSiswa, pilihan);
        }
        function kelasKey(k) {
            var t = String(k == null ? '' : k).toLowerCase().trim(), m = t.match(/(?:^|[^0-9])([1-6])(?![0-9])/);
            if (m) return m[1];
            var r = t.match(/\b(vi|v|iv|iii|ii|i)\b/);
            return r ? { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6' }[r[1]] : '';
        }
        function kelasFilterList() {
            if (kartuKelas === 'all') return dbSiswa;
            return dbSiswa.filter(function(s) { return kelasCocok(s.kelas, kartuKelas); });
        }
        window.setFilterKelas = function(v) { kartuKelas = v; localStorage.setItem('kartuKelas', v); renderCetak(); };
        window.setFilterShiftKartu = function(v) { kartuJadwalKelas = v === 'siang' ? 'siang' : 'pagi'; localStorage.setItem('kartuJadwalKelas', kartuJadwalKelas); renderCetak(); };
        function syncKelasUI(shown) {
            var sel = document.getElementById('filterKelasKartu'); if (!sel) return;
            kartuKelas = kelasBangunOpsi(sel, dbSiswa, function(x) { return x.kelas; }, kartuKelas, true);
            var info = document.getElementById('filterKelasInfo');
            if (info) info.textContent = shown + ' kartu · ' + Math.ceil(shown / 4) + ' halaman';
            var shiftSel = document.getElementById('filterShiftKartu');
            if (shiftSel) shiftSel.value = kartuJadwalKelas;
            var shiftInfo = document.getElementById('filterShiftInfo');
            if (shiftInfo) { var jCount = (dbJadwal || []).filter(function(j) { return (j.kelas || 'pagi') === kartuJadwalKelas; }).length; shiftInfo.textContent = jCount + ' jadwal'; }
        }

        window.printKartu = function() {
            var pend = [].slice.call(document.querySelectorAll('#cetakContainer img')).filter(function(i) { return !i.complete; });
            if (!pend.length) return window.print();
            showFullPageLoading('Menyiapkan gambar kartu...');
            var wait = Promise.all(pend.map(function(i) { return new Promise(function(r) { i.addEventListener('load', r); i.addEventListener('error', r); }); }));
            Promise.race([wait, new Promise(function(r) { setTimeout(r, 6000); })]).then(function() { hideFullPageLoading(); window.print(); });
        };


        /* ===== DESAIN IMUT: pilihan warna latar & aksen (hanya warna biru yang digeser, foto gedung/siswa tetap alami) ===== */
        var IMUT_WARNA = [
            { k: 'biru', n: 'Biru', d: 0 }, { k: 'tosca', n: 'Tosca', d: -42 }, { k: 'hijau', n: 'Hijau', d: -85 },
            { k: 'ungu', n: 'Ungu', d: 45 }, { k: 'pink', n: 'Pink', d: 110 }, { k: 'merah', n: 'Merah', d: 140 }, { k: 'oranye', n: 'Oranye', d: 170 }
        ];
        var imutWarna = 'biru', imutThemeCache = {};
        function hueShiftRGB(r, g, b, deg, maxL) {
            r /= 255; g /= 255; b /= 255;
            var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
            if (dd < 0.03) return null;
            if (maxL !== undefined && l > maxL) return null;
            var s = dd / (1 - Math.abs(2 * l - 1)), h;
            if (mx === r) h = ((g - b) / dd) % 6; else if (mx === g) h = (b - r) / dd + 2; else h = (r - g) / dd + 4;
            h *= 60; if (h < 0) h += 360;
            var w;
            if (h >= 195 && h <= 255) w = 1; else if (h >= 175 && h < 195) w = (h - 175) / 20; else if (h > 255 && h <= 275) w = (275 - h) / 20; else return null;
            w *= Math.min(1, Math.max(0, (s - 0.05) / 0.25));
            if (w <= 0) return null;
            h = (h + deg * w + 360) % 360;
            var c = (1 - Math.abs(2 * l - 1)) * s, hp = h / 60, x = c * (1 - Math.abs(hp % 2 - 1)), m = l - c / 2, R, G, B;
            if (hp < 1) { R = c; G = x; B = 0; } else if (hp < 2) { R = x; G = c; B = 0; } else if (hp < 3) { R = 0; G = c; B = x; }
            else if (hp < 4) { R = 0; G = x; B = c; } else if (hp < 5) { R = x; G = 0; B = c; } else { R = c; G = 0; B = x; }
            return [Math.round((R + m) * 255), Math.round((G + m) * 255), Math.round((B + m) * 255)];
        }
        function shiftHex(hex, deg) {
            var r = parseInt(hex.substr(1, 2), 16), g = parseInt(hex.substr(3, 2), 16), b = parseInt(hex.substr(5, 2), 16), o = hueShiftRGB(r, g, b, deg);
            if (!o) return hex;
            return '#' + o.map(function(v) { return ('0' + v.toString(16)).slice(-2); }).join('');
        }
        function recolorImage(src, deg) {
            return new Promise(function(resolve, reject) {
                var im = new Image();
                im.onload = function() {
                    try {
                        var W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
                        var x = c.getContext('2d'); x.drawImage(im, 0, 0);
                        var d = x.getImageData(0, 0, W, H), p = d.data;
                        for (var i = 0, n = p.length; i < n; i += 4) {
                            var px = (i >> 2) % W, py = ((i >> 2) / W) | 0;
                            var o = hueShiftRGB(p[i], p[i + 1], p[i + 2], deg, (px > W * 0.62 && py < H * 0.27) ? 0.5 : undefined);
                            if (o) { p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; }
                        }
                        x.putImageData(d, 0, 0);
                        resolve(c.toDataURL('image/jpeg', 0.93));
                    } catch (e) { reject(e); }
                };
                im.onerror = reject; im.src = src;
            });
        }
        var IMUT_THEMES = { 'desain-imut': { css: 'desain-imut-css', out: 'di-theme-css' }, 'desain-imut-2': { css: 'desain-imut2-css', out: 'di2-theme-css' } };
        function buildImutTheme(w, baseId) {
            var key = baseId + ':' + w.k;
            if (imutThemeCache[key]) return Promise.resolve(imutThemeCache[key]);
            var base = document.getElementById(baseId); if (!base) return Promise.reject(new Error('no-css'));
            var orig = base.textContent, m = orig.match(/url\("(data:image\/jpeg;base64,[^"]+)"\)/);
            if (!m) return Promise.reject(new Error('no-bg'));
            return recolorImage(m[1], w.d).then(function(newUrl) {
                var css = orig.replace(/#[0-9a-fA-F]{6}\b/g, function(h) { return shiftHex(h, w.d); }).replace(m[0], function() { return 'url("' + newUrl + '")'; });
                imutThemeCache[key] = css; return css;
            });
        }
        function imutThemeAktif() { return IMUT_THEMES[kartuTema] ? kartuTema : null; }
        function syncImutWarnaUI() {
            var box = document.getElementById('imutWarnaBox'); if (!box) return;
            box.style.display = imutThemeAktif() ? '' : 'none';
            box.querySelectorAll('[data-w]').forEach(function(b) { var on = b.getAttribute('data-w') === imutWarna; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        }
        function applyImutWarna() {
            var w = IMUT_WARNA.filter(function(x) { return x.k === imutWarna; })[0] || IMUT_WARNA[0];
            var act = imutThemeAktif();
            Object.keys(IMUT_THEMES).forEach(function(tk) {
                var t = IMUT_THEMES[tk], old = document.getElementById(t.out);
                if (tk !== act || w.d === 0) { if (old) old.remove(); return; }
                buildImutTheme(w, t.css).then(function(css) {
                    if (imutWarna !== w.k || imutThemeAktif() !== tk) return;
                    var st = document.getElementById(t.out) || document.createElement('style'); st.id = t.out; st.textContent = css;
                    if (!st.parentNode) document.head.appendChild(st);
                }).catch(function() {});
            });
            syncImutWarnaUI();
        }
        window.setImutWarna = function(k) {
            var w = IMUT_WARNA.filter(function(x) { return x.k === k; })[0] || IMUT_WARNA[0];
            imutWarna = w.k; try { localStorage.setItem('imutWarna', w.k); } catch (e) {}
            applyImutWarna();
            return Promise.resolve();
        };

        function buildImutWarnaUI() {
            var picker = document.getElementById('kartuTemaBox'); if (!picker || document.getElementById('imutWarnaBox')) return;
            var st = document.createElement('style');
            st.textContent = '.imut-warna{flex:1 1 100%;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;border:1px dashed #c9d3ea;border-radius:12px;background:#f7f9ff}.imut-warna b{font-size:.82rem;color:#22408f}.imut-warna button{width:30px;height:30px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #b8c4e0;cursor:pointer;padding:0;transition:transform .15s}.imut-warna button:hover{transform:scale(1.12)}.imut-warna button.on{box-shadow:0 0 0 3px #f2a93b}.imut-warna small{color:#6a7488}';
            document.head.appendChild(st);
            var box = document.createElement('div'); box.id = 'imutWarnaBox'; box.className = 'imut-warna'; box.style.display = 'none';
            var h = '<b><i class="fa-solid fa-palette me-1"></i>Warna Desain Imut (13 &amp; 14):</b>';
            IMUT_WARNA.forEach(function(w) {
                h += '<button type="button" data-w="' + w.k + '" title="' + w.n + '" aria-label="Warna ' + w.n + '" style="background:linear-gradient(135deg,' + shiftHex('#0a3dbb', w.d) + ',' + shiftHex('#082a7c', w.d) + ')" onclick="setImutWarna(\'' + w.k + '\')"></button>';
            });
            box.innerHTML = h + '<small>Foto gedung &amp; siswa tetap berwarna asli</small>';
            picker.insertAdjacentElement('afterend', box);
        }

        window.setTemaKartu = function(t) {
            kartuTema = (VALID_TEMAS.indexOf(t) !== -1) ? t : 'royal-blue-gold';
            localStorage.setItem('kartuTema', kartuTema);
            syncTemaUI();
            renderCetak();
        };
        function syncTemaUI() {
            document.querySelectorAll('#kartuTemaBox [data-t]').forEach(function(b) { b.classList.toggle('on', b.getAttribute('data-t') === kartuTema); b.setAttribute('aria-pressed', b.getAttribute('data-t') === kartuTema ? 'true' : 'false'); });
            if (typeof applyImutWarna === 'function') applyImutWarna();
        }

        window.setModeKartu = function(v) {
            modeKartu = v;
            localStorage.setItem('modeKartu', v);
            syncModeUI();
            renderCetak();
        };

        window.setModeJadwal = function(v) {
            modeJadwal = v;
            localStorage.setItem('modeJadwal', v);
            syncModeUI();
            renderCetak();
        };

        function fitKartuTeks() {
            var cards = document.querySelectorAll('#cetakContainer .kartu-b2');
            var sels = ['.kop-instansi', '.kop-dinas', '.judul-1', '.judul-2', '.judul-3', '.sign-name', '.sign-nip', '.photo-label', '.bio-label'];
            var wraps = ['.kop-nama', '.kop-alamat', '.rh-title'];
            function lh(el) { var cs = window.getComputedStyle(el); var l = parseFloat(cs.lineHeight); return isNaN(l) ? parseFloat(cs.fontSize) * 1.2 : l; }
            for (var c = 0; c < cards.length; c++) {
                var card = cards[c];
                sels.forEach(function(sel) {
                    card.querySelectorAll(sel).forEach(function(el) {
                        el.style.fontSize = '';
                        var size = parseFloat(window.getComputedStyle(el).fontSize) || 8, min = size * 0.6, guard = 0;
                        while (el.scrollWidth > el.clientWidth + 0.5 && size > min && guard < 60) { size -= 0.2; el.style.fontSize = size + 'px'; guard++; }
                    });
                });
                wraps.forEach(function(sel) {
                    card.querySelectorAll(sel).forEach(function(el) {
                        el.style.fontSize = '';
                        var size = parseFloat(window.getComputedStyle(el).fontSize) || 8, min = size * 0.62, guard = 0;
                        while (el.scrollHeight > lh(el) * 2.15 && size > min && guard < 60) { size -= 0.2; el.style.fontSize = size + 'px'; guard++; }
                    });
                });
                var left = card.querySelector('.card-left');
                if (left) {
                    var bios = left.querySelectorAll('.bio-label, .bio-colon, .bio-value'), g2 = 0, pill = card.querySelector('.kt-motivasi');
                    function over() { return left.scrollHeight > left.clientHeight + 1 || (pill && pill.getBoundingClientRect().bottom > card.getBoundingClientRect().bottom - 8); }
                    while (over() && g2 < 24) {
                        bios.forEach(function(el) { el.style.fontSize = (parseFloat(window.getComputedStyle(el).fontSize) * 0.97) + 'px'; });
                        g2++;
                    }
                }
            }
        }
        
function fitJadwal() {
            var tables = document.querySelectorAll('#cetakContainer .table-exam');
            if (!tables.length) return;
            var sel = 'td, th:not(.th-title)';
            var first = tables[0].querySelectorAll(sel);
            var sizes = [];
            for (var i = 0; i < first.length; i++) {
                var el = first[i];
                el.style.fontSize = '';
                var size = parseFloat(window.getComputedStyle(el).fontSize) || 8;
                var min = size * 0.55, shrunk = false, guard = 0;
                while (el.scrollWidth > el.clientWidth + 0.5 && size > min && guard < 40) {
                    size -= 0.2; el.style.fontSize = size + 'px'; shrunk = true; guard++;
                }
                sizes.push(shrunk ? size : null);
            }
            for (var t = 1; t < tables.length; t++) {
                var cs = tables[t].querySelectorAll(sel);
                for (var k = 0; k < cs.length; k++) { if (sizes[k]) cs[k].style.fontSize = sizes[k] + 'px'; }
            }
            var steps = [['5.4mm', '2.6px'], ['4.8mm', '2.2px'], ['4.2mm', '1.8px'], ['3.5mm', '1.5px'], ['3.2mm', '1px'], ['2.9mm', '0.6px'], ['2.7mm', '0.2px']];
            var card = tables[0].closest('.card-right');
            for (var s = 0; s < steps.length; s++) {
                for (var tb = 0; tb < tables.length; tb++) {
                    tables[tb].style.setProperty('--rowh', steps[s][0]);
                    tables[tb].style.setProperty('--padv', steps[s][1]);
                }
                if (!card || card.scrollHeight <= card.clientHeight + 1) break;
            }
            var g2 = 0;
            while (card && card.scrollHeight > card.clientHeight + 1 && g2 < 14) {
                tables.forEach(function(tb) { tb.querySelectorAll('td, th:not(.th-title)').forEach(function(el) { el.style.fontSize = (parseFloat(window.getComputedStyle(el).fontSize) * 0.96) + 'px'; }); });
                g2++;
            }
        }

        function nomorKartu(m) { return String((m && (m.no_peserta || m.noMeja)) || '').trim() || '-'; }
        const seatDesignPalettes = {
            teal:{primary:'#0b5f66',accent:'#d6a84f',soft:'#eaf6f4',dark:'#073d43',footer:'#073d43'},
            blue:{primary:'#1457a6',accent:'#19b6c9',soft:'#eaf3ff',dark:'#10366b',footer:'#10366b'},
            green:{primary:'#16734b',accent:'#b5d94a',soft:'#eef8e8',dark:'#104d36',footer:'#104d36'},
            red:{primary:'#8f1d2c',accent:'#f06a5e',soft:'#fff0f0',dark:'#651421',footer:'#651421'},
            purple:{primary:'#56328e',accent:'#b69be8',soft:'#f4efff',dark:'#392064',footer:'#392064'},
            orange:{primary:'#c45a12',accent:'#f2c94c',soft:'#fff4e6',dark:'#773707',footer:'#773707'},
            navy:{primary:'#17284b',accent:'#c9a24b',soft:'#f6f2e7',dark:'#0a1124',footer:'#0a1124'},
            pink:{primary:'#b34770',accent:'#f2a18b',soft:'#fff0f5',dark:'#762b4a',footer:'#762b4a'}
        };
        function getSeatDesign() {
            var designEl=document.getElementById('desainNoMejaPresisi');
            var key=designEl?designEl.value:'teal';
            var palette=seatDesignPalettes[key]||seatDesignPalettes.teal;
            if(key==='custom') { var main=getSeatDesignColor(); return {primary:main,accent:seatAccentColor(main),soft:seatSoftColor(main),dark:seatDarkColor(main),footer:seatDarkColor(main)}; }
            return palette;
        }
        function getSeatDesignColor() {
            var custom = document.getElementById('warnaCustomPresisi');
            var preset = document.getElementById('warnaNomorPresisi');
            var c = (custom && custom.dataset.active === 'custom') ? custom.value : (preset ? preset.value : '#0b5f66');
            return /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#0b5f66';
        }
        function isLightSeatColor(hex) {
            var h = String(hex || '#0b5f66').replace('#','');
            var r=parseInt(h.slice(0,2),16), g=parseInt(h.slice(2,4),16), b=parseInt(h.slice(4,6),16);
            return (0.299*r + 0.587*g + 0.114*b) > 165;
        }
        function seatSoftColor(hex) {
            var h=String(hex||'#0b5f66').replace('#',''); if(!/^[0-9a-fA-F]{6}$/.test(h)) h='0b5f66';
            var r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);
            return '#' + [r,g,b].map(function(v){return Math.round(v*0.12+255*0.88).toString(16).padStart(2,'0')}).join('');
        }
        function seatDarkColor(hex) {
            var h=String(hex||'#0b5f66').replace('#',''); if(!/^[0-9a-fA-F]{6}$/.test(h)) h='0b5f66';
            var rgb=[0,2,4].map(function(i){return parseInt(h.slice(i,i+2),16)});
            return '#' + rgb.map(function(v){return Math.round(v*0.62).toString(16).padStart(2,'0')}).join('');
        }
        function seatAccentColor(hex) {
            var h=String(hex||'#0b5f66').replace('#',''); if(!/^[0-9a-fA-F]{6}$/.test(h)) h='0b5f66';
            var rgb=[0,2,4].map(function(i){return parseInt(h.slice(i,i+2),16)});
            var accent=rgb.map(function(v){return Math.round(255-v*0.55)});
            return '#' + accent.map(function(v){return v.toString(16).padStart(2,'0')}).join('');
        }
        function nmStyle(t) {
            var len = Math.max(String(t).length, 1), design=getSeatDesign();
            var textColor = isLightSeatColor(design.primary) ? '#14202b' : '#ffffff';
            return 'font-size:' + Math.min(48, Math.floor(200 / (len * 0.64))) + 'pt;padding:' + (len > 5 ? '0 10px' : '0 25px') + ';white-space:nowrap;color:' + textColor + ';background:linear-gradient(135deg,' + design.primary + ',' + design.dark + ');border:2px solid ' + design.accent + ';box-shadow:0 3px 9px rgba(0,0,0,.2);';
        }
        function padSeatNumber(value) {
            const v = String(value ?? '').trim();
            if (!v) return '000';
            const digits = v.replace(/[^\d]/g, '');
            if (!digits) return '000';
            return digits.slice(0, 6).padStart(3, '0');
        }

        /* --- FUNGSI HALAMAN CETAK NO MEJA (PRESISI) --- */
        window.syncAndSavePresisi = function() {
            localStorage.setItem('cfg_schoolNamePresisi', document.getElementById('schoolNamePresisi').value);
            localStorage.setItem('cfg_examTitlePresisi', document.getElementById('examTitlePresisi').value);
            localStorage.setItem('cfg_yearNamePresisi', document.getElementById('yearNamePresisi').value);
            localStorage.setItem('cfg_filterKelasPresisi', document.getElementById('filterKelasPresisi').value);
            var preset = document.getElementById('warnaNomorPresisi');
            var custom = document.getElementById('warnaCustomPresisi');
            var selectedColor = custom && custom.dataset.active === 'custom' ? custom.value : (preset ? preset.value : '#0b5f66');
            localStorage.setItem('cfg_warnaNomorPresisi', selectedColor);
            localStorage.setItem('cfg_desainNoMejaPresisi', document.getElementById('desainNoMejaPresisi')?.value || 'teal');
            renderCetakPresisi();
        }

        window.clearDataPresisi = function() {
            if (confirm('Hapus semua data impor khusus No Meja?')) {
                [
                    'db_murid_presisi',
                    'cfg_schoolNamePresisi',
                    'cfg_examTitlePresisi',
                    'cfg_yearNamePresisi',
                    'cfg_filterKelasPresisi',
                    'cfg_warnaNomorPresisi',
                    'cfg_desainNoMejaPresisi'
                ].forEach((k) => localStorage.removeItem(k));
                dbSiswaPresisi = [];
                renderCetakPresisi();
                
                // Reset input text
                document.getElementById('schoolNamePresisi').value = "SDN MUARA BAKTI 01";
                document.getElementById('examTitlePresisi').value = "PENILAIAN SUMATIF AKHIR TAHUN (PSAT)";
                document.getElementById('yearNamePresisi').value = "2025/2026";
                document.getElementById('filterKelasPresisi').value = "all";
                if (document.getElementById('warnaNomorPresisi')) { document.getElementById('warnaNomorPresisi').value='#0b5f66'; document.getElementById('warnaCustomPresisi').value='#0b5f66'; document.getElementById('warnaCustomPresisi').dataset.active='preset'; document.getElementById('desainNoMejaPresisi').value='teal'; }
            }
        }

        function normalizeHeaderName(header) {
            return String(header ?? '')
                .trim()
                .toLowerCase()
                .replace(/\s+/g, ' ')
                .replace(/[\.\-_/]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function findColumnIndex(headers, candidates, fallbackIndex) {
            const normalizedHeaders = headers.map(normalizeHeaderName);
            for (const c of candidates) {
                const idx = normalizedHeaders.indexOf(normalizeHeaderName(c));
                if (idx !== -1) return idx;
            }
            if (Number.isInteger(fallbackIndex) && fallbackIndex >= 0 && fallbackIndex < headers.length) return fallbackIndex;
            return -1;
        }

        function splitCSVLine(line, delimiter) {
            const out = [];
            let cur = '';
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
                const ch = line[i];
                if (ch === '"') {
                    const next = line[i + 1];
                    if (inQuotes && next === '"') {
                        cur += '"';
                        i++;
                    } else {
                        inQuotes = !inQuotes;
                    }
                    continue;
                }
                if (!inQuotes && ch === delimiter) {
                    out.push(cur);
                    cur = '';
                    continue;
                }
                cur += ch;
            }
            out.push(cur);
            return out;
        }

        function detectDelimiter(line) {
            const candidates = [',', ';', '\t', '|'];
            let best = { delim: ';', count: -1 };
            for (const d of candidates) {
                const c = (line.match(new RegExp(`\\${d}`, 'g')) || []).length;
                if (c > best.count) best = { delim: d, count: c };
            }
            return best.delim;
        }

        function parseCSVToStudents(text) {
            const cleaned = String(text ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
            const lines = cleaned.split('\n').filter((l) => l.trim() !== '');
            if (lines.length === 0) return [];

            const delimiter = detectDelimiter(lines[0]);
            const rawHeaders = splitCSVLine(lines[0], delimiter).map((h, i) => (String(h ?? '').trim() ? String(h ?? '').trim() : `kolom_${i + 1}`));

            const idxNama = findColumnIndex(rawHeaders, ['nama', 'nama siswa', 'nama peserta', 'nama lengkap'], 0);
            const idxNisn = findColumnIndex(rawHeaders, ['nisn', 'nis', 'no nisn', 'nomor nisn'], 1);
            const idxKelas = findColumnIndex(rawHeaders, ['kelas', 'rombel', 'kelas/rombel'], 2);
            const idxNoPeserta = findColumnIndex(rawHeaders, ['no peserta', 'nomor peserta', 'no_peserta', 'nopeserta'], -1);
            const idxNoMeja = findColumnIndex(rawHeaders, ['no meja', 'nomor meja', 'no meja ujian', 'no. meja', 'no_meja', 'nomeja'], 3);

            const students = [];
            for (const line of lines.slice(1)) {
                const cols = splitCSVLine(line, delimiter);
                const nama = String(cols[idxNama] ?? '').trim();
                const nisn = String(cols[idxNisn] ?? '').trim();
                const kelas = String(cols[idxKelas] ?? '').trim();
                const noMeja = String(cols[idxNoMeja] ?? '').trim();
                if (!nama && !nisn && !kelas && !noMeja) continue;
                students.push({ nama, nisn, kelas, noMeja, no_peserta: idxNoPeserta >= 0 ? String(cols[idxNoPeserta] ?? '').trim() : '' });
            }
            return students;
        }
        
        function parseRowsToStudents(rows) {
            if (!Array.isArray(rows) || rows.length === 0) return [];
            const headerRow = Array.isArray(rows[0]) ? rows[0] : [];
            const headers = headerRow.map((h, i) => (String(h ?? '').trim() ? String(h ?? '').trim() : `kolom_${i + 1}`));

            const idxNama = findColumnIndex(headers, ['nama', 'nama siswa', 'nama peserta', 'nama lengkap'], 0);
            const idxNisn = findColumnIndex(headers, ['nisn', 'nis', 'no nisn', 'nomor nisn'], 1);
            const idxKelas = findColumnIndex(headers, ['kelas', 'rombel', 'kelas/rombel'], 2);
            const idxNoPeserta = findColumnIndex(headers, ['no peserta', 'nomor peserta', 'no_peserta', 'nopeserta'], -1);
            const idxNoMeja = findColumnIndex(headers, ['no meja', 'nomor meja', 'no meja ujian', 'no. meja', 'no_meja', 'nomeja'], 3);

            const dataRows = rows.slice(1);
            const students = [];
            for (const row of dataRows) {
                if (!Array.isArray(row)) continue;
                const nama = String(row[idxNama] ?? '').trim();
                const nisn = String(row[idxNisn] ?? '').trim();
                const kelas = String(row[idxKelas] ?? '').trim();
                const noMeja = row[idxNoMeja];
                if (!nama && !nisn && !kelas && (noMeja === null || noMeja === undefined || String(noMeja).trim() === '')) continue;
                students.push({ nama, nisn, kelas, noMeja: String(noMeja ?? '').trim(), no_peserta: idxNoPeserta >= 0 ? String(row[idxNoPeserta] ?? '').trim() : '' });
            }
            return students;
        }

        window.handleFileUploadPresisi = function() {
            const file = document.getElementById('csvFileInputPresisi').files[0];
            if (!file) return;
            const ext = (file.name.split('.').pop() || '').toLowerCase();

            if (ext === 'csv') {
                const reader = new FileReader();
                reader.onload = (e) => {
                    dbSiswaPresisi = parseCSVToStudents(String(e.target.result || ''));
                    localStorage.setItem('db_murid_presisi', JSON.stringify(dbSiswaPresisi));
                    renderCetakPresisi();
                };
                reader.readAsText(file);
                return;
            }

            if (ext === 'xlsx' || ext === 'xls') {
                if (typeof XLSX === 'undefined') {
                    alert('Library pembaca Excel belum tersedia. Pastikan internet aktif, lalu refresh halaman.');
                    return;
                }

                const reader = new FileReader();
                reader.onload = (e) => {
                    const arrayBuffer = e.target.result;
                    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: '' });
                    dbSiswaPresisi = parseRowsToStudents(rows);
                    localStorage.setItem('db_murid_presisi', JSON.stringify(dbSiswaPresisi));
                    renderCetakPresisi();
                };
                reader.readAsArrayBuffer(file);
                return;
            }

            alert('Format file tidak didukung. Gunakan CSV / Excel (.xlsx / .xls).');
        }

        window.renderCetakPresisi = function() {
            var container = document.getElementById('preview-container');
            
            if (!isGAS()) ensureSiswa();
            // Gunakan data dari file impor khusus jika ada, jika kosong gunakan dbSiswa utama
            let dataSource = (dbSiswaPresisi && dbSiswaPresisi.length > 0) ? dbSiswaPresisi : dbSiswa;

            if(!dataSource || dataSource.length === 0) { 
                container.innerHTML = '<div class="alert alert-warning" style="grid-column: 1/-1;">Data Siswa Kosong. Silahkan import file Excel/CSV.</div>'; 
                return; 
            }

            var filterEl = document.getElementById('filterKelasPresisi');
            var filter = filterEl ? kelasBangunOpsi(filterEl, dataSource, function(m) { return m.kelas; }, localStorage.getItem('cfg_filterKelasPresisi') || filterEl.value || 'all', false) : 'all';
            
            const sch = document.getElementById('schoolNamePresisi') ? document.getElementById('schoolNamePresisi').value : "SDN MUARA BAKTI 01";
            const exm = document.getElementById('examTitlePresisi') ? document.getElementById('examTitlePresisi').value : "PENILAIAN SUMATIF AKHIR TAHUN (PSAT)";
            const yer = document.getElementById('yearNamePresisi') ? document.getElementById('yearNamePresisi').value : "2025/2026";
            
            var filteredData = filter === 'all' ? dataSource : dataSource.filter(m => kelasCocok(m.kelas, filter));

            if(filteredData.length === 0) {
                container.innerHTML = `<div style="color:#666; padding:50px; grid-column: 1/-1; text-align:center;">Data Kosong untuk kelas tersebut.</div>`;
                return;
            }

            let htmlContent = '';
            filteredData.forEach((murid) => {
                const noMeja = nomorKartu(murid);
                const design = getSeatDesign();
                htmlContent += `
                    <div class="presisi-card" style="--seat-color:${design.primary};--seat-accent:${design.accent};--seat-dark:${design.dark};--seat-footer:${design.footer};--seat-soft:${design.soft};--seat-text:${isLightSeatColor(design.primary)?'#14202b':'#ffffff'}">
                        <img src="${LOGO_L_PRESISI}" class="watermark" onerror="this.style.display='none'">
                        <div class="presisi-card-header">
                            <img src="${LOGO_L_PRESISI}" class="logo-small" onerror="this.style.opacity='0'">
                            <div class="header-text">
                                <h1 class="school-name">${sch}</h1>
                                <p class="exam-title">${exm}</p>
                                <p class="academic-year">TAHUN PELAJARAN ${yer}</p>
                            </div>
                            <img src="${LOGO_R_PRESISI}" class="logo-small" onerror="this.style.opacity='0'">
                        </div>
                        <div class="presisi-card-body"><div class="number-main" style="${nmStyle(noMeja)}">${noMeja}</div></div>
                        <div class="presisi-card-footer">
                            <div class="student-name">${murid.nama}</div>
                            <div class="student-details">NISN: ${murid.nisn} | KELAS: ${murid.kelas}</div>
                        </div>
                    </div>`;
            });
            container.innerHTML = htmlContent;
        }


        function getKartuOrnamentSVG(tema) {
            if (tema === 'royal-blue-gold') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<path d="M0,250 Q120,210 240,275 T400,245 L400,320 L0,320 Z" fill="#0b1f4b" opacity="0.07"/>' +
                    '<path d="M0,265 Q140,225 260,285 T400,260" fill="none" stroke="#d4af37" stroke-width="2" opacity="0.55"/>' +
                    '<circle cx="375" cy="35" r="45" fill="none" stroke="#d4af37" stroke-width="1.2" opacity="0.3"/>' +
                    '<g transform="translate(155,232)" opacity="0.15" fill="#0b1f4b"><polygon points="35,0 70,18 0,18"/><rect x="8" y="18" width="54" height="26"/><rect x="28" y="28" width="14" height="16" fill="#d4af37"/></g>' +
                    '</svg>';
            }
            if (tema === 'emerald-fresh') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<polygon points="0,320 0,245 95,320" fill="#10b981" opacity="0.12"/>' +
                    '<polygon points="400,0 315,0 400,85" fill="#059669" opacity="0.1"/>' +
                    '<path d="M18,285 C30,260 55,260 65,285 C50,295 30,295 18,285 Z" fill="#10b981" opacity="0.18"/>' +
                    '<circle cx="360" cy="285" r="24" fill="none" stroke="#064e3b" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.22"/>' +
                    '</svg>';
            }
            if (tema === 'black-gold-luxury') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<path d="M6,26 L6,6 L26,6 M374,6 L394,6 L394,26 M6,294 L6,314 L26,314 M374,314 L394,314 L394,294" fill="none" stroke="#d4af37" stroke-width="2.2" opacity="0.7"/>' +
                    '<polygon points="200,70 235,105 200,140 165,105" fill="none" stroke="#d4af37" stroke-width="1" opacity="0.2"/>' +
                    '<path d="M0,305 L400,275 L400,320 L0,320 Z" fill="#111111" opacity="0.06"/>' +
                    '</svg>';
            }
            if (tema === 'geometric-blue') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<polygon points="0,235 150,320 0,320" fill="#0284c7" opacity="0.12"/>' +
                    '<polygon points="60,320 210,255 280,320" fill="#38bdf8" opacity="0.14"/>' +
                    '<polygon points="320,0 400,0 400,95" fill="#0c4a6e" opacity="0.09"/>' +
                    '<line x1="0" y1="235" x2="150" y2="320" stroke="#0284c7" stroke-width="1.5" opacity="0.35"/>' +
                    '</svg>';
            }
            if (tema === 'botanical-green') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<path d="M0,275 Q90,245 185,280 T400,265 L400,320 L0,320 Z" fill="#65a30d" opacity="0.11"/>' +
                    '<path d="M12,305 Q28,265 55,258 Q45,292 12,305 Z" fill="#3f6212" opacity="0.2"/>' +
                    '<path d="M385,295 Q365,255 338,252 Q350,286 385,295 Z" fill="#65a30d" opacity="0.22"/>' +
                    '<circle cx="42" cy="252" r="5" fill="#84cc16" opacity="0.25"/>' +
                    '</svg>';
            }
            if (tema === 'purple-elegance') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<path d="M0,260 C110,220 220,305 400,250 L400,320 L0,320 Z" fill="#7c3aed" opacity="0.09"/>' +
                    '<path d="M0,268 C115,230 225,310 400,258" fill="none" stroke="#e0b15c" stroke-width="1.8" opacity="0.6"/>' +
                    '<circle cx="28" cy="288" r="18" fill="none" stroke="#7c3aed" stroke-width="1.2" opacity="0.2"/>' +
                    '</svg>';
            }
            if (tema === 'rose-gold-blush') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<path d="M0,265 C130,225 260,295 400,248 L400,320 L0,320 Z" fill="#be185d" opacity="0.08"/>' +
                    '<path d="M0,272 C135,235 265,302 400,256" fill="none" stroke="#e5b299" stroke-width="2" opacity="0.65"/>' +
                    '<circle cx="368" cy="42" r="34" fill="none" stroke="#be185d" stroke-width="1.2" opacity="0.16"/>' +
                    '<circle cx="35" cy="282" r="14" fill="#e5b299" opacity="0.22"/>' +
                    '</svg>';
            }
            if (tema === 'teal-coral') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<path d="M0,255 Q110,290 230,250 T400,270 L400,320 L0,320 Z" fill="#0d9488" opacity="0.1"/>' +
                    '<path d="M0,265 Q115,298 235,258 T400,276" fill="none" stroke="#fb7185" stroke-width="1.8" opacity="0.6"/>' +
                    '<circle cx="365" cy="280" r="22" fill="#fb7185" opacity="0.14"/>' +
                    '</svg>';
            }
            if (tema === 'crimson-maroon') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<path d="M8,24 L8,8 L24,8 M376,8 L392,8 L392,24 M8,296 L8,312 L24,312 M376,312 L392,312 L392,296" fill="none" stroke="#e0aa3e" stroke-width="2" opacity="0.65"/>' +
                    '<path d="M0,265 L400,240 L400,320 L0,320 Z" fill="#6b0f1a" opacity="0.07"/>' +
                    '<line x1="0" y1="265" x2="400" y2="240" stroke="#e0aa3e" stroke-width="1.5" opacity="0.55"/>' +
                    '</svg>';
            }
            if (tema === 'sunset-peach') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<circle cx="370" cy="40" r="48" fill="#f59e0b" opacity="0.12"/>' +
                    '<path d="M0,262 Q150,220 280,275 T400,250 L400,320 L0,320 Z" fill="#ea580c" opacity="0.09"/>' +
                    '<path d="M0,270 Q150,230 280,282 T400,258" fill="none" stroke="#f59e0b" stroke-width="1.8" opacity="0.6"/>' +
                    '</svg>';
            }
            if (tema === 'lavender-mint') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<path d="M0,258 C120,295 250,225 400,265 L400,320 L0,320 Z" fill="#6366f1" opacity="0.09"/>' +
                    '<path d="M0,266 C125,302 255,232 400,272" fill="none" stroke="#34d399" stroke-width="2" opacity="0.65"/>' +
                    '<circle cx="32" cy="285" r="16" fill="#34d399" opacity="0.18"/>' +
                    '<circle cx="368" cy="36" r="26" fill="#6366f1" opacity="0.08"/>' +
                    '</svg>';
            }
            if (tema === 'mocha-champagne') {
                return '<svg class="kt-ornament-svg" viewBox="0 0 400 320" preserveAspectRatio="none">' +
                    '<path d="M0,262 Q130,232 260,272 T400,252 L400,320 L0,320 Z" fill="#7c583c" opacity="0.08"/>' +
                    '<path d="M0,270 Q135,240 265,278 T400,260" fill="none" stroke="#d4a373" stroke-width="1.8" opacity="0.65"/>' +
                    '<rect x="12" y="255" width="22" height="22" rx="4" transform="rotate(15 23 266)" fill="none" stroke="#d4a373" stroke-width="1.2" opacity="0.3"/>' +
                    '</svg>';
            }
            return '';
        }

        /* ===== DESAIN IMUT: pembuat kartu peserta (posisi dalam satuan piksel gambar acuan 1402 x 1122) ===== */
        /* Gabungkan semua data identitas kartu dari data master (Data Sekolah, lalu cadangan dari Data SK) */
        function kartuResolve(src) {
            var s = Object.assign({}, src || {}), k = {};
            try { k = (dbSK && Object.keys(dbSK).length) ? dbSK : (JSON.parse(localStorage.getItem('dbSK') || 'null') || {}); } catch (e) { k = {}; }
            function pick(a, b) { return (a && String(a).trim()) ? a : (b || ''); }
            s.instansi = pick(s.instansi, k.instansi);
            s.dinas = pick(s.dinas, k.dinas);
            s.nama = pick(s.nama, k.sekolah);
            s.kecamatan = pick(s.kecamatan, k.kecamatan);
            s.alamat = pick(s.alamat, k.alamat);
            s.logo = pick(s.logo, k.logo);
            s.stempel = safeImg(pick(s.stempel, k.stempel));
            s.ttd = safeImg(pick(s.ttd, k.ttd));
            s.tempat_tgl_ttd = pick(s.tempat_tgl_ttd, k.tempat_tgl);
            s.nama_kepsek = pick(s.nama_kepsek, k.nama_kepsek);
            s.nip_kepsek = pick(s.nip_kepsek, k.nip_kepsek);
            s.judul1 = pick(s.judul1, 'KARTU PESERTA');
            s.judul2 = pick(s.judul2, s.kegiatan);
            var th = String(s.tahun_pelajaran || '').trim();
            if (!th) { var m = String(s.judul3 || '').match(/\d{4}\s*\/\s*\d{4}/); if (m) th = m[0].replace(/\s+/g, ''); }
            if (th) { s.tahun_pelajaran = th; s.judul3 = 'TAHUN PELAJARAN ' + th; }
            return s;
        }
        function diPos(x0, y0, x1, y1) {
            return 'left:' + (x0 / 14.02).toFixed(3) + '%;top:' + (y0 / 11.22).toFixed(3) + '%;width:' + ((x1 - x0) / 14.02).toFixed(3) + '%;height:' + ((y1 - y0) / 11.22).toFixed(3) + '%;';
        }
        function diLine(cls, x0, y0, x1, y1, text) {
            return '<div class="di-t di-fit ' + cls + '" style="' + diPos(x0, y0, x1, y1) + 'line-height:calc(var(--u)*' + (y1 - y0) + ');">' + escapeHTML(text) + '</div>';
        }
        function desainImutTabel(groups) {
            var total = 0;
            groups.forEach(function(g) { total += Math.max(1, g.rows.length); });
            if (!total) return '<div class="di-tb"><table><tbody><tr><td class="di-empty">Jadwal belum tersedia</td></tr></tbody></table></div>';
            var rh = Math.max(12, Math.min(60, Math.floor(390 / total - 2.6)));
            var k = Math.min(1, rh / 40).toFixed(3);
            var body = '';
            groups.forEach(function(g, gi) {
                var n = Math.max(1, g.rows.length);
                var htxt = (n > 1) ? (escapeHTML(g.hari) + '<br>' + escapeHTML(g.tgl)) : escapeHTML((g.hari && g.tgl) ? (g.hari + ', ' + g.tgl) : (g.hari || g.tgl));
                for (var r = 0; r < n; r++) {
                    var jd = g.rows[r] || {};
                    body += '<tr>';
                    if (r === 0) body += '<td rowspan="' + n + '" class="di-no">' + (gi + 1) + '</td><td rowspan="' + n + '" class="di-hr' + (n === 1 ? ' di-1l' : '') + '">' + htxt + '</td>';
                    body += '<td class="di-wk">' + escapeHTML(String(jd.pukul || '').replace(/\s*[-\u2013]\s*/g, ' - ')) + '</td><td class="di-mp">' + escapeHTML(jd.mapel || '') + '</td></tr>';
                }
            });
            return '<div class="di-tb" style="--rh:' + rh + ';--k:' + k + ';"><table><colgroup><col style="width:9.6%"><col style="width:30.6%"><col style="width:25.8%"><col style="width:33.9%"></colgroup><thead><tr><th>No</th><th>Hari, Tanggal</th><th>Pukul</th><th>Mata Pelajaran</th></tr></thead><tbody>' + body + '</tbody></table></div>';
        }
        function desainImutKartu(siswa, s, noFoto, noJadwal, tabel, logoHtml) {
            var kRaw = String(siswa.kelas || '').trim();
            var kLabel = /kelas/i.test(kRaw) ? kRaw.toUpperCase() : ('KELAS ' + kRaw.toUpperCase());
            var kShort = kRaw.replace(/^kelas\s*/i, '').replace(/\s+/g, '').toUpperCase() || (kartuJadwalKelas === 'pagi' ? 'PAGI' : 'SIANG');
            var fullTTL = (siswa.tempat_lahir || '') + ', ' + (siswa.tgl_lahir || '');
            var idL = noFoto ? 33 : 314, idR = noJadwal ? 1382 : 808, lw = noJadwal ? 300 : 210;
            var h = '<div class="kartu-b2 kt-desain-imut' + (noFoto ? ' tanpa-foto' : '') + (noJadwal ? ' tanpa-jadwal' : '') + '">';
            h += '<div class="di-logo" style="' + diPos(52, 22, 244, 210) + '">' + logoHtml + '</div>';
            h += diLine('di-kop1', 250, 24, 836, 62, s.instansi || '');
            h += diLine('di-kop2', 250, 58, 848, 98, s.dinas || '');
            h += diLine('di-kop3', 262, 98, 850, 160, s.nama || '');
            h += diLine('di-kop4', 260, 160, 854, 190, s.alamat || '');
            if (s.kecamatan) h += diLine('di-kop4', 260, 188, 854, 216, s.kecamatan);
            h += diLine('di-j1', 330, 238, 886, 292, s.judul1 || '');
            h += diLine('di-j2', 215, 302, 997, 340, s.judul2 || '');
            h += diLine('di-j3', 340, 340, 890, 372, s.judul3 || '');
            if (!noFoto) h += '<div class="di-foto" style="' + diPos(32, 395, 300, 752) + '"><div class="di-foto-in">' + (siswa.foto ? '<img src="' + escapeHTML(siswa.foto) + '">' : '') + '</div></div>';
            h += '<div class="di-id" style="' + diPos(idL, 404, idR, 722) + '--lw:' + lw + ';">' +
                '<div class="di-row" style="flex:1 1 0"><div class="di-lab">No. Peserta</div><div class="di-col">:</div><div class="di-val di-one">' + escapeHTML(siswa.no_peserta) + '</div></div>' +
                '<div class="di-row" style="flex:1.5 1 0"><div class="di-lab">Nama</div><div class="di-col">:</div><div class="di-val di-nm">' + escapeHTML(siswa.nama) + '</div></div>' +
                '<div class="di-row" style="flex:1.5 1 0"><div class="di-lab">Tempat, Tgl Lahir</div><div class="di-col">:</div><div class="di-val di-one" data-a="' + escapeHTML(siswa.tempat_lahir || '') + '" data-b="' + escapeHTML(siswa.tgl_lahir || '') + '">' + escapeHTML(fullTTL) + '</div></div>' +
                '<div class="di-row" style="flex:1 1 0"><div class="di-lab">NISN</div><div class="di-col">:</div><div class="di-val di-one">' + escapeHTML(siswa.nisn) + '</div></div>' +
                '<div class="di-row" style="flex:1 1 0"><div class="di-lab">Kelas</div><div class="di-col">:</div><div class="di-val di-one">' + escapeHTML(kLabel) + '</div></div></div>';
            if (noFoto) h += '<div class="di-note" style="left:' + (33 / 14.02).toFixed(3) + '%;top:' + (734 / 11.22).toFixed(3) + '%;">* Kartu ini wajib dibawa selama ujian berlangsung.</div>';
            if (!noJadwal) {
                h += '<div class="di-sch" style="' + diPos(822, 398, 1382, 916) + '"><div class="di-sch-h"></div><img class="di-sch-ic" src="'+ASET[9]+'" alt=""><div class="di-sch-t">JADWAL UJIAN &ndash; <span>KELAS ' + escapeHTML(kShort) + '</span></div>' + tabel + '</div>';
            }
            h += diLine('di-sg', 440, 756, 812, 790, s.tempat_tgl_ttd || '');
            h += diLine('di-sg', 440, 788, 812, 820, 'Kepala Sekolah,');
            if (s.stempel) h += '<img class="di-stamp" style="' + diPos(470, 806, 650, 976) + '" src="' + escapeHTML(s.stempel) + '">';
            if (s.ttd) h += '<img class="di-ttd" style="' + diPos(552, 818, 732, 944) + '" src="' + escapeHTML(s.ttd) + '">';
            h += diLine('di-sgn', 440, 932, 812, 968, s.nama_kepsek || '');
            h += diLine('di-sg', 440, 968, 812, 1002, 'NIP ' + (s.nip_kepsek || ''));
            return h + '</div>';
        }
        function diFitW(el, minRatio) {
            el.style.fontSize = '';
            var size = parseFloat(window.getComputedStyle(el).fontSize) || 10, min = size * minRatio, g = 0;
            while (el.scrollWidth > el.clientWidth + 0.5 && size > min && g < 90) { size -= 0.25; el.style.fontSize = size + 'px'; g++; }
        }
        function fitDesainImutSatu() {
            document.querySelectorAll('#cetakContainer .kt-desain-imut').forEach(function(card) {
                card.querySelectorAll('.di-fit:not(.di-sg), .di-sch-t').forEach(function(el) { diFitW(el, 0.5); });
                fitUniformSel(card, '.di-sg');
                fitIdRows(card, 'di');
                var tb = card.querySelector('.di-tb'); if (tb) fitTabelUniform(tb, 'di');
            });
        }
        function fitDesainImut() {
            fitDesainImutSatu();
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitDesainImutSatu);
        }

        /* ===== DESAIN IMUT 2 (desain ke-14): semua isian otomatis dari data master ===== */
        var D2_ICON = {
            person: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2"/><path d="M3.8 21c0-4.6 3.7-7.2 8.2-7.2s8.2 2.6 8.2 7.2z"/></svg>',
            cal: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zM5 9v11h14V9zm2 2h2.4v2H7zm3.8 0h2.4v2h-2.4zm3.8 0H17v2h-2.4zM7 14.5h2.4v2H7zm3.8 0h2.4v2h-2.4zm3.8 0H17v2h-2.4z"/></svg>',
            id: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2v10h16V7zm2 2h4v4H6zm6 1h6v1.5h-6zm0 3h6v1.5h-6z"/></svg>',
            cap: '<svg viewBox="0 0 24 24"><path d="M12 3 1 9l11 6 9-4.9V17h2V9zM5 13.2v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4l-7 3.8z"/></svg>'
        };
        var D2_CAL_BIG = '<svg viewBox="0 0 64 64"><rect x="4" y="9" width="56" height="51" rx="9" fill="#fff"/><path d="M4 18a9 9 0 0 1 9-9h38a9 9 0 0 1 9 9v7H4z" fill="#e63946"/><rect x="15" y="2" width="6" height="14" rx="3" fill="#cfd8ea"/><rect x="43" y="2" width="6" height="14" rx="3" fill="#cfd8ea"/><g fill="currentColor"><rect x="11" y="31" width="8" height="7" rx="1.5"/><rect x="23" y="31" width="8" height="7" rx="1.5"/><rect x="35" y="31" width="8" height="7" rx="1.5"/><rect x="47" y="31" width="7" height="7" rx="1.5"/><rect x="11" y="42" width="8" height="7" rx="1.5"/><rect x="23" y="42" width="8" height="7" rx="1.5"/><rect x="35" y="42" width="8" height="7" rx="1.5"/><rect x="47" y="42" width="7" height="7" rx="1.5"/></g></svg>';
        function d2Pos(x0, y0, x1, y1) { return diPos(x0, y0, x1, y1); }
        function d2Line(cls, x0, y0, x1, y1, text) {
            return '<div class="d2-t d2-fit ' + cls + '" style="' + diPos(x0, y0, x1, y1) + 'line-height:calc(var(--u)*' + (y1 - y0) + ');">' + escapeHTML(text) + '</div>';
        }
        function desainImut2Tabel(groups) {
            var total = 0;
            groups.forEach(function(g) { total += Math.max(1, g.rows.length); });
            if (!total) return '<div class="d2-tb" style="' + d2Pos(838, 484, 1376, 804) + '"><table><tbody><tr><td class="d2-empty">Jadwal belum tersedia</td></tr></tbody></table></div>';
            var rh = Math.max(12, Math.min(56, Math.floor(278 / total - 2.6)));
            var k = Math.min(1, rh / 30).toFixed(3);
            var body = '';
            groups.forEach(function(g, gi) {
                var n = Math.max(1, g.rows.length);
                var htxt = (n > 1) ? (escapeHTML(g.hari) + '<br>' + escapeHTML(g.tgl)) : escapeHTML((g.hari && g.tgl) ? (g.hari + ', ' + g.tgl) : (g.hari || g.tgl));
                for (var r = 0; r < n; r++) {
                    var jd = g.rows[r] || {};
                    body += '<tr>';
                    if (r === 0) body += '<td rowspan="' + n + '" class="d2-no">' + (gi + 1) + '</td><td rowspan="' + n + '" class="d2-hr' + (n === 1 ? ' d2-1l' : '') + '">' + htxt + '</td>';
                    body += '<td class="d2-wk">' + escapeHTML(String(jd.pukul || '').replace(/\s*[-\u2013]\s*/g, ' - ')) + '</td><td class="d2-mp">' + escapeHTML(jd.mapel || '') + '</td></tr>';
                }
            });
            return '<div class="d2-tb" style="' + d2Pos(838, 484, 1376, 804) + '--rh:' + rh + ';--k:' + k + ';"><table><colgroup><col style="width:9.5%"><col style="width:27.5%"><col style="width:26%"><col style="width:37%"></colgroup><thead><tr><th>No</th><th>Hari, Tanggal</th><th>Pukul</th><th>Mata Pelajaran</th></tr></thead><tbody>' + body + '</tbody></table></div>';
        }
        function desainImut2Kartu(siswa, s, noFoto, noJadwal, tabel, logoHtml) {
            var kRaw = String(siswa.kelas || '').trim();
            var kLabel = /kelas/i.test(kRaw) ? kRaw.toUpperCase() : ('KELAS ' + kRaw.toUpperCase());
            var kShort = kRaw.replace(/^kelas\s*/i, '').replace(/\s+/g, '').toUpperCase() || (kartuJadwalKelas === 'pagi' ? 'PAGI' : 'SIANG');
            var fullTTL = (siswa.tempat_lahir || '') + ', ' + (siswa.tgl_lahir || '');
            var idL = noFoto ? 30 : 328, idR = noJadwal ? 1382 : 810, lw = noJadwal ? 300 : 186;
            var h = '<div class="kartu-b2 kt-desain-imut2' + (noFoto ? ' tanpa-foto' : '') + (noJadwal ? ' tanpa-jadwal' : '') + '">';
            h += '<div class="d2-logo" style="' + diPos(50, 20, 242, 214) + '">' + logoHtml + '</div>';
            h += d2Line('d2-kop1', 252, 26, 812, 60, s.instansi || '');
            h += d2Line('d2-kop2', 252, 60, 830, 98, s.dinas || '');
            h += d2Line('d2-kop3', 252, 98, 850, 162, s.nama || '');
            h += d2Line('d2-kop4', 252, 162, 850, 190, s.alamat || '');
            if (s.kecamatan) h += d2Line('d2-kop4', 252, 188, 850, 216, s.kecamatan);
            h += d2Line('d2-j1', 340, 238, 1062, 306, s.judul1 || '');
            h += d2Line('d2-j2', 345, 312, 1057, 348, s.judul2 || '');
            h += d2Line('d2-j3', 420, 344, 980, 380, s.judul3 || '');
            if (!noFoto) h += '<div class="d2-foto" style="' + diPos(24, 390, 310, 772) + '"><div class="d2-foto-in">' + (siswa.foto ? '<img src="' + escapeHTML(siswa.foto) + '">' : '') + '</div></div>';
            var rows = [
                { y: [403, 455], ic: 'person', lab: 'No. Peserta', val: siswa.no_peserta, one: true },
                { y: [463, 550], ic: 'person', lab: 'Nama', val: siswa.nama, one: false, nm: true },
                { y: [558, 645], ic: 'cal', lab: 'Tempat, Tgl Lahir', val: fullTTL, one: true, ttl: [siswa.tempat_lahir || '', siswa.tgl_lahir || ''] },
                { y: [653, 705], ic: 'id', lab: 'NISN', val: siswa.nisn, one: true },
                { y: [713, 765], ic: 'cap', lab: 'Kelas', val: kLabel, one: true }
            ];
            rows.forEach(function(r) {
                var rh = r.y[1] - r.y[0], ds = Math.min(70, Math.max(58, rh)), cy = (r.y[0] + r.y[1]) / 2;
                h += '<div class="d2-pill" style="' + diPos(idL + 36, r.y[0], idR, r.y[1]) + '--lw:' + lw + ';"><div class="d2-lab">' + r.lab + '</div><div class="d2-col">:</div><div class="d2-val' + (r.one ? ' d2-one' : '') + (r.nm ? ' d2-nm' : '') + '"' + (r.ttl ? ' data-a="' + escapeHTML(r.ttl[0]) + '" data-b="' + escapeHTML(r.ttl[1]) + '"' : '') + '>' + escapeHTML(r.val) + '</div></div>';
                h += '<div class="d2-ic" style="' + diPos(idL, cy - ds / 2, idL + ds, cy + ds / 2) + '">' + D2_ICON[r.ic] + '</div>';
            });
            if (noFoto) h += '<div class="d2-note" style="left:' + (33 / 14.02).toFixed(3) + '%;top:' + (776 / 11.22).toFixed(3) + '%;">* Kartu ini wajib dibawa selama ujian berlangsung.</div>';
            if (!noJadwal) {
                h += '<div class="d2-sch" style="' + diPos(828, 396, 1386, 814) + '"></div>';
                h += '<div class="d2-cal" style="' + diPos(912, 404, 982, 474) + '">' + D2_CAL_BIG + '</div>';
                h += '<div class="d2-t d2-sh1" style="' + diPos(990, 406, 1330, 456) + 'line-height:calc(var(--u)*50);">JADWAL UJIAN</div>';
                h += '<div class="d2-t d2-fit d2-sh2" style="' + diPos(990, 450, 1330, 484) + 'line-height:calc(var(--u)*34);">KELAS ' + escapeHTML(kShort) + '</div>';
                h += tabel;
            }
            h += d2Line('d2-sg', 470, 822, 910, 856, s.tempat_tgl_ttd || '');
            h += d2Line('d2-sg', 470, 854, 910, 888, 'Kepala Sekolah,');
            if (s.stempel) h += '<img class="d2-stamp" style="' + diPos(560, 872, 740, 1048) + '" src="' + escapeHTML(s.stempel) + '">';
            if (s.ttd) h += '<img class="d2-ttd" style="' + diPos(650, 886, 850, 994) + '" src="' + escapeHTML(s.ttd) + '">';
            h += d2Line('d2-sgn', 470, 986, 910, 1022, s.nama_kepsek || '');
            h += d2Line('d2-sg', 470, 1020, 910, 1052, 'NIP ' + (s.nip_kepsek || ''));
            return h + '</div>';
        }
        function fitIdRows(card, p) {
            var labs = card.querySelectorAll('.' + p + '-lab'), mnL = 0;
            labs.forEach(function(l) { diFitW(l, 0.5); var f = parseFloat(l.style.fontSize || window.getComputedStyle(l).fontSize); if (!mnL || f < mnL) mnL = f; });
            labs.forEach(function(l) { l.style.fontSize = mnL + 'px'; });
            var vals = card.querySelectorAll('.' + p + '-val'), best = [], isNm = [], mnV = 0;
            vals.forEach(function(el, i) {
                var row = el.parentNode, a = el.getAttribute('data-a'), b = el.getAttribute('data-b');
                el.style.fontSize = ''; el.style.whiteSpace = '';
                if (a !== null) el.textContent = a + ', ' + b;
                var base = parseFloat(window.getComputedStyle(el).fontSize) || 10;
                function run(minR) {
                    var s = base, g = 0; el.style.fontSize = s + 'px';
                    while ((row.scrollHeight > row.clientHeight + 1 || el.scrollWidth > el.clientWidth + 0.5) && s > base * minR && g < 160) { s -= 0.25; el.style.fontSize = s + 'px'; g++; }
                    return s;
                }
                var s;
                if (!el.classList.contains(p + '-one')) { el.style.whiteSpace = 'normal'; s = run(0.45); }
                else {
                    el.style.whiteSpace = 'nowrap'; s = run(0.45);
                    if (a !== null) {
                        var s1 = s;
                        el.style.whiteSpace = 'nowrap'; el.innerHTML = escapeHTML(a) + ',<br>' + escapeHTML(b);
                        var s2 = run(0.45);
                        if (s2 > s1 + 0.4) s = s2; else { el.textContent = a + ', ' + b; el.style.whiteSpace = 'nowrap'; el.style.fontSize = s1 + 'px'; s = s1; }
                    }
                }
                best[i] = s; isNm[i] = el.classList.contains(p + '-nm');
                if (!isNm[i] && (!mnV || s < mnV)) mnV = s;
            });
            vals.forEach(function(el, i) { var s = isNm[i] ? Math.min(best[i], mnV || best[i]) : (mnV || best[i]); el.style.fontSize = s + 'px'; });
        }
        function fitTabelUniform(tb, p) {
            tb.querySelectorAll('th, td.' + p + '-hr, td.' + p + '-wk, td.' + p + '-mp').forEach(function(el) { el.style.fontSize = ''; });
            tb.querySelectorAll('td.' + p + '-1l').forEach(function(el) { diFitW(el, 0.5); });
            ['th', 'td.' + p + '-hr:not(.' + p + '-1l)', 'td.' + p + '-wk', 'td.' + p + '-mp'].forEach(function(sel) {
                var els = tb.querySelectorAll(sel), mn = 0;
                els.forEach(function(el) { diFitW(el, 0.5); var f = parseFloat(el.style.fontSize || window.getComputedStyle(el).fontSize); if (!mn || f < mn) mn = f; });
                if (mn) els.forEach(function(el) { el.style.fontSize = mn + 'px'; });
            });
        }
        function fitUniformSel(card, sel) {
            var els = card.querySelectorAll(sel), mn = 0;
            els.forEach(function(el) { diFitW(el, 0.5); var f = parseFloat(el.style.fontSize || window.getComputedStyle(el).fontSize); if (!mn || f < mn) mn = f; });
            if (mn) els.forEach(function(el) { el.style.fontSize = mn + 'px'; });
        }
        function fitDesainImut2Satu() {
            document.querySelectorAll('#cetakContainer .kt-desain-imut2').forEach(function(card) {
                card.querySelectorAll('.d2-fit:not(.d2-sg)').forEach(function(el) { diFitW(el, 0.5); });
                fitUniformSel(card, '.d2-sg');
                fitIdRows(card, 'd2');
                var tb = card.querySelector('.d2-tb'); if (tb) fitTabelUniform(tb, 'd2');
            });
        }
        function fitDesainImut2() {
            fitDesainImut2Satu();
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitDesainImut2Satu);
        }


        function renderCetak() {
            var c = document.getElementById('cetakContainer');
            if(!dbSiswa || dbSiswa.length === 0) { c.innerHTML = '<div class="alert alert-warning">Data Siswa Kosong.</div>'; return; }

            var s = kartuResolve(dbSekolah || {});
            var noFoto = (modeKartu === 'tanpa');
            var noJadwal = (modeJadwal === 'tanpa_jadwal');
            
            var cardsPerPage = 4;
            
            var logoHtml = '<img src="' + escapeHTML(fixTutWuri(s.logo)) + '" referrerpolicy="no-referrer" onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + TUTWURI + '\';}">';
            var wmHtml = '<img class="kt-wm" src="' + tw() + '" referrerpolicy="no-referrer" alt="" onerror="this.style.display=\'none\'">';
            var stempelHtml = s.stempel ? '<img class="stempel-img" src="'+escapeHTML(s.stempel)+'">' : '';
            var ttdHtml = s.ttd ? '<img class="ttd-img" src="'+escapeHTML(s.ttd)+'">' : '';

            var jadwalKartuAktif = (dbJadwal || []).filter(function(jd) { return (jd.kelas || 'pagi') === kartuJadwalKelas; });
            var groups = [];
            jadwalKartuAktif.forEach(function(jd) {
                var punyaHari = jd.hari && String(jd.hari).trim() !== '';
                if (punyaHari || groups.length === 0) groups.push({ hari: String(jd.hari || '').replace(/,\s*$/, '').trim(), tgl: String(jd.tahun || '').trim(), rows: [] });
                var g = groups[groups.length - 1];
                if (!g.tgl && jd.tahun) g.tgl = String(jd.tahun).trim();
                g.rows.push(jd);
            });

            var jadwalHtml = '';
            groups.forEach(function(g, gi) {
                var n = Math.max(1, g.rows.length);
                for (var r = 0; r < n; r++) {
                    var jd = g.rows[r] || {};
                    var mp = jd.mapel ? String(jd.mapel) : '';
                    var teksHT = (n === 1) ? ((g.hari && g.tgl) ? (g.hari + ', ' + g.tgl) : (g.hari || g.tgl)) : ((r === 0) ? g.hari : ((r === 1) ? g.tgl : ''));
                    jadwalHtml += '<tr>';
                    if (r === 0) jadwalHtml += '<td rowspan="' + n + '" class="col-no">' + (gi + 1) + '</td>';
                    jadwalHtml += '<td class="col-hari">' + escapeHTML(teksHT) + '</td>' +
                        '<td class="col-waktu"><i>' + escapeHTML(jd.pukul || '').replace(/\s*[-\u2013]\s*/g, ' - ') + '</i></td>' +
                        '<td class="col-mapel' + (mp.length > 14 ? ' mapel-long' : '') + '"><i>' + escapeHTML(mp) + '</i></td></tr>';
                }
            });


            var diTabel = (kartuTema === 'desain-imut' && !noJadwal) ? desainImutTabel(groups) : '';
            var di2Tabel = (kartuTema === 'desain-imut-2' && !noJadwal) ? desainImut2Tabel(groups) : '';
            var daftar = kelasFilterList(); syncKelasUI(daftar.length);
            var html = '';
            if (!daftar.length) html = '<div class="kt-empty"><b>Tidak ada siswa pada pilihan ini</b><span>Pilih kelas lain atau periksa kolom Kelas pada Data Siswa.</span></div>';
            for(var p=0; p<Math.ceil(daftar.length / cardsPerPage); p++) {
                html += '<div class="page-a4">';
                for(var i = p * cardsPerPage; i < (p+1) * cardsPerPage && i < daftar.length; i++) {
                    var siswa = daftar[i];
                    if (kartuTema === 'desain-imut') { html += desainImutKartu(siswa, s, noFoto, noJadwal, diTabel, logoHtml); continue; }
                    if (kartuTema === 'desain-imut-2') { html += desainImut2Kartu(siswa, s, noFoto, noJadwal, di2Tabel, logoHtml); continue; }
                    var fotoHtml = siswa.foto ? '<img src="'+escapeHTML(siswa.foto)+'">' : '';
                    var fullTTL = escapeHTML(siswa.tempat_lahir) + ', ' + escapeHTML(siswa.tgl_lahir);
                    var photoBlock = noFoto ? '' :
                        '<div class="photo-wrapper"><div class="photo-frame">' + fotoHtml + '</div><div class="photo-label">' + escapeHTML(s.nama) + '</div></div>';
                    var noteHtml = noFoto ? '<div class="note-line">* Kartu ini wajib dibawa selama ujian berlangsung.</div>' : '';

                    var rightSideHtml = '';
                    if (!noJadwal) {
                        rightSideHtml = '<div class="card-right"><div class="right-header"><div class="rh-title">'+escapeHTML(s.nama)+'</div><div class="rh-subtitle">Kartu ini dibawa selama ujian</div></div><div class="right-table"><table class="table-exam"><colgroup><col style="width:8%"><col style="width:37%"><col style="width:25%"><col style="width:30%"></colgroup><thead><tr><th colspan="4" class="th-title">JADWAL UJIAN - KELAS ' + (kartuJadwalKelas === 'pagi' ? 'PAGI' : 'SIANG') + '</th></tr><tr><th style="width:8%">No</th><th style="width:37%">Hari, Tanggal</th><th style="width:25%">Pukul</th><th style="width:30%">Mata Pelajaran</th></tr></thead><tbody>'+ (jadwalHtml || '<tr><td colspan=\"4\">Jadwal belum tersedia</td></tr>') + '</tbody></table></div></div>';
                    }
                    
                    var cardClass = 'kartu-b2' + (noFoto ? ' tanpa-foto' : '') + (noJadwal ? ' tanpa-jadwal' : '') + (kartuTema ? ' kt-' + kartuTema : '');

                    html += '<div class="'+cardClass+'">'+wmHtml+getKartuOrnamentSVG(kartuTema)+'<div class="card-left"><div class="left-header"><div class="left-logo">'+logoHtml+'</div><div class="left-kop"><div class="kop-instansi">'+escapeHTML(s.instansi)+'</div><div class="kop-dinas">'+escapeHTML(s.dinas)+'</div><div class="kop-nama">'+escapeHTML(s.nama)+'</div><div class="kop-alamat">'+escapeHTML(s.alamat)+'</div></div><div class="left-barcode"><img src="'+qrLocal(siswa.nisn)+'"></div></div>' +
                        '<div class="left-title"><div class="judul-1">'+escapeHTML(s.judul1)+'</div><div class="judul-2">'+escapeHTML(s.judul2)+'</div><div class="judul-3">'+escapeHTML(s.judul3)+'</div></div>' +
                        '<div class="left-bio">' +
                        '<div class="bio-row"><div class="bio-label">No. Peserta</div><div class="bio-colon">:</div><div class="bio-value">'+escapeHTML(siswa.no_peserta)+'</div></div>' +
                        '<div class="bio-row"><div class="bio-label">Nama</div><div class="bio-colon">:</div><div class="bio-value">'+escapeHTML(siswa.nama)+'</div></div>' +
                        '<div class="bio-row"><div class="bio-label">Tempat, Tgl Lahir</div><div class="bio-colon">:</div><div class="bio-value">'+fullTTL+'</div></div>' +
                        '<div class="bio-row"><div class="bio-label">NISN</div><div class="bio-colon">:</div><div class="bio-value">'+escapeHTML(siswa.nisn)+'</div></div>' +
                        '<div class="bio-row"><div class="bio-label">Kelas</div><div class="bio-colon">:</div><div class="bio-value">'+escapeHTML(siswa.kelas)+'</div></div>' + noteHtml + '</div>' +
                        '<div class="left-bottom">'+photoBlock+'<div class="sign-box"><div>'+escapeHTML(s.tempat_tgl_ttd)+'</div><div>Kepala Sekolah</div><div class="sign-area">'+stempelHtml+ttdHtml+'</div><div class="sign-name">'+escapeHTML(s.nama_kepsek)+'</div><div class="sign-nip">NIP '+escapeHTML(s.nip_kepsek)+'</div></div></div><div class="kt-motivasi">Semangat &amp; Sukses Dalam Mengikuti Ujian</div></div>' + rightSideHtml + '</div>';
                }
                html += '</div>';
            }
            c.innerHTML = html;
            
            if (kartuTema === 'desain-imut-2') { fitDesainImut2(); } else if (kartuTema === 'desain-imut') { fitDesainImut(); } else { fitKartuTeks(); if (!noJadwal) fitJadwal(); }
        }

        /* --- FUNGSI HALAMAN SK DAN PANITIA --- */
        function renderSKPage() {
            document.getElementById('skInstansi').value = dbSK.instansi || '';
            document.getElementById('skDinas').value = dbSK.dinas || '';
            document.getElementById('skSekolah').value = dbSK.sekolah || '';
            document.getElementById('skKecamatan').value = dbSK.kecamatan || '';
            document.getElementById('skAlamat').value = dbSK.alamat || '';
            document.getElementById('skEmail').value = dbSK.email || '';
            document.getElementById('skNomor').value = dbSK.nomor || '';
            document.getElementById('skTempatTgl').value = dbSK.tempat_tgl || '';
            document.getElementById('skKepsek').value = dbSK.nama_kepsek || '';
            document.getElementById('skNip').value = dbSK.nip_kepsek || '';
            document.getElementById('skLogoVal').value = dbSK.logo || '';
            if (dbSK.logo) document.getElementById('skLogoPreview').src = dbSK.logo;

            renderPanitiaTable();
            fillTeksSK();
        }

        window.saveSKSettings = function() {
            dbSK = {
                instansi: document.getElementById('skInstansi').value,
                dinas: document.getElementById('skDinas').value,
                sekolah: document.getElementById('skSekolah').value,
                kecamatan: document.getElementById('skKecamatan').value,
                alamat: document.getElementById('skAlamat').value,
                email: document.getElementById('skEmail').value,
                nomor: document.getElementById('skNomor').value,
                tempat_tgl: document.getElementById('skTempatTgl').value,
                nama_kepsek: document.getElementById('skKepsek').value,
                nip_kepsek: document.getElementById('skNip').value,
                logo: document.getElementById('skLogoVal').value,
                teks: dbSK.teks
            };
            
            if (typeof google !== 'undefined') gasRun('saveSK', sessionToken, dbSK).then(function(){ Swal.fire('Tersimpan', '', 'success'); });
            else { localStorage.setItem('dbSK', JSON.stringify(dbSK)); Swal.fire('Tersimpan', 'Pengaturan SK berhasil disimpan', 'success'); }
        };

        function renderPanitiaTable() {
            var c = document.getElementById('panitiaContainer');
            if(dbPanitia.length === 0) { c.innerHTML = '<div class="text-center py-4 text-muted">Belum ada data panitia</div>'; return; }
            
            var html = '<table class="table table-hover align-middle table-sm"><thead class="table-light"><tr><th>No</th><th>Nama & Gelar / NIP</th><th>Jabatan Dinas</th><th>Jabatan Panitia</th><th class="text-end">Aksi</th></tr></thead><tbody>';
            dbPanitia.forEach(function(p, i) {
                html += '<tr>' +
                    '<td>'+(i+1)+'</td>' +
                    '<td><strong>'+escapeHTML(p.nama)+'</strong><br><small class="text-muted">NIP. '+escapeHTML(p.nip)+'</small></td>' +
                    '<td>'+escapeHTML(p.jabatan_dinas)+'</td>' +
                    '<td>'+escapeHTML(p.jabatan_panitia)+'</td>' +
                    '<td class="text-end"><button class="btn btn-sm btn-light border text-danger" onclick="hapusPanitia('+p.id+')"><i class="fa-solid fa-trash"></i></button></td>' +
                    '</tr>';
            });
            html += '</tbody></table>';
            c.innerHTML = html;
        }

        window.openModalPanitia = function() {
            document.getElementById('pId').value = '';
            document.getElementById('pNama').value = '';
            document.getElementById('pNip').value = '';
            document.getElementById('pJabatanDinas').value = '';
            document.getElementById('pJabatanPanitia').value = '';
            new bootstrap.Modal(document.getElementById('modalPanitia')).show();
        };

        window.savePanitia = function() {
            var payload = {
                id: Date.now(),
                nama: document.getElementById('pNama').value,
                nip: document.getElementById('pNip').value,
                jabatan_dinas: document.getElementById('pJabatanDinas').value,
                jabatan_panitia: document.getElementById('pJabatanPanitia').value
            };
            dbPanitia.push(payload);
            
            if(typeof google !== 'undefined') gasRun('savePanitia', sessionToken, payload).then(function(){ renderPanitiaTable(); });
            else { localStorage.setItem('dbPanitia', JSON.stringify(dbPanitia)); renderPanitiaTable(); }
            
            bootstrap.Modal.getInstance(document.getElementById('modalPanitia')).hide();
        };

        window.hapusPanitia = function(id) {
            dbPanitia = dbPanitia.filter(function(x) { return x.id != id; });
            
            if(typeof google !== 'undefined') gasRun('deletePanitia', sessionToken, id).then(function(){ renderPanitiaTable(); });
            else { localStorage.setItem('dbPanitia', JSON.stringify(dbPanitia)); renderPanitiaTable(); }
        };

        /* ======================================================== 
           FUNGSI IMPORT EXCEL PANITIA (FITUR BARU)
           ======================================================== */
        window.downloadTemplatePanitia = function() {
            if (typeof XLSX === 'undefined') {
                Swal.fire('Error', 'Library Excel belum termuat, mohon refresh halaman.', 'error');
                return;
            }
            var ws_data = [
                ["Nama Lengkap & Gelar", "NIP (Isi \"-\" jika tidak ada)", "Jabatan Dinas / Sekolah", "Jabatan dalam Panitia"],
                ["Rohiman Supriyadi, S.Pd", "19800101 200501 1 001", "Kepala Sekolah", "Penanggung Jawab"],
                ["Budi Santoso, S.Pd", "19820202 200604 1 002", "Wakasek Kurikulum", "Ketua"],
                ["Siti Aminah, S.Pd", "-", "Guru", "Sekretaris"]
            ];
            var ws = XLSX.utils.aoa_to_sheet(ws_data);
            ws['!cols'] = [{wch: 35}, {wch: 25}, {wch: 25}, {wch: 25}];
            var wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Template Panitia");
            XLSX.writeFile(wb, "Template_Import_Panitia.xlsx");
        };

        window.uploadExcelPanitia = function(input) {
            if (typeof XLSX === 'undefined') {
                Swal.fire('Error', 'Library Excel belum termuat', 'error');
                return;
            }
            var file = input.files[0];
            if (!file) return;
            var reader = new FileReader();
            reader.onload = function(e) {
                var data = new Uint8Array(e.target.result);
                var workbook = XLSX.read(data, {type: 'array'});
                var firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                var jsonData = XLSX.utils.sheet_to_json(firstSheet, {header: 1});

                if (jsonData.length <= 1) {
                    Swal.fire('Error', 'Data Excel kosong atau format tidak sesuai.', 'error');
                    input.value = '';
                    return;
                }

                var newPanitia = [];
                for (var i = 1; i < jsonData.length; i++) {
                    var row = jsonData[i];
                    // Skip baris kosong
                    if (!row || row.length === 0 || (!row[0] && !row[1])) continue;
                    
                    newPanitia.push({
                        id: Date.now() + i,
                        nama: row[0] ? String(row[0]).trim() : "",
                        nip: row[1] ? String(row[1]).trim() : "-",
                        jabatan_dinas: row[2] ? String(row[2]).trim() : "-",
                        jabatan_panitia: row[3] ? String(row[3]).trim() : "-"
                    });
                }

                if (newPanitia.length > 0) {
                    dbPanitia = dbPanitia.concat(newPanitia);
                    if (typeof google !== 'undefined') {
                        // Loop simpan satu per satu ke database Google Sheets jika GAS terhubung
                        newPanitia.forEach(function(p) {
                            gasRun('savePanitia', sessionToken, p);
                        });
                    } else {
                        // Simpan ke local storage jika mode preview
                        localStorage.setItem('dbPanitia', JSON.stringify(dbPanitia));
                    }
                    renderPanitiaTable();
                    Swal.fire('Berhasil', newPanitia.length + ' data kepanitiaan berhasil diimpor.', 'success');
                }
                input.value = ''; // Reset input agar bisa upload file yang sama lagi
            };
            reader.readAsArrayBuffer(file);
        };
        /* ======================================================== */


        /* ================= PERSISTENSI & UNDUH ================= */
        function isGAS() { return typeof google !== 'undefined'; }
        function saveLocal(k, v) {
            try { localStorage.setItem(k, JSON.stringify(v)); }
            catch (e) { Swal.fire('Penyimpanan penuh', 'Data terlalu besar (biasanya karena foto). Perkecil ukuran foto.', 'warning'); }
        }
        function downloadBlob(blob, name) {
            var a = document.createElement('a'), url = URL.createObjectURL(blob);
            a.href = url; a.download = name; document.body.appendChild(a); a.click();
            setTimeout(function() { document.body.removeChild(a); URL.revokeObjectURL(url); }, 800);
        }
        function downloadXlsx(wb, name) {
            var out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
            downloadBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name);
        }
        function needXLSX() {
            if (typeof XLSX === 'undefined') { Swal.fire('Error', 'Library Excel belum termuat. Pastikan internet aktif lalu refresh.', 'error'); return true; }
            return false;
        }
        function ensureSiswa() { if (!isSiswaLoaded) { dbSiswa = JSON.parse(localStorage.getItem('dbSiswa')) || mockSiswa; isSiswaLoaded = true; } }
        function ensureJadwal() { if (!isJadwalLoaded) { dbJadwal = JSON.parse(localStorage.getItem('dbJadwal')) || mockJadwal; isJadwalLoaded = true; } }
        function commitSiswa() { if (!isGAS()) saveLocal('dbSiswa', dbSiswa); renderSiswa(); }
        function applyJadwalKelasMetadata() { var meta = JSON.parse(localStorage.getItem('dbJadwalKelas') || '{}'); dbJadwal.forEach(function(j) { if (!j.kelas) j.kelas = meta[String(j.id)] || 'pagi'; }); }
        function saveJadwalKelasMetadata() { var meta = JSON.parse(localStorage.getItem('dbJadwalKelas') || '{}'); dbJadwal.forEach(function(j) { meta[String(j.id)] = j.kelas || 'pagi'; }); saveLocal('dbJadwalKelas', meta); }
        function commitJadwal() { if (!isGAS()) saveLocal('dbJadwal', dbJadwal); saveJadwalKelasMetadata(); renderJadwal(); }
        function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
        function hideModal(id) { var m = bootstrap.Modal.getInstance(document.getElementById(id)); if (m) m.hide(); }

        /* ================= TEMPLATE EXCEL SISWA (.xlsx) ================= */
        window.downloadTemplateExcel = function() {
            if (needXLSX()) return false;
            var rows = [
                ['No Peserta', 'NISN', 'Nama Peserta', 'JK (L/P)', 'Tempat Lahir', 'Tanggal Lahir', 'Kelas'],
                ['2602126401', '3130369278', 'Aditia Ramadan', 'L', 'Bekasi', '11/07/2013', '6'],
                ['2602126402', '3130369279', 'Siti Nurhaliza', 'P', 'Bekasi', '03/02/2014', '6']
            ];
            var ws = XLSX.utils.aoa_to_sheet(rows);
            ws['!cols'] = [{ wch: 16 }, { wch: 16 }, { wch: 30 }, { wch: 10 }, { wch: 18 }, { wch: 16 }, { wch: 8 }];
            var info = XLSX.utils.aoa_to_sheet([
                ['PETUNJUK PENGISIAN'],
                ['1. Isi data mulai baris ke-2 pada sheet "Template Siswa". Jangan mengubah judul kolom.'],
                ['2. No Peserta juga menjadi nomor yang tercetak pada menu Cetak No Meja.'],
                ['3. JK diisi L atau P. Tanggal Lahir ditulis dd/mm/yyyy.'],
                ['4. Foto diimpor terpisah lewat ZIP: nama file foto = NISN (contoh 3130369278.jpg).']
            ]);
            info['!cols'] = [{ wch: 95 }];
            var wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Template Siswa');
            XLSX.utils.book_append_sheet(wb, info, 'Petunjuk');
            downloadXlsx(wb, 'Template_Import_Siswa.xlsx');
            return false;
        };

        function excelDate(v) {
            if (typeof v === 'number' && v > 20000 && typeof XLSX !== 'undefined' && XLSX.SSF) {
                var d = XLSX.SSF.parse_date_code(v);
                if (d) return String(d.d).padStart(2, '0') + '/' + String(d.m).padStart(2, '0') + '/' + d.y;
            }
            return String(v == null ? '' : v).trim();
        }

        function compressImageDataUrl(dataUrl, maxW, maxH, quality) {
            return new Promise(function(resolve) {
                var img = new Image();
                img.onload = function() {
                    var scale = Math.min(1, (maxW || 300) / img.width, (maxH || 400) / img.height);
                    var canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(img.width * scale));
                    canvas.height = Math.max(1, Math.round(img.height * scale));
                    var ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    try {
                        resolve(canvas.toDataURL('image/jpeg', quality || 0.82));
                    } catch (e) {
                        resolve(dataUrl);
                    }
                };
                img.onerror = function() { resolve(dataUrl); };
                img.src = dataUrl;
            });
        }

        function normalizePhotoKey(str) {
            return String(str == null ? '' : str).trim().toLowerCase();
        }

        function isIgnoredZipEntry(path) {
            var parts = String(path || '').split('/');
            var fileName = parts[parts.length - 1] || '';
            if (!fileName || fileName.charAt(0) === '.') return true;
            for (var i = 0; i < parts.length; i++) {
                if (parts[i] === '__MACOSX' || parts[i].charAt(0) === '.') return true;
            }
            return false;
        }

        window.importZipFoto = function(input) {
            var file = input && input.files ? input.files[0] : null;
            if (!file) return;
            if (typeof JSZip === 'undefined') {
                input.value = '';
                Swal.fire('Error', 'Library ZIP belum termuat. Pastikan koneksi internet aktif lalu refresh halaman.', 'error');
                return;
            }
            ensureSiswa();
            if (!dbSiswa || dbSiswa.length === 0) {
                input.value = '';
                Swal.fire('Data Siswa Kosong', 'Silakan isi atau impor data siswa terlebih dahulu sebelum mengunggah ZIP foto.', 'warning');
                return;
            }
            showFullPageLoading('Mengekstrak & mencocokkan foto dari ZIP...');
            JSZip.loadAsync(file).then(function(zip) {
                var entries = [];
                zip.forEach(function(relativePath, zipEntry) {
                    if (zipEntry.dir || isIgnoredZipEntry(relativePath)) return;
                    var baseName = relativePath.split('/').pop();
                    var match = baseName.match(/^(.+)\.(jpe?g|png|webp|bmp)$/i);
                    if (match) {
                        entries.push({
                            keyRaw: match[1].trim(),
                            ext: match[2].toLowerCase(),
                            entry: zipEntry
                        });
                    }
                });

                if (entries.length === 0) {
                    hideFullPageLoading();
                    Swal.fire('File Tidak Ditemukan', 'Tidak ada file gambar (.jpg, .jpeg, .png, .webp) di dalam file ZIP tersebut.', 'warning');
                    return;
                }

                var cocok = 0;
                var tidakCocok = [];
                var updatedStudents = [];

                var tasks = entries.map(function(item) {
                    var keyNorm = normalizePhotoKey(item.keyRaw);
                    var keyDigits = keyNorm.replace(/\s+/g, '');

                    var siswa = dbSiswa.find(function(x) {
                        var nisn = normalizePhotoKey(x.nisn).replace(/\s+/g, '');
                        var noPes = normalizePhotoKey(x.no_peserta).replace(/\s+/g, '');
                        var nama = normalizePhotoKey(x.nama);
                        return (nisn && (nisn === keyDigits)) ||
                               (noPes && (noPes === keyDigits)) ||
                               (nama && (nama === keyNorm));
                    });

                    if (!siswa) {
                        tidakCocok.push(item.keyRaw);
                        return Promise.resolve();
                    }

                    var mime = item.ext === 'png' ? 'image/png' : (item.ext === 'webp' ? 'image/webp' : 'image/jpeg');
                    return item.entry.async('base64').then(function(b64) {
                        var rawDataUrl = 'data:' + mime + ';base64,' + b64;
                        return compressImageDataUrl(rawDataUrl, 300, 400, 0.82);
                    }).then(function(compressedUrl) {
                        siswa.foto = compressedUrl;
                        cocok++;
                        updatedStudents.push(siswa);
                    });
                });

                return Promise.all(tasks).then(function() {
                    if (isGAS() && updatedStudents.length > 0) {
                        updatedStudents.forEach(function(st) {
                            gasRun('saveSiswa', sessionToken, st);
                        });
                    }
                    commitSiswa();
                    hideFullPageLoading();

                    if (cocok > 0) {
                        var pesan = '<b>' + cocok + '</b> foto berhasil dicocokkan dan disimpan.';
                        if (tidakCocok.length > 0) {
                            pesan += '<br><small class="text-muted">' + tidakCocok.length + ' file tidak cocok dengan NISN/No. Peserta/Nama siswa.</small>';
                        }
                        Swal.fire({ title: 'Berhasil!', html: pesan, icon: 'success' });
                    } else {
                        Swal.fire(
                            'Tidak Ada yang Cocok',
                            'Ditemukan ' + entries.length + ' foto di dalam folder ZIP, tetapi tidak ada nama file yang cocok dengan NISN, No. Peserta, atau Nama Siswa.',
                            'info'
                        );
                    }
                });
            }).catch(function(err) {
                hideFullPageLoading();
                Swal.fire('Gagal Membaca ZIP', 'Pastikan file berformat .zip yang valid (bukan .rar). Detail: ' + (err && err.message ? err.message : err), 'error');
            }).finally(function() {
                input.value = '';
            });
        };

        /* ================= CRUD SISWA ================= */
        window.openModalSiswa = function() {
            ['siswaId', 'sNoPeserta', 'sNISN', 'sNama', 'sJK', 'sTempatLahir', 'sTglLahir', 'sKelas', 'sFotoBase64', 'sFotoFile'].forEach(function(id) { document.getElementById(id).value = ''; });
            document.getElementById('previewFotoContainer').classList.add('d-none');
            document.getElementById('titleModalSiswa').innerText = 'Tambah Siswa';
            new bootstrap.Modal(document.getElementById('modalSiswa')).show();
        };
        window.editSiswa = function(id) {
            var s = dbSiswa.filter(function(x) { return x.id == id; })[0]; if (!s) return;
            document.getElementById('siswaId').value = s.id;
            document.getElementById('sNoPeserta').value = s.no_peserta || '';
            document.getElementById('sNISN').value = s.nisn || '';
            document.getElementById('sNama').value = s.nama || '';
            document.getElementById('sJK').value = s.jk || '';
            document.getElementById('sTempatLahir').value = s.tempat_lahir || '';
            document.getElementById('sTglLahir').value = s.tgl_lahir || '';
            document.getElementById('sKelas').value = s.kelas || '';
            document.getElementById('sFotoBase64').value = s.foto || '';
            document.getElementById('sFotoFile').value = '';
            document.getElementById('previewFoto').src = s.foto || '';
            document.getElementById('previewFotoContainer').classList.toggle('d-none', !s.foto);
            document.getElementById('titleModalSiswa').innerText = 'Edit Siswa';
            new bootstrap.Modal(document.getElementById('modalSiswa')).show();
        };
        window.handleFotoUpload = function(input) {
            var f = input.files && input.files[0]; if (!f) return;
            if (f.size > 2 * 1024 * 1024) { Swal.fire('Foto terlalu besar', 'Maksimal 2MB.', 'warning'); input.value = ''; return; }
            var r = new FileReader();
            r.onload = function(e) {
                document.getElementById('sFotoBase64').value = e.target.result;
                document.getElementById('previewFoto').src = e.target.result;
                document.getElementById('previewFotoContainer').classList.remove('d-none');
            };
            r.readAsDataURL(f);
        };
        window.saveSiswa = function() {
            ensureSiswa();
            var id = val('siswaId');
            var o = { id: id ? Number(id) : Date.now(), no_peserta: val('sNoPeserta'), nisn: val('sNISN'), nama: val('sNama'), jk: val('sJK'),
                tempat_lahir: val('sTempatLahir'), tgl_lahir: val('sTglLahir'), kelas: val('sKelas'), foto: document.getElementById('sFotoBase64').value };
            var idx = dbSiswa.findIndex(function(x) { return x.id == o.id; });
            if (idx >= 0) dbSiswa[idx] = o; else dbSiswa.push(o);
            if (isGAS()) gasRun('saveSiswa', sessionToken, o).then(function() { fetchSiswa(true); }); else commitSiswa();
            hideModal('modalSiswa');
        };
        window.hapusSiswa = function(id) {
            Swal.fire({ title: 'Hapus siswa ini?', icon: 'warning', showCancelButton: true, confirmButtonText: 'Hapus', cancelButtonText: 'Batal', confirmButtonColor: '#c23a4b' }).then(function(r) {
                if (!r.isConfirmed) return;
                dbSiswa = dbSiswa.filter(function(x) { return x.id != id; });
                if (isGAS()) gasRun('deleteSiswa', sessionToken, id).then(function() { renderSiswa(); }); else commitSiswa();
            });
        };

        /* ================= CRUD JADWAL ================= */
        window.updateHariTanggalJadwal = function() {
            var raw = val('jTanggal'); if (!raw) return;
            var d = new Date(raw + 'T12:00:00');
            var hari = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][d.getDay()];
            document.getElementById('jHari').value = hari;
            document.getElementById('jTahun').value = d.toLocaleDateString('id-ID',{day:'2-digit',month:'2-digit',year:'numeric'}).replace(/\//g,'-');
        };
        /* ===== CETAK JADWAL (PDF) — dibuat dari data Jadwal Ujian yang sudah diinput ===== */
        var CJ_KEY = 'cjSetting';
        var CJ_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        var CJ_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        var CJ_TMR = null;
        function cjEl(id) { return document.getElementById(id); }
        function cjUp(x) { return String(x == null ? '' : x).toUpperCase().trim(); }
        function cjParseTgl(s) {
            s = String(s || ''); var m = s.match(/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/), d = null;
            if (m) d = new Date(+m[3], +m[2] - 1, +m[1]);
            else { m = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) d = new Date(+m[1], +m[2] - 1, +m[3]); }
            return (d && !isNaN(d.getTime())) ? d : null;
        }
        function cjStart(p) { var m = String(p || '').match(/(\d{1,2})[.:](\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : 9999; }
        function cjWaktu(p) { return String(p || '').replace(/\s*[-–]\s*/, ' - ').trim(); }
        function cjLabelHari(d) {
            var h = String(d.hari || '').replace(/[,\s]+$/, '').trim();
            if (d.date) return CJ_HARI[d.date.getDay()] + ', ' + d.date.getDate() + ' ' + CJ_BULAN[d.date.getMonth()] + ' ' + d.date.getFullYear();
            return h;
        }
        function cjGroups(shift) {
            var list = (dbJadwal || []).filter(function(x) { return (x.kelas || 'pagi') === shift; });
            var groups = [], cur = null;
            list.forEach(function(it) {
                var d = cjParseTgl(it.tahun), hari = String(it.hari || '').replace(/[,\s]+$/, '').trim();
                var key = d ? 'D' + d.getTime() : (hari ? 'H' + hari.toLowerCase() : '');
                if (key) {
                    cur = groups.filter(function(g) { return g.key === key; })[0];
                    if (!cur) { cur = { key: key, date: d, hari: hari, items: [] }; groups.push(cur); }
                } else if (!cur) { cur = { key: '', date: null, hari: '', items: [] }; groups.push(cur); }
                cur.items.push(it);
            });
            return groups;
        }
        function cjDays(use) {
            var map = {}, list = [], seq = 0;
            ['pagi', 'siang'].forEach(function(s) {
                if (!use[s]) return;
                cjGroups(s).forEach(function(g) {
                    var k = g.key || ('X' + s), d = map[k];
                    if (!d) { d = map[k] = { key: k, date: g.date, hari: g.hari, seq: seq++, pagi: [], siang: [] }; list.push(d); }
                    d[s] = d[s].concat(g.items);
                });
            });
            list.forEach(function(d) {
                d.pagi.sort(function(a, b) { return cjStart(a.pukul) - cjStart(b.pukul); });
                d.siang.sort(function(a, b) { return cjStart(a.pukul) - cjStart(b.pukul); });
                d.R = Math.max(d.pagi.length, d.siang.length, 1);
            });
            list.sort(function(a, b) {
                if (a.date && b.date) return (a.date - b.date) || (a.seq - b.seq);
                if (a.date) return -1; if (b.date) return 1; return a.seq - b.seq;
            });
            return list;
        }
        function cjSplitKelas(v) { return String(v || '').split(/[,;\n]+/).map(function(x) { return x.trim(); }).filter(Boolean); }
        function cjDefaults() {
            var s = dbSekolah || {}, kec = cjUp(s.kecamatan);
            if (kec && !/^KEC/.test(kec)) kec = 'KECAMATAN ' + kec;
            return {
                judul: 'JADWAL ' + cjUp(s.judul2 || s.kegiatan || 'PENILAIAN'),
                sekolah: cjUp(s.nama),
                wilayah: [kec, cjUp(s.instansi).replace(/^PEMERINTAH\s+/, '')].filter(Boolean).join(' '),
                tahun: cjUp(s.judul3).replace(/\s*\/\s*/g, '/'),
                tempatTgl: s.tempat_tgl_ttd || '', mengetahui: 'Mengetahui,',
                jabatan: s.nama ? 'Kepala ' + s.nama : 'Kepala Sekolah',
                nama: s.nama_kepsek || '', nip: s.nip_kepsek || ''
            };
        }
        function cjLoadSetting() { try { return JSON.parse(localStorage.getItem(CJ_KEY) || '{}') || {}; } catch (e) { return {}; } }
        function cjSaveSetting() {
            var def = cjDefaults(), o = {};
            var cur = { judul: val('cjJudul'), wilayah: val('cjWilayah'), tahun: val('cjTahun'), kelasPagi: val('cjKelasPagi'), kelasSiang: val('cjKelasSiang'), kertas: val('cjKertas'), orient: val('cjOrient') };
            Object.keys(cur).forEach(function(k) { if (cur[k] !== '' && cur[k] !== def[k]) o[k] = cur[k]; });
            try { localStorage.setItem(CJ_KEY, JSON.stringify(o)); } catch (e) {}
        }
        function cjCfg() {
            return {
                judul: val('cjJudul'), sekolah: val('cjSekolah'), wilayah: val('cjWilayah'), tahun: val('cjTahun'),
                use: { pagi: cjEl('cjPagi').checked, siang: cjEl('cjSiang').checked },
                kelas: { pagi: cjSplitKelas(val('cjKelasPagi')), siang: cjSplitKelas(val('cjKelasSiang')) },
                tempatTgl: val('cjTempatTgl'), mengetahui: val('cjMengetahui'), jabatan: val('cjJabatan'), nama: val('cjNama'), nip: val('cjNIP'),
                ttdImg: cjEl('cjTtdImg').checked, kertas: val('cjKertas') || 'A4', orient: val('cjOrient') || 'landscape'
            };
        }
        function cjDims(cfg) {
            var mm = cfg.kertas === 'F4' ? [215, 330] : [210, 297];
            var w = cfg.orient === 'portrait' ? mm[0] : mm[1], h = cfg.orient === 'portrait' ? mm[1] : mm[0];
            return { mmW: w, mmH: h, w: w * 96 / 25.4, h: h * 96 / 25.4 };
        }
        function cjBuildHTML(cfg) {
            var E = escapeHTML, dm = cjDims(cfg);
            var shifts = ['pagi', 'siang'].filter(function(s) { return cfg.use[s]; }), G = shifts.length;
            var days = cjDays(cfg.use), total = 0;
            days.forEach(function(d) { total += d.R; });
            var anyNames = shifts.some(function(s) { return cfg.kelas[s].length > 0; }), hs = anyNames ? 2 : 1;
            var fs = total <= 10 ? 12 : total <= 14 ? 11 : total <= 20 ? 10 : 9;
            var colCount = 0; shifts.forEach(function(s) { colCount += cfg.kelas[s].length || 1; });
            if (cfg.orient === 'portrait') fs -= 1.5;
            if (colCount > 6) fs -= 1;
            if (colCount > 9) fs -= 1;
            fs = Math.max(fs, 7.5);
            var wNo = 4, wHari = cfg.orient === 'portrait' ? 15 : 15, wWk = cfg.orient === 'portrait' ? 13 : 11;
            var sumW = 0; shifts.forEach(function(s) { var n = cfg.kelas[s].length; sumW += n > 0 ? n : 3; });
            var unit = (100 - wNo - wHari - wWk * G) / (sumW || 1);
            var cg = '<col style="width:' + wNo + '%"><col style="width:' + wHari + '%">';
            shifts.forEach(function(s) {
                var n = cfg.kelas[s].length; cg += '<col style="width:' + wWk + '%">';
                if (n > 0) for (var i = 0; i < n; i++) cg += '<col style="width:' + unit + '%">'; else cg += '<col style="width:' + (unit * 3) + '%">';
            });
            var h1 = '<tr><th rowspan="' + hs + '">No</th><th rowspan="' + hs + '">Hari/Tanggal</th>', h2 = '<tr>';
            shifts.forEach(function(s) {
                var n = cfg.kelas[s].length;
                h1 += '<th rowspan="' + hs + '" class="wk">Waktu</th>';
                if (n > 0) { h1 += '<th colspan="' + n + '">Kelas</th>'; cfg.kelas[s].forEach(function(k) { h2 += '<th>' + E(k) + '</th>'; }); }
                else h1 += '<th rowspan="' + hs + '">Mata Pelajaran</th>';
            });
            h1 += '</tr>'; h2 += '</tr>';
            var body = '';
            days.forEach(function(d, di) {
                for (var r = 0; r < d.R; r++) {
                    body += '<tr class="' + (r === d.R - 1 ? 'last' : 'mid') + '">';
                    if (r === 0) body += '<td rowspan="' + d.R + '" class="rs">' + (di + 1) + '</td><td rowspan="' + d.R + '" class="rs">' + E(cjLabelHari(d)) + '</td>';
                    shifts.forEach(function(s) {
                        var it = d[s][r], n = cfg.kelas[s].length;
                        body += '<td class="wk' + (it ? '' : ' empty') + '">' + (it ? E(cjWaktu(it.pukul)) : '') + '</td>';
                        var m = it ? E(it.mapel || '') : '';
                        if (n > 0) for (var i = 0; i < n; i++) body += '<td>' + m + '</td>'; else body += '<td>' + m + '</td>';
                    });
                    body += '</tr>';
                }
            });
            var s0 = dbSekolah || {}, imgs = '';
            if (cfg.ttdImg) {
                if (s0.stempel) imgs += '<img class="stp" src="' + E(s0.stempel) + '" alt="">';
                if (s0.ttd) imgs += '<img class="ttd" src="' + E(s0.ttd) + '" alt="">';
            }
            var sig = '<div class="sig"><div class="sg">' +
                (cfg.tempatTgl ? '<div>' + E(cfg.tempatTgl) + '</div>' : '') +
                (cfg.mengetahui ? '<div>' + E(cfg.mengetahui) + '</div>' : '') +
                (cfg.jabatan ? '<div>' + E(cfg.jabatan) + '</div>' : '') +
                '<div class="space">' + imgs + '</div>' +
                (cfg.nama ? '<div class="nm">' + E(cfg.nama) + '</div>' : '') +
                (cfg.nip ? '<div>NIP : ' + E(cfg.nip) + '</div>' : '') + '</div></div>';
            var css = '@page{size:' + dm.mmW + 'mm ' + dm.mmH + 'mm;margin:10mm}' +
                '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;padding:0;background:#fff}' +
                'body{font-family:"Times New Roman",Times,"Liberation Serif",serif;color:#000;width:' + (dm.mmW - 20) + 'mm;padding:10mm;box-sizing:content-box;font-size:' + fs + 'pt}' +
                '@media print{body{width:auto;padding:0}}' +
                '.hd{text-align:center;font-weight:bold;line-height:1.25;margin-bottom:4mm}.t1{font-size:' + (fs + 2) + 'pt}.t2{font-size:' + (fs + 4) + 'pt}.t3{font-size:' + (fs + 1) + 'pt}.t4{font-size:' + (fs + 1) + 'pt}' +
                'table{width:100%;border-collapse:collapse;table-layout:fixed}thead{display:table-header-group}tr{page-break-inside:avoid;break-inside:avoid}' +
                'th,td{text-align:center;vertical-align:middle;padding:1.6mm 1mm;word-wrap:break-word;overflow-wrap:anywhere;line-height:1.2}' +
                'th{background:#d9d9d9;font-weight:bold;border:1px solid #000}' +
                'td{border-left:1px solid #000;border-right:1px solid #000;border-top:0;border-bottom:0;height:' + (fs <= 9 ? 7 : 8.5) + 'mm}' +
                'td.wk{background:#d9d9d9;white-space:nowrap}td.wk.empty{background:#d9d9d9}' +
                'tr.mid td:not(.rs){border-bottom:1px dashed #000}tr.last td,td.rs{border-bottom:1px solid #000}' +
                '.sig{display:flex;justify-content:flex-end;margin-top:8mm;page-break-inside:avoid;break-inside:avoid}.sg{width:36%;text-align:center;margin-right:6%;line-height:1.35}' +
                '.space{height:22mm;position:relative}.nm{font-weight:bold;text-decoration:underline}' +
                '.ttd{position:absolute;left:50%;top:0;height:22mm;transform:translateX(-50%)}.stp{position:absolute;left:6%;top:-2mm;height:22mm;opacity:.9}' +
                '.empty-msg{text-align:center;padding:30mm 0;font-family:Arial,sans-serif;color:#666}';
            var head = '<div class="hd">' + (cfg.judul ? '<div class="t1">' + E(cfg.judul) + '</div>' : '') + (cfg.sekolah ? '<div class="t2">' + E(cfg.sekolah) + '</div>' : '') +
                (cfg.wilayah ? '<div class="t3">' + E(cfg.wilayah) + '</div>' : '') + (cfg.tahun ? '<div class="t4">' + E(cfg.tahun) + '</div>' : '') + '</div>';
            var main = (!G || !days.length)
                ? '<div class="empty-msg">' + (!G ? 'Pilih minimal satu kelas (Pagi / Siang) untuk ditampilkan.' : 'Belum ada jadwal untuk kelas yang dipilih.') + '</div>'
                : '<table><colgroup>' + cg + '</colgroup><thead>' + h1 + (anyNames ? h2 : '') + '</thead><tbody>' + body + '</tbody></table>' + sig;
            return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Jadwal Ujian</title><style>' + css + '</style></head><body>' + head + main + '</body></html>';
        }
        function cjFit() {
            var wrap = cjEl('cjWrap'), f = cjEl('cjPreview'), sz = cjEl('cjSizer'); if (!wrap || !f || !sz) return;
            var w = parseFloat(f.style.width) || 1, h = parseFloat(f.style.height) || 0;
            var avail = Math.max(200, wrap.clientWidth - 22), k = Math.min(1, avail / w);
            f.style.transform = 'scale(' + k + ')'; sz.style.width = (w * k) + 'px'; sz.style.height = (h * k) + 'px';
        }
        function cjRenderNow(cb) {
            var f = cjEl('cjPreview'); if (!f) return;
            var cfg = cjCfg(), dm = cjDims(cfg);
            cjSaveSetting();
            f.style.width = dm.w + 'px'; f.style.height = dm.h + 'px';
            f.onload = function() {
                try { var hh = f.contentDocument.documentElement.scrollHeight; f.style.height = Math.max(hh, dm.h) + 'px'; } catch (e) {}
                cjFit(); if (typeof cb === 'function') cb();
            };
            var days = cjDays(cfg.use), rows = 0; days.forEach(function(d) { rows += d.R; });
            var info = cjEl('cjInfo'); if (info) info.textContent = days.length + ' hari ujian · ' + rows + ' baris jadwal';
            f.srcdoc = cjBuildHTML(cfg);
        }
        window.cjRender = function() { clearTimeout(CJ_TMR); CJ_TMR = setTimeout(function() { cjRenderNow(); }, 180); };
        window.cjPrint = function() {
            clearTimeout(CJ_TMR);
            cjRenderNow(function() {
                var f = cjEl('cjPreview');
                try { f.contentWindow.focus(); f.contentWindow.print(); }
                catch (e) { if (typeof Swal !== 'undefined') Swal.fire('Gagal membuka jendela cetak', 'Coba lagi atau tekan Ctrl+P.', 'error'); }
            });
        };
        function cjEnsureSekolah(cb) {
            if (isSekolahLoaded) { cb(); return; }
            if (!isGAS()) { try { dbSekolah = JSON.parse(localStorage.getItem('dbSekolah')) || mockSekolah; } catch (e) { dbSekolah = mockSekolah; } isSekolahLoaded = true; cb(); return; }
            gasRun('getSekolah', sessionToken).then(function(res) { if (res && res.success) { dbSekolah = res.data || {}; isSekolahLoaded = true; } cb(); }).catch(function() { cb(); });
        }
        window.openCetakJadwal = function() {
            ensureJadwal();
            if (!dbJadwal || !dbJadwal.length) { if (typeof Swal !== 'undefined') Swal.fire('Belum ada jadwal', 'Tambahkan jadwal ujian terlebih dahulu, lalu cetak.', 'info'); else alert('Belum ada jadwal ujian.'); return; }
            cjEnsureSekolah(function() {
                var d = cjDefaults(), sv = cjLoadSetting();
                function set(id, v) { var e = cjEl(id); if (e) e.value = v == null ? '' : v; }
                set('cjJudul', sv.judul || d.judul); set('cjSekolah', d.sekolah); set('cjWilayah', sv.wilayah || d.wilayah); set('cjTahun', sv.tahun || d.tahun);
                set('cjKelasPagi', sv.kelasPagi || ''); set('cjKelasSiang', sv.kelasSiang || '');
                set('cjTempatTgl', d.tempatTgl); set('cjMengetahui', d.mengetahui); set('cjJabatan', d.jabatan); set('cjNama', d.nama); set('cjNIP', d.nip);
                set('cjKertas', sv.kertas || 'A4'); set('cjOrient', sv.orient || 'landscape');
                var nPagi = dbJadwal.filter(function(x) { return (x.kelas || 'pagi') === 'pagi'; }).length;
                var nSiang = dbJadwal.filter(function(x) { return (x.kelas || 'pagi') === 'siang'; }).length;
                cjEl('cjPagi').checked = nPagi > 0; cjEl('cjSiang').checked = nSiang > 0;
                var s = dbSekolah || {}; cjEl('cjTtdImg').checked = false; cjEl('cjTtdWrap').style.display = (s.ttd || s.stempel) ? '' : 'none';
                var hint = cjEl('cjHintKelas'), kl = [];
                try { if (!isSiswaLoaded && !isGAS()) ensureSiswa(); if (isSiswaLoaded) kl = kelasUnik((dbSiswa || []).map(function(x) { return x.kelas; })); } catch (e) {}
                if (hint) hint.innerHTML = (kl.length ? 'Kelas pada data siswa: <b>' + kl.map(escapeHTML).join(', ') + '</b>. ' : '') + 'Kosongkan nama kelas untuk menampilkan satu kolom &quot;Mata Pelajaran&quot;.';
                var modalEl = cjEl('modalCetakJadwal');
                if (!modalEl.getAttribute('data-cj')) { modalEl.setAttribute('data-cj', '1'); modalEl.addEventListener('shown.bs.modal', cjFit); window.addEventListener('resize', cjFit); }
                new bootstrap.Modal(modalEl).show();
                cjRenderNow();
            });
        };

        window.openModalJadwal = function() {
            ['jId','jHari','jTahun','jTanggal','jPukul','jJamMulai','jJamSelesai','jMapel'].forEach(function(id) { var el=document.getElementById(id); if(el) el.value=''; });
            document.getElementById('jKelas').value = jadwalKelasAktif;
            document.getElementById('titleModalJadwal').innerText = 'Tambah Jadwal - Kelas ' + (jadwalKelasAktif === 'pagi' ? 'Pagi' : 'Siang');
            new bootstrap.Modal(document.getElementById('modalJadwal')).show();
        };
        window.editJadwal = function(id) {
            var item = dbJadwal.find(function(x){return x.id==id;}); if(!item) return;
            document.getElementById('jId').value=item.id;
            document.getElementById('jKelas').value=item.kelas || 'pagi';
            document.getElementById('jHari').value=item.hari || '';
            document.getElementById('jTahun').value=item.tahun || '';
            var dateMatch=String(item.tahun||'').match(/(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
            if(dateMatch) document.getElementById('jTanggal').value=dateMatch[3]+'-'+dateMatch[2].padStart(2,'0')+'-'+dateMatch[1].padStart(2,'0');
            var tm=String(item.pukul||'').match(/(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})/);
            if(tm){document.getElementById('jJamMulai').value=tm[1].padStart(2,'0')+':'+tm[2];document.getElementById('jJamSelesai').value=tm[3].padStart(2,'0')+':'+tm[4];}
            document.getElementById('jMapel').value=item.mapel||'';
            document.getElementById('titleModalJadwal').innerText='Edit Jadwal - Kelas '+((item.kelas||'pagi')==='siang'?'Siang':'Pagi');
            new bootstrap.Modal(document.getElementById('modalJadwal')).show();
        };
        window.saveJadwal = function() {
            ensureJadwal(); updateHariTanggalJadwal();
            var mulai=val('jJamMulai'), selesai=val('jJamSelesai');
            if(!mulai||!selesai||selesai<=mulai){ if(typeof Swal!=='undefined') Swal.fire('Periksa waktu','Jam selesai harus setelah jam mulai.','warning'); else alert('Jam selesai harus setelah jam mulai.'); return; }
            var idVal=val('jId'), id=idVal?Number(idVal):Date.now();
            var o = { id:id, kelas: val('jKelas') || jadwalKelasAktif, hari: val('jHari'), tahun: val('jTahun'), pukul: mulai.replace(':','.')+'-'+selesai.replace(':','.'), mapel: val('jMapel') };
            if(idVal){var ix=dbJadwal.findIndex(function(x){return x.id==idVal;});if(ix>=0)dbJadwal[ix]=o;}
            else dbJadwal.push(o);
            if (isGAS()) gasRun('saveJadwal', sessionToken, o).then(function() { saveJadwalKelasMetadata(); fetchJadwal(true); }).catch(function(e){console.error(e);}); else commitJadwal();
            hideModal('modalJadwal');
        };
        window.hapusJadwal = function(id) {
            dbJadwal = dbJadwal.filter(function(x) { return x.id != id; });
            if (isGAS()) gasRun('deleteJadwal', sessionToken, id).then(function() { saveJadwalKelasMetadata(); renderJadwal(); }); else commitJadwal();
        };

        /* ================= SIMPAN DATA SEKOLAH ================= */
        window.saveSekolah = function() {
            dbSekolah = Object.assign({}, dbSekolah, {
                instansi: val('kInstansi'), dinas: val('kDinas'), nama: val('kNama'), kecamatan: val('kKecamatan'), alamat: val('kAlamat'),
                judul1: val('kJudul1'), judul2: val('kJudul2'), judul3: (val('kTahun') ? 'TAHUN PELAJARAN ' + val('kTahun') : val('kJudul3')), tahun_pelajaran: val('kTahun'),
                tempat_tgl_ttd: val('kTTDText'), nama_kepsek: val('kKepsek'), nip_kepsek: val('kNip'),
                logo: document.getElementById('kLogo').value, stempel: document.getElementById('kStempel').value, ttd: document.getElementById('kTTD').value
            });
            if (isGAS()) gasRun('saveSekolah', sessionToken, dbSekolah).then(function() { Swal.fire('Tersimpan', '', 'success'); });
            else { saveLocal('dbSekolah', dbSekolah); Swal.fire('Tersimpan', 'Data sekolah berhasil disimpan', 'success'); }
        };

        /* ================= TEKS SK YANG BISA DIEDIT ================= */
        var DEF_TEKS = {
            kegiatan: 'PEMBENTUKAN PANITIA SUMATIF AKHIR SEMESTER (SAS)',
            tahun: '2026/2027',
            lampiran: 'SUSUNAN KEPANITIAAN SUMATIF AKHIR SEMESTER (SAS)',
            menimbang: 'Bahwa dalam rangka mengevaluasi pencapaian kompetensi dan hasil belajar peserta didik pada akhir semester, perlu diselenggarakan Sumatif Akhir Semester (SAS);\nBahwa agar pelaksanaan Sumatif Akhir Semester dapat berjalan dengan tertib, lancar, dan terkoordinasi dengan baik, dipandang perlu untuk membentuk Panitia Penyelenggara;\nBahwa berdasarkan pertimbangan sebagaimana dimaksud pada huruf a dan huruf b, perlu menetapkan Keputusan Kepala Sekolah tentang Pembentukan Panitia Sumatif Akhir Semester.',
            mengingat: 'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;\nPeraturan Pemerintah Nomor 4 Tahun 2022 tentang Perubahan atas Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan;\nPeraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Nomor 21 Tahun 2022 tentang Standar Penilaian Pendidikan;\nKalender Akademik Tahun Pelajaran {TAHUN}.',
            memperhatikan: 'Hasil Keputusan Rapat Dewan Guru dan Komite Sekolah pada tanggal {TANGGAL}.',
            keputusan: 'Membentuk Susunan Panitia Sumatif Akhir Semester sebagaimana tercantum dalam lampiran keputusan ini;\nMenugaskan kepada panitia sebagaimana dimaksud pada butir PERTAMA untuk melaksanakan tugas sesuai dengan kewajibannya;\nSegala biaya yang timbul akibat pelaksanaan keputusan ini dibebankan pada anggaran yang sesuai;\nKeputusan ini mulai berlaku pada tanggal ditetapkan dengan ketentuan akan diperbaiki sebagaimana mestinya apabila terdapat kekeliruan.'
        };
        var TEKS_IDS = { kegiatan: 'tkKegiatan', tahun: 'tkTahun', lampiran: 'tkLampiran', menimbang: 'tkMenimbang', mengingat: 'tkMengingat', memperhatikan: 'tkMemperhatikan', keputusan: 'tkKeputusan' };
        function getTeks() {
            var saved = dbSK.teks || null;
            if (!saved) { try { saved = JSON.parse(localStorage.getItem('dbSKTeks')); } catch (e) {} }
            return Object.assign({}, DEF_TEKS, saved || {});
        }
        window.fillTeksSK = function() {
            var t = getTeks();
            Object.keys(TEKS_IDS).forEach(function(k) { var el = document.getElementById(TEKS_IDS[k]); if (el) el.value = t[k]; });
        };
        window.saveTeksSK = function() {
            var t = {};
            Object.keys(TEKS_IDS).forEach(function(k) { t[k] = document.getElementById(TEKS_IDS[k]).value; });
            dbSK.teks = t; saveLocal('dbSKTeks', t);
            if (isGAS()) gasRun('saveSK', sessionToken, dbSK).catch(function() {});
            Swal.fire('Tersimpan', 'Teks SK berhasil disimpan dan akan dipakai pada cetak SK.', 'success');
        };
        window.resetTeksSK = function() {
            Swal.fire({ title: 'Kembalikan teks SK ke bawaan?', icon: 'question', showCancelButton: true, confirmButtonText: 'Ya, kembalikan', cancelButtonText: 'Batal' }).then(function(r) {
                if (!r.isConfirmed) return;
                delete dbSK.teks; localStorage.removeItem('dbSKTeks'); fillTeksSK();
            });
        };

        var ORDINAL = ['PERTAMA', 'KEDUA', 'KETIGA', 'KEEMPAT', 'KELIMA', 'KEENAM', 'KETUJUH', 'KEDELAPAN', 'KESEMBILAN', 'KESEPULUH'];
        function lines(t) { return String(t || '').split(/\r?\n/).map(function(x) { return x.trim(); }).filter(Boolean); }

        window.renderCetakSK = function() {
            var T = getTeks();
            var splitTgl = dbSK.tempat_tgl ? dbSK.tempat_tgl.split(',') : ['..................', '..................'];
            var tempat = splitTgl[0].trim(), tgl = splitTgl[1] ? splitTgl[1].trim() : '..................';
            function fx(s) {
                return escapeHTML(s).replace(/\{SEKOLAH\}/g, escapeHTML(dbSK.sekolah || '')).replace(/\{NOMOR\}/g, escapeHTML(dbSK.nomor || '')).replace(/\{TANGGAL\}/g, escapeHTML(tgl)).replace(/\{TEMPAT\}/g, escapeHTML(tempat)).replace(/\{TAHUN\}/g, escapeHTML(T.tahun));
            }
            function list(txt, abc) {
                return '<table>' + lines(txt).map(function(l, i) {
                    return '<tr><td style="width:22px;">' + (abc ? String.fromCharCode(97 + i) : (i + 1)) + '.</td><td>' + fx(l) + '</td></tr>';
                }).join('') + '</table>';
            }
            var logoHtml = dbSK.logo ? '<img src="' + escapeHTML(dbSK.logo) + '" class="sk-logo">' : '';
            var nipText = dbSK.nip_kepsek && dbSK.nip_kepsek !== '-' ? 'NIP. ' + escapeHTML(dbSK.nip_kepsek) : '';
            var ttd = '<div class="sk-ttd-container"><div class="sk-ttd-box">##TETAP##Kepala Sekolah,<br><br><br><br><br><strong>' + escapeHTML(dbSK.nama_kepsek || '..........................') + '</strong><br>' + nipText + '</div></div>';
            var rows = dbPanitia.map(function(p, i) {
                return '<tr><td style="text-align:center;">' + (i + 1) + '</td><td>' + escapeHTML(p.nama) + '<br>NIP. ' + escapeHTML(p.nip) + '</td><td>' + escapeHTML(p.jabatan_dinas) + '</td><td>' + escapeHTML(p.jabatan_panitia) + '</td></tr>';
            }).join('');
            var keputusan = lines(T.keputusan).map(function(l, i) {
                return '<tr><td class="sk-col-1">' + (ORDINAL[i] || ('KE-' + (i + 1))) + '</td><td class="sk-col-2">:</td><td class="sk-col-3">' + fx(l) + '</td></tr>';
            }).join('');

            var html =
            '<div class="page-f4"><div class="sk-header-container">' + logoHtml + '<div class="sk-kop-text">' +
                '<div class="sk-kop-1">' + escapeHTML(dbSK.instansi || '') + '</div><div class="sk-kop-2">' + escapeHTML(dbSK.dinas || '') + '</div>' +
                '<div class="sk-kop-3">' + escapeHTML(dbSK.sekolah || '') + '</div><div class="sk-kop-4">' + escapeHTML(dbSK.kecamatan || '') + '</div>' +
                '<div class="sk-kop-5">' + escapeHTML(dbSK.alamat || '') + '</div><div class="sk-kop-6">' + escapeHTML(dbSK.email || '') + '</div></div></div>' +
            '<div class="sk-title">KEPUTUSAN KEPALA ' + escapeHTML(dbSK.sekolah || 'SEKOLAH') + '<br>NOMOR : ' + escapeHTML(dbSK.nomor || '......................') + '<br>TENTANG<br>' + fx(T.kegiatan) + '<br>TAHUN PELAJARAN ' + escapeHTML(T.tahun) + '</div>' +
            '<table class="sk-body-table">' +
                '<tr><td class="sk-col-1">Menimbang</td><td class="sk-col-2">:</td><td class="sk-col-3">' + list(T.menimbang, true) + '</td></tr>' +
                '<tr><td class="sk-col-1"><br>Mengingat</td><td class="sk-col-2"><br>:</td><td class="sk-col-3"><br>' + list(T.mengingat, false) + '</td></tr>' +
                '<tr><td class="sk-col-1"><br>Memperhatikan</td><td class="sk-col-2"><br>:</td><td class="sk-col-3"><br>' + fx(T.memperhatikan) + '</td></tr>' +
            '</table>' +
            '<div class="sk-title" style="margin-top:5mm; margin-bottom:5mm;">MEMUTUSKAN:</div>' +
            '<table class="sk-body-table"><tr><td class="sk-col-1">Menetapkan</td><td class="sk-col-2">:</td><td class="sk-col-3"></td></tr>' + keputusan + '</table>' +
            ttd.replace('##TETAP##', 'Ditetapkan di : ' + escapeHTML(tempat) + '<br>Pada Tanggal : ' + escapeHTML(tgl) + '<br>') + '</div>' +

            '<div class="page-f4" style="page-break-before: always;"><div class="sk-lampiran-header"><table>' +
                '<tr><td>Lampiran Keputusan Kepala</td><td>: ' + escapeHTML(dbSK.sekolah || '') + '</td></tr>' +
                '<tr><td>Nomor</td><td>: ' + escapeHTML(dbSK.nomor || '') + '</td></tr>' +
                '<tr><td>Tanggal</td><td>: ' + escapeHTML(tgl) + '</td></tr></table></div>' +
            '<div class="lampiran-title">' + fx(T.lampiran) + '<br>TAHUN PELAJARAN ' + escapeHTML(T.tahun) + '<br>' + escapeHTML(dbSK.sekolah || '') + '</div>' +
            '<table class="table-panitia"><thead><tr><th style="width:5%;">No</th><th style="width:35%;">Nama Lengkap & Gelar / NIP</th><th style="width:30%;">Jabatan Dinas / Sekolah</th><th style="width:30%;">Jabatan dalam Panitia</th></tr></thead><tbody>' + rows + '</tbody></table>' +
            ttd.replace('##TETAP##', '') + '</div>';
            document.getElementById('cetakSKContainer').innerHTML = html;
            fitSKHalaman1();
        };
        /* Halaman 1 SK (F4) dipadatkan otomatis agar tanda tangan Kepala Sekolah tidak pindah ke halaman 2 */
        function fitSKHalaman1() {
            var cont = document.getElementById('cetakSKContainer'); if (!cont) return;
            var pg = cont.querySelector('.page-f4'); if (!pg) return;
            var H = 329 / 25.4 * 96;
            var steps = [['12pt', '1.5', '15mm', '15mm', '10mm'], ['12pt', '1.4', '12mm', '12mm', '8mm'], ['11.5pt', '1.35', '10mm', '10mm', '7mm'], ['11pt', '1.3', '8mm', '8mm', '6mm'], ['10.5pt', '1.25', '7mm', '6mm', '5mm'], ['10pt', '1.2', '6mm', '5mm', '4mm'], ['9.5pt', '1.15', '5mm', '4mm', '3mm']];
            for (var i = 0; i < steps.length; i++) {
                pg.style.setProperty('--skfs', steps[i][0]); pg.style.setProperty('--sklh', steps[i][1]); pg.style.setProperty('--sktm', steps[i][2]);
                pg.style.setProperty('--sktt', steps[i][3]); pg.style.setProperty('--sktb', steps[i][4]);
                pg.style.minHeight = '329mm';
                if (pg.offsetHeight <= H + 1) break;
            }
        }

        /* ================= DASHBOARD (DIKELOMPOKKAN) ================= */
        function renderDashboard() {
            var nama = (currentUser && currentUser.fullname) ? escapeHTML(currentUser.fullname) : 'Pengguna';
            var jam = new Date().getHours();
            var sapa = jam < 11 ? 'Selamat pagi' : (jam < 15 ? 'Selamat siang' : (jam < 18 ? 'Selamat sore' : 'Selamat malam'));
            var tgl = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
            var nS = dbSiswa.length, nJ = dbJadwal.length, nP = dbPanitia.length;
            if (!isGAS()) {
                try {
                    if (!isSiswaLoaded) nS = (JSON.parse(localStorage.getItem('dbSiswa')) || mockSiswa).length;
                    if (!isJadwalLoaded) nJ = (JSON.parse(localStorage.getItem('dbJadwal')) || mockJadwal).length;
                    if (!isSKLoaded) nP = (JSON.parse(localStorage.getItem('dbPanitia')) || mockPanitia).length;
                } catch (e) {}
            }
            var modeTeks = (modeKartu === 'tanpa' ? 'Tanpa foto' : 'Dengan foto') + '<br><small>' + (modeJadwal === 'tanpa_jadwal' ? 'Tanpa jadwal' : 'Dengan jadwal') + '</small>';
            function stat(cls, ic, v, l, st) { return '<div class="col-md-6 col-xl-3 mb-3"><div class="stat-card"><div class="stat-icon ' + cls + '"><i class="fa-solid ' + ic + '"></i></div><div><div class="stat-value" style="' + (st || '') + '">' + v + '</div><div class="stat-label">' + l + '</div></div></div></div>'; }
            function tile(pg, ic, t, s) { return '<div class="col-md-6 col-xl mb-3"><div class="quick-tile" onclick="showPage(\'' + pg + '\')"><i class="fa-solid ' + ic + ' qt-icon"></i><div><strong>' + t + '</strong><span>' + s + '</span></div></div></div>'; }
            function grp(t, sub, tiles) { return '<div class="col-12"><div class="qa-head">' + t + ' <small>' + sub + '</small></div></div>' + tiles; }
            document.getElementById('dashboardContainer').innerHTML =
                '<div class="col-12 mb-4"><div class="hero-banner"><small class="hero-date">' + tgl + '</small><h2>' + sapa + ', ' + nama + '</h2><p>Kelola data peserta, jadwal ujian, serta pencetakan kartu dan SK Kepanitiaan dalam satu panel yang rapi.</p><button class="btn btn-warning fw-bold px-4" onclick="showPage(\'cetak\')"><i class="fa-solid fa-print me-2"></i>Cetak Kartu Ujian</button><div class="hero-media"><a href="https://freeimage.host/i/ofxCnLl" target="_blank" rel="noopener noreferrer" aria-label="Buka gambar dashboard"><img src="https://iili.io/ofxCnLl.md.png" alt="Ilustrasi dashboard aplikasi kartu ujian" loading="eager" decoding="async" referrerpolicy="no-referrer"></a></div></div></div>' +
                stat('i-indigo', 'fa-users', nS, 'Total siswa') + stat('i-jade', 'fa-calendar-check', nJ, 'Mata pelajaran terjadwal') +
                stat('i-amber', 'fa-people-group', nP, 'Anggota panitia') + stat('i-indigo', 'fa-id-card', modeTeks, 'Mode kartu aktif', 'font-size:1rem;line-height:1.3;') +
                grp('Data Master', 'Kelola data dasar', tile('sekolah', 'fa-school', 'Data Sekolah', 'Kop, judul, TTD & stempel') + tile('siswa', 'fa-users', 'Data Siswa', 'Impor Excel dan foto') + tile('jadwal', 'fa-calendar-alt', 'Jadwal Ujian', 'Mapel dan waktu') + tile('panitia', 'fa-people-group', 'Data Panitia', 'Susunan panitia & pengawas')) +
                grp('Pencetakan Ujian', 'Kartu dan nomor peserta', tile('cetak', 'fa-print', 'Cetak Kartu', 'Kartu 10,5 × 8,5 cm, 4 per halaman') + tile('cetak-presisi', 'fa-id-badge', 'Cetak No Meja', 'Presisi F4/Folio') + tile('cetak-ljk', 'fa-file-pen', 'Cetak LJK', 'Lembar jawaban komputer A4') + tile('cetak-denah', 'fa-chair', 'Cetak Denah', 'Album, denah & daftar hadir F4')) +
                grp('Kepanitiaan', 'Surat keputusan panitia', tile('sk', 'fa-file-signature', 'Data SK Panitia', 'Kop, identitas & teks SK') + tile('cetak-sk', 'fa-file-contract', 'Cetak SK Panitia', 'Pratinjau F4/Folio') + tile('cetak-panitia', 'fa-address-card', 'ID Card Panitia', 'Kartu 10,5 x 8,5 cm (cardcase)')) + grp('Administrasi Kegiatan', 'Berita acara dan kehadiran', tile('cetak-ba', 'fa-file-lines', 'Berita Acara', 'Otomatis sesuai jenis kegiatan') + tile('cetak-hadir-panitia', 'fa-clipboard-user', 'Daftar Hadir Panitia', 'Tanda tangan panitia dari Data SK') + tile('cetak-pos', 'fa-diagram-project', 'POS Kegiatan', 'Prosedur standar, unduh Word F4'));
        }

        /* ================= IMPOR EXCEL SISWA: SEMUA BARIS MASUK ================= */
        window.uploadExcel = function(input) {
            if (needXLSX()) return;
            var file = input.files[0]; if (!file) return;
            var reader = new FileReader();
            reader.onload = function(e) {
                try {
                    var wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
                    var rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
                    var hr = 0;
                    for (var k = 0; k < Math.min(rows.length, 10); k++) {
                        var t = rows[k].map(normalizeHeaderName).join('|');
                        if (t.indexOf('nisn') > -1 || t.indexOf('nama') > -1) { hr = k; break; }
                    }
                    var h = (rows[hr] || []).map(function(x) { return String(x || ''); });
                    var iNo = findColumnIndex(h, ['no peserta', 'nomor peserta', 'no_peserta', 'nopeserta'], 0);
                    var iNisn = findColumnIndex(h, ['nisn', 'nis'], 1);
                    var iNama = findColumnIndex(h, ['nama peserta', 'nama', 'nama siswa', 'nama lengkap'], 2);
                    var iJk = findColumnIndex(h, ['jk l p', 'jk', 'jenis kelamin', 'l p'], 3);
                    var iTmp = findColumnIndex(h, ['tempat lahir', 'tempat'], 4);
                    var iTgl = findColumnIndex(h, ['tanggal lahir', 'tgl lahir'], 5);
                    var iKls = findColumnIndex(h, ['kelas', 'rombel'], 6);
                    var data = [];
                    rows.slice(hr + 1).forEach(function(r, i) {
                        if (!r.some(function(c) { return String(c == null ? '' : c).trim() !== ''; })) return;
                        var c = function(ix) { return ix > -1 && r[ix] != null ? String(r[ix]).trim() : ''; };
                        data.push({ id: Date.now() + i, no_peserta: c(iNo), nisn: c(iNisn), nama: c(iNama), jk: c(iJk).toUpperCase().charAt(0),
                            tempat_lahir: c(iTmp), tgl_lahir: excelDate(r[iTgl]), kelas: c(iKls), foto: '' });
                    });
                    input.value = '';
                    if (!data.length) { Swal.fire('Error', 'Tidak ada baris data pada file Excel.', 'error'); return; }
                    ensureSiswa();
                    var finish = function(replace) {
                        if (replace) {
                            data.forEach(function(d) { var o = dbSiswa.filter(function(x) { return d.nisn && String(x.nisn) === d.nisn; })[0]; if (o) d.foto = o.foto || ''; });
                            if (isGAS()) dbSiswa.forEach(function(o) { gasRun('deleteSiswa', sessionToken, o.id); });
                            dbSiswa = data;
                        } else { dbSiswa = dbSiswa.concat(data); }
                        if (isGAS()) data.forEach(function(d) { gasRun('saveSiswa', sessionToken, d); });
                        commitSiswa();
                        Swal.fire('Berhasil', data.length + ' dari ' + data.length + ' baris data peserta didik berhasil diimpor.', 'success');
                    };
                    if (!dbSiswa.length) return finish(false);
                    Swal.fire({ title: 'Impor ' + data.length + ' siswa', text: 'Sudah ada ' + dbSiswa.length + ' data siswa. Pilih cara impor:', icon: 'question',
                        showCancelButton: true, showDenyButton: true, confirmButtonText: 'Tambahkan', denyButtonText: 'Ganti semua', cancelButtonText: 'Batal' })
                        .then(function(r) { if (r.isConfirmed) finish(false); else if (r.isDenied) finish(true); });
                } catch (err) { Swal.fire('Error', 'File tidak dapat dibaca: ' + err.message, 'error'); input.value = ''; }
            };
            reader.readAsArrayBuffer(file);
        };

        /* ================= CETAK LJK ================= */
        var LJK_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
        function ljkRng(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
        function ljkCol(rows) { return '<div class="omr-col"><div class="omr-box-input"></div>' + rows.map(function(v) { return '<div class="omr-circle">' + v + '</div>'; }).join('') + '</div>'; }
        function ljkSet(id, html) { document.getElementById(id).innerHTML = html; }
        function ljkMany(n, rows) { var h = ''; for (var i = 0; i < n; i++) h += ljkCol(rows); return h; }
        function ljkText(cls, txt) { document.querySelectorAll('.' + cls).forEach(function(el) { el.textContent = txt; }); }
        window.ljkSync = function() {
            var sch = val('ljkSekolah'), sub = val('ljkSub');
            ljkText('ljk-o-judul', val('ljkJudul')); ljkText('ljk-o-jenis', val('ljkJenis'));
            ljkText('ljk-o-sekolah', sch); ljkText('ljk-o-sub', sub); ljkText('ljk-o-sub2', sub + ' - LEMBAR URAIAN/ESSAY');
        };
        window.ljkAnswers = function() {
            var n = parseInt(document.getElementById('ljkJumlah').value, 10) || 50, html = '';
            for (var c = 0; c < n / 10; c++) {
                html += '<div class="answer-col">';
                for (var i = 1; i <= 10; i++) {
                    html += '<div class="q-row"><div class="q-num">' + (c * 10 + i) + '.</div><div class="q-options">' +
                        ['A', 'B', 'C', 'D'].map(function(o) { return '<div class="q-opt-circle">' + o + '</div>'; }).join('') + '</div></div>';
                }
                html += '</div>';
            }
            ljkSet('ljk-answer-grid', html);
        };
        window.renderLJK = function() {
            var d = ljkRng(10);
            ljkSet('ljk-name-grid', ljkMany(18, LJK_ALPHA));
            ljkSet('ljk-no-grid', ljkMany(10, d));
            ljkSet('ljk-tgl', ljkCol(ljkRng(4)) + ljkCol(d));
            ljkSet('ljk-bln', ljkCol([0, 1]) + ljkCol(d));
            ljkSet('ljk-thn', ljkCol(d) + ljkCol(d));
            ljkAnswers(); ljkSync();
        };

        /* ================= CETAK LJK PRESISI A4 (DOKUMEN CETAK TERPISAH) ================= */
        var LJK_MARK = '/* ================= LJK (scoped) ================= */';
        function ljkCss() {
            var out = '';
            document.querySelectorAll('style').forEach(function(st) { if (st.textContent.indexOf(LJK_MARK) > -1) out = st.textContent.split(LJK_MARK)[1]; });
            return out;
        }
        window.ljkPrintHTML = function() {
            var pages = document.getElementById('ljk-pages').innerHTML;
            return '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>LJK</title><style>' + ljkCss() +
                '@page{size:210mm 297mm;margin:0}' +
                'html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
                '#page-cetak-ljk{display:block}' +
                '.ljk-stage{display:block!important;background:#fff!important;padding:0!important;border-radius:0!important;overflow:visible!important}' +
                '#ljk-pages .ljk-page{width:210mm!important;height:296.5mm!important;padding:10mm!important;margin:0!important;box-shadow:none!important;overflow:hidden;break-after:page;page-break-after:always}' +
                '#ljk-pages .ljk-page:last-child{break-after:auto;page-break-after:auto}' +
                '</style></head><body><div id="page-cetak-ljk"><div id="ljk-pages" class="ljk-stage">' + pages + '</div></div></body></html>';
        };
        window.ljkPrint = function() {
            var old = document.getElementById('ljkPrintFrame'); if (old) old.remove();
            var f = document.createElement('iframe');
            f.id = 'ljkPrintFrame';
            f.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;';
            document.body.appendChild(f);
            var d = f.contentWindow.document;
            d.open(); d.write(window.ljkPrintHTML()); d.close();
            setTimeout(function() {
                try { f.contentWindow.focus(); f.contentWindow.print(); }
                catch (e) { Swal.fire('Gagal mencetak', 'Browser memblokir pencetakan. Coba buka aplikasi di tab penuh.', 'error'); }
                setTimeout(function() { if (f.parentNode) f.remove(); }, 60000);
            }, 400);
        };
        /* Cadangan: bila memakai Ctrl+P langsung pada menu LJK */
        var ljkPageStyle = null;
        window.addEventListener('beforeprint', function() {
            if ((activePage !== 'cetak' && activePage !== 'cetak-ljk' && activePage !== 'cetak-denah' && activePage !== 'cetak-panitia' && activePage !== 'cetak-ba' && activePage !== 'cetak-hadir-panitia' && activePage !== 'cetak-sk') || ljkPageStyle) return;
            if (activePage === 'cetak-sk') { try { fitSKHalaman1(); } catch (e) {} }
            ljkPageStyle = document.createElement('style');
            ljkPageStyle.textContent = activePage === 'cetak' ? '@page{size:297mm 210mm;margin:0}' : activePage === 'cetak-panitia' ? '@page{size:A4 ' + (val('kpLayout') === 'landscape' ? 'landscape' : 'portrait') + ';margin:10mm}' : ((activePage === 'cetak-denah' || activePage === 'cetak-ba' || activePage === 'cetak-hadir-panitia') ? '@page{size:215mm 330mm;margin:0}' : activePage === 'cetak-sk' ? '@page{size:215mm 330mm;margin:0} #cetakSKContainer .page-f4{min-height:329mm !important;box-shadow:none !important;page-break-after:always} #cetakSKContainer .page-f4:last-child{page-break-after:auto;break-after:auto}' : '@page{size:210mm 297mm;margin:0}');
            document.head.appendChild(ljkPageStyle);
        });
        window.addEventListener('afterprint', function() { if (ljkPageStyle) { ljkPageStyle.remove(); ljkPageStyle = null; } });

        /* ================= CETAK DENAH (PSAJ PRECISION F4) ================= */
        const DN_LOGO = "https://iili.io/oKGMU5Q.png";
        var DN_MARK = "/* ===== DENAH (scoped) ===== */", DN_END = "/* ===== END DENAH ===== */";
        let dnStudents = [];
        let dnPhotos = {};
        let dnLogoSrc = DN_LOGO;
        let dnTab = 'main';

        const DB_NAME = "PSAJ_Database";
        const STORE_NAME = "AppData";

        function dnInitDB() {
            return new Promise((resolve, reject) => {
                const request = indexedDB.open(DB_NAME, 1);
                request.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
                };
                request.onsuccess = (e) => resolve(e.target.result);
                request.onerror = (e) => reject(e.target.error);
            });
        }

        async function dnSaveDB() {
            const db = await dnInitDB();
            const configData = {};
            document.querySelectorAll('#page-cetak-denah input, #page-cetak-denah select').forEach(el => { if(el.id && el.type !== 'file') configData[el.id] = el.value; });
            const transaction = db.transaction(STORE_NAME, "readwrite");
            const store = transaction.objectStore(STORE_NAME);
            store.put(dnStudents, "dnStudents");
            store.put(dnPhotos, "dnPhotos");
            store.put(dnLogoSrc, "dnLogoSrc");
            store.put(configData, "config");
        }

        async function dnLoadDB() {
            const db = await dnInitDB();
            const transaction = db.transaction(STORE_NAME, "readonly");
            const store = transaction.objectStore(STORE_NAME);
            store.get("dnStudents").onsuccess = (e) => { dnStudents = e.target.result || []; if (window.dnKelasRefresh) window.dnKelasRefresh(); dnUpdate(); };
            store.get("dnPhotos").onsuccess = (e) => { dnPhotos = e.target.result || {}; dnUpdate(); };
            store.get("dnLogoSrc").onsuccess = (e) => { if(e.target.result) dnLogoSrc = e.target.result; dnUpdate(); };
            store.get("config").onsuccess = (e) => {
                const data = e.target.result;
                if(data) {
                    for (let id in data) { const el = document.getElementById(id); if (el && el.type !== 'select-one') el.value = data[id]; else if (el) { try { el.value = data[id]; } catch (e) {} } }
                    dnStatus(false);
                    dnPInputs(); 
                    dnPickRestore(data); dnKelasRefresh(data['abs-kelas'] || 'all', data['main-kelas'] || 'all'); dnUpdate(); dnPanitiaSync();
                }
            };
        }

        async function dnClear() {
            var ok = (typeof Swal !== 'undefined') ? (await Swal.fire({ title: 'Hapus semua data denah?', text: 'Data peserta, foto, dan pengaturan menu ini dihapus permanen.', icon: 'warning', showCancelButton: true, confirmButtonText: 'Hapus', cancelButtonText: 'Batal', confirmButtonColor: '#c23a4b' })).isConfirmed : confirm('Hapus semua data permanen?');
            if (!ok) return;
            const db = await dnInitDB(); db.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME).clear();
            dnStudents = []; dnPhotos = {}; dnLogoSrc = DN_LOGO;
            for (var id in dnDefaults) { var el = document.getElementById(id); if (el) el.value = dnDefaults[id]; }
            dnStatus(false); dnPInputs(); dnRoomInputs(); dnPickRestore(null); dnKelasRefresh('all', 'all'); dnUpdate();
        }

        function dnSave() { 
            if (window.dnKelasRefresh) window.dnKelasRefresh();
            dnRoomInputs();
            dnSaveDB(); 
            dnUpdate(); 
        }

        function dnRoomInputs() {
            const container = document.getElementById('room-proctor-inputs');
            if(!container) return;
            const mode = document.getElementById('abs-p-mode').value;
            const currentVals = {};
            container.querySelectorAll('input').forEach(i => currentVals[i.id] = i.value);
            
            let html = '';
            for(let r=1; r<=4; r++) {
                html += `<div style="background: rgba(255,255,255,0.05); padding: 8px; border-radius: 5px; margin-bottom: 10px; border: 1px solid rgba(255,255,255,0.2);">
                    <label style="font-size: 9px; color: #10b981;">RUANG 00${r}</label>
                    <input type="text" id="abs-p-name-r${r}" value="${currentVals[`abs-p-name-r${r}`] || ''}" placeholder="Pengawas 1" oninput="dnSaveDB(); dnUpdate()" style="margin-bottom:4px;">
                    <input type="text" id="abs-p-nip-r${r}" value="${currentVals[`abs-p-nip-r${r}`] || ''}" placeholder="NIP Pengawas 1" oninput="dnSaveDB(); dnUpdate()" style="margin-bottom:8px;">`;
                
                if(mode === '2') {
                    html += `<input type="text" id="abs-p2-name-r${r}" value="${currentVals[`abs-p2-name-r${r}`] || ''}" placeholder="Pengawas 2" oninput="dnSaveDB(); dnUpdate()" style="margin-bottom:4px;">
                             <input type="text" id="abs-p2-nip-r${r}" value="${currentVals[`abs-p2-nip-r${r}`] || ''}" placeholder="NIP Pengawas 2" oninput="dnSaveDB(); dnUpdate()">`;
                }
                html += `</div>`;
            }
            container.innerHTML = html;
        }

        function dnSwitch(m) {
            dnTab = m;
            document.querySelectorAll('.dn-tab').forEach(b => b.classList.remove('active'));
            document.getElementById('tab-' + m).classList.add('active');
            document.getElementById('panel-main').style.display = (m === 'main') ? 'block' : 'none';
            document.getElementById('panel-absen').style.display = (m === 'absen') ? 'block' : 'none';
            document.getElementById('panel-pengawas').style.display = (m === 'pengawas') ? 'block' : 'none';
            if(m === 'absen') dnRoomInputs();
            dnUpdate();
        }

        function dnStatus(refresh = true) {
            const s = document.getElementById('in-status').value;
            document.getElementById('yayasan-group').style.display = (s === 'swasta') ? 'block' : 'none';
            document.getElementById('logo-upload-group').style.display = (s === 'swasta') ? 'block' : 'none';
            if (s !== 'swasta') dnLogoSrc = DN_LOGO;
            if (refresh) dnSave();
        }

        function dnAcc(h) { h.classList.toggle('active'); h.nextElementSibling.classList.toggle('show'); }

        function dnLogo(input) { if (input.files && input.files[0]) { const reader = new FileReader(); reader.onload = (e) => { dnLogoSrc = e.target.result; dnSave(); }; reader.readAsDataURL(input.files[0]); } }

        function dnPInputs() {
            let val = document.getElementById('p-format').value;
            const pcfg = dnPCfg();
            let count = pcfg.count;
            const rg = document.getElementById('p-rooms-group'); if (rg) rg.style.display = pcfg.custom ? 'block' : 'none';
            const container = document.getElementById('p-inputs-container');
            const currentVals = {};
            container.querySelectorAll('input').forEach(i => currentVals[i.id] = i.value);
            container.innerHTML = '';
            for(let i=1; i<=count; i++) {
                const id = `p-name-${i}`;
                const val = currentVals[id] || "";
                container.innerHTML += `<div class="dn-fg"><label>Pengawas ${i}${pcfg.per === 1 ? ' (Ruang ' + i + ')' : ' (Ruang ' + Math.ceil(i/2) + ')'}</label><input type="text" id="${id}" value="${val}" placeholder="Nama Pengawas ${i}" oninput="dnSave()"></div>`;
            }
            dnUpdate();
        }

        function dnUpdate() {
            const container = document.getElementById('dn-pages'); if (!container) return;
            container.innerHTML = '';
            if (dnTab === 'pengawas') { container.innerHTML = dnPengawas(); return; }
            const perPage = parseInt(document.getElementById('in-perpage').value) || 20;
            dnEnsureStudents();
            if (window.dnKelasRefresh) window.dnKelasRefresh();
            let dataList = dnStudents.length > 0 ? dnStudents : Array(perPage).fill({ no: "00-00-00-00", nisn: "1234567890", nama: "CONTOH NAMA PESERTA", kelas: "" });
            if (dnStudents.length > 0) {
                dataList = (dnTab === 'main') ? dnFilterMainKelas(dataList) : dnFilterKelas(dataList);
                if (!dataList.length) { container.innerHTML = '<div style="padding:40px;text-align:center;color:#64748b;background:#fff;border-radius:12px;">Tidak ada peserta pada kelas yang dipilih.</div>'; return; }
            }
            for (let i = 0; i < dataList.length; i += perPage) {
                let chunk = dataList.slice(i, i + perPage);
                if (dnTab === 'main') container.innerHTML += dnMain(chunk, perPage, Math.floor(i/perPage));
                else container.innerHTML += dnAbsen(chunk, perPage, Math.floor(i/perPage));
            }
        }

        function dnKop() {
            const status = document.getElementById('in-status').value;
            const yayasan = document.getElementById('in-yayasan').value;
            const school = document.getElementById('in-school').value;
            const dist = document.getElementById('in-dist').value;
            const addr = document.getElementById('in-addr').value;
            const email = document.getElementById('in-email').value;
            let headerContent = (status === 'negeri') ? `<h1>PEMERINTAH KABUPATEN BEKASI</h1><h1>DINAS PENDIDIKAN</h1>` : `<h1>${yayasan}</h1>`;
            return `<div class="dn-header"><img class="logo-img" src="${dnLogoSrc}">${headerContent}<h2>${school}</h2><h1>${dist}</h1><p>${addr}</p><p style="color:blue; text-decoration:underline; font-size:7.5pt;">Email: ${email}</p></div>`;
        }

        function dnMain(chunk, perPage, pageIdx) {
            const mode = document.getElementById('in-mode').value;
            const isDenah = (mode === 'denah' || mode === 'denah_foto');
            const withFoto = (mode === 'denah_foto');
            const layout = document.getElementById('in-layout').value;
            const themeKey = (document.getElementById('in-denah-theme') || {}).value || 'multi';
            const roomNum = (parseInt(document.getElementById('in-room').value) + pageIdx).toString().padStart(3, '0');
            const selectedKelas = (document.getElementById('main-kelas') || {}).value || 'all';

            const n = chunk.length;
            let cols = Math.max(3, Math.round(perPage / 5));
            if (isDenah && n > 0) {
                if (n <= 12) cols = 3;
                else if (n <= 20) cols = 4;
                else if (n <= 25) cols = 5;
                else if (n <= 30) cols = 6;
                else cols = 7;
            }
            const rows = (isDenah && n > 0) ? Math.max(1, Math.ceil(n / cols)) : Math.max(1, Math.ceil(perPage / cols));
            const slotCount = rows * cols;
            const scaleClass = (isDenah && n > 0) ? (n <= 20 ? '20' : (n <= 25 ? '25' : (n <= 30 ? '30' : '35'))) : String(perPage);

            const DN_THEMES = {
                navy:    [{ head:'linear-gradient(135deg,#0f172a,#1e3a8a)', soft:'#eff6ff', border:'#1e3a8a', text:'#0f172a', strip:'#eab308' }],
                emerald: [{ head:'linear-gradient(135deg,#064e3b,#059669)', soft:'#ecfdf5', border:'#047857', text:'#064e3b', strip:'#10b981' }],
                ocean:   [{ head:'linear-gradient(135deg,#0c4a6e,#0284c7)', soft:'#f0f9ff', border:'#0369a1', text:'#0c4a6e', strip:'#38bdf8' }],
                purple:  [{ head:'linear-gradient(135deg,#3b0764,#7c3aed)', soft:'#f5f3ff', border:'#6d28d9', text:'#3b0764', strip:'#f59e0b' }],
                sunset:  [{ head:'linear-gradient(135deg,#9a3412,#ea580c)', soft:'#fff7ed', border:'#c2410c', text:'#7c2d12', strip:'#facc15' }],
                rose:    [{ head:'linear-gradient(135deg,#9d174d,#ec4899)', soft:'#fdf2f8', border:'#be185d', text:'#831843', strip:'#f59e0b' }],
                graphite:[{ head:'linear-gradient(135deg,#111827,#475569)', soft:'#f1f5f9', border:'#334155', text:'#0f172a', strip:'#06b6d4' }],
                aurora: [
                    { head:'linear-gradient(135deg,#1d4ed8,#3b82f6)', soft:'#eff6ff', border:'#2563eb', text:'#1e3a8a', strip:'#ec4899' },
                    { head:'linear-gradient(135deg,#5b21b6,#8b5cf6)', soft:'#f5f3ff', border:'#7c3aed', text:'#4c1d95', strip:'#3b82f6' },
                    { head:'linear-gradient(135deg,#be185d,#ec4899)', soft:'#fdf2f8', border:'#db2777', text:'#831843', strip:'#8b5cf6' },
                    { head:'linear-gradient(135deg,#4338ca,#6366f1)', soft:'#eef2ff', border:'#4f46e5', text:'#312e81', strip:'#f472b6' },
                    { head:'linear-gradient(135deg,#a21caf,#d946ef)', soft:'#fdf4ff', border:'#c026d3', text:'#701a75', strip:'#60a5fa' }
                ],
                multi: [
                    { head:'linear-gradient(135deg,#1e3a8a,#2563eb)', soft:'#eff6ff', border:'#1d4ed8', text:'#1e3a8a', strip:'#f59e0b' },
                    { head:'linear-gradient(135deg,#065f46,#10b981)', soft:'#ecfdf5', border:'#059669', text:'#065f46', strip:'#fbbf24' },
                    { head:'linear-gradient(135deg,#5b21b6,#8b5cf6)', soft:'#f5f3ff', border:'#7c3aed', text:'#4c1d95', strip:'#f472b6' },
                    { head:'linear-gradient(135deg,#9a3412,#f97316)', soft:'#fff7ed', border:'#ea580c', text:'#7c2d12', strip:'#38bdf8' },
                    { head:'linear-gradient(135deg,#0f766e,#14b8a6)', soft:'#f0fdfa', border:'#0d9488', text:'#115e59', strip:'#fb7185' }
                ]
            };
            const palette = DN_THEMES[themeKey] || DN_THEMES.multi;
            const pageBase = palette[0];

            let ordered = new Array(slotCount).fill(null);
            if (layout === 'vertical') {
                let count = 0;
                for (let c = 0; c < cols; c++) {
                    for (let r = 0; r < rows; r++) {
                        if (count < chunk.length) ordered[r * cols + c] = { data: chunk[count], urut: (pageIdx * perPage) + count + 1 };
                        count++;
                    }
                }
            } else { 
                let count = 0;
                for (let r = 0; r < rows; r++) {
                    if (r % 2 === 0) {
                        for (let c = 0; c < cols; c++) {
                            if (count < chunk.length) ordered[r * cols + c] = { data: chunk[count], urut: (pageIdx * perPage) + count + 1 };
                            count++;
                        }
                    } else {
                        for (let c = cols - 1; c >= 0; c--) {
                            if (count < chunk.length) ordered[r * cols + c] = { data: chunk[count], urut: (pageIdx * perPage) + count + 1 };
                            count++;
                        }
                    }
                }
            }

            let gridHtml = '';
            ordered.forEach((item, idx) => {
                if(!item || !item.data) { gridHtml += `<div style="visibility:hidden;"></div>`; return; }
                const s = item.data;
                if (mode === 'album') {
                    const img = dnPhotos[s.nisn] || (s.nisn ? "" : dnPhotos[s.no]) || "";
                    const imgTag = img ? `<img src="${img}">` : `<div style="font-size:7pt; color:#ccc;">FOTO</div>`;
                    gridHtml += `<div class="student-card"><div class="photo-frame">${imgTag}</div><div class="id-label">${s.no}</div><div class="nisn-label">NISN: ${s.nisn}</div><div style="width:38mm;font-size:7.5pt;font-weight:800;text-align:center;line-height:1.15;text-transform:uppercase;">${s.nama}</div></div>`;
                } else {
                    const colIdx = idx % cols;
                    const pal = palette[colIdx % palette.length];
                    const seatStyle = `--dn-head-bg:${pal.head};--dn-soft-bg:${pal.soft};--dn-border:${pal.border};--dn-accent-text:${pal.text};--dn-strip:${pal.strip};`;
                    const fotoSrc = withFoto ? (dnPhotos[s.nisn] || (s.nisn ? "" : dnPhotos[s.no]) || "") : "";
                    const fotoHtml = withFoto
                        ? `<div class="denah-photo-wrap">${fotoSrc ? `<img src="${fotoSrc}" alt="">` : `<div class="denah-photo-ph">FOTO</div>`}</div>`
                        : '';
                    gridHtml += `<div class="denah-card${withFoto ? ' dn-foto' : ''}" style="${seatStyle}">` +
                        `<div class="denah-card-top"><span class="denah-seat-badge">NO. PESERTA</span><span class="denah-seat-no">KURSI ${String(item.urut).padStart(2,'0')}</span></div>` +
                        fotoHtml +
                        `<div class="denah-no-peserta">${s.no}</div>` +
                        `<div class="denah-name-only">${s.nama}</div>` +
                    `</div>`;
                }
            });

            const kelasBadge = (selectedKelas && selectedKelas !== 'all' && selectedKelas !== 'lain')
                ? ` &bull; ${escapeHTML(kelasLabel(selectedKelas).toUpperCase())}`
                : '';
            const countBadge = (isDenah && n > 0) ? ` (${n} SISWA)` : '';
            const pageStyle = `--dn-head-bg:${pageBase.head};--dn-soft-bg:${pageBase.soft};--dn-border:${pageBase.border};--dn-accent-text:${pageBase.text};--dn-desk-bg:linear-gradient(135deg,#f59e0b,#d97706);`;
            const headerJudul = mode === 'album'
                ? `<div style="text-align:center; margin-bottom:5px;"><div style="display:inline-block; padding:3px 15px; font-weight:800; font-size:12pt; text-transform:uppercase;">${document.getElementById('title-album').value}</div><div style="margin-top:3px; font-weight:700; font-size:10pt;">RUANGAN: <span style="font-size:14pt; font-weight:900;">${roomNum}</span>${kelasBadge}</div></div>`
                : `<div style="text-align:center; margin-bottom:6px;"><div class="denah-banner-title">${document.getElementById('title-denah').value}</div><br><div class="denah-room-pill"><span>RUANG UJIAN:</span><span style="font-size:13pt; font-weight:900;">${roomNum}</span><span>${kelasBadge}${countBadge}</span></div></div>`;
            const mejaPengawas = isDenah ? `<div class="denah-meja-pengawas">MEJA PENGAWAS</div>` : '';
            return `<div class="dn-page dn-pp-${scaleClass}${withFoto ? ' dn-foto-mode' : ''}" style="${pageStyle}">${dnKop()}${headerJudul}${mejaPengawas}<div class="photo-grid" style="grid-template-columns: repeat(${cols}, 1fr);">${gridHtml}</div></div>`;
        }

        function dnAbsen(chunk, perPage, pageIdx) {
            const startRoom = parseInt(document.getElementById('in-room').value);
            const actualRoom = startRoom + pageIdx;
            const roomNum = actualRoom.toString().padStart(3, '0');
            const pMode = document.getElementById('abs-p-mode').value;
            const city = document.getElementById('in-city').value;

            const p1Name = document.getElementById(`abs-p-name-r${actualRoom}`)?.value || "....................................";
            const p1Nip = document.getElementById(`abs-p-nip-r${actualRoom}`)?.value || "....................................";
            const p2Name = document.getElementById(`abs-p2-name-r${actualRoom}`)?.value || "....................................";
            const p2Nip = document.getElementById(`abs-p2-nip-r${actualRoom}`)?.value || "....................................";

            let rowsHtml = '';
            chunk.forEach((s, i) => {
                const num = (pageIdx * perPage) + i + 1;
                const ttd = num % 2 !== 0 ? `${num}. .....................` : `<div style="padding-left:60px;">${num}. .....................</div>`;
                rowsHtml += `<tr><td align="center">${num}</td><td align="center" style="font-weight:700;">${s.no}</td><td style="text-transform:uppercase; font-weight:700; padding-left:10px;">${s.nama}</td><td><div class="zigzag-ttd">${ttd}</div></td></tr>`;
            });

            const titiMangsa = `${city}, ${document.getElementById('abs-date').value.split(',')[1] || ''}`;
            let footerHtml = '';
            
            if(pMode === '1') {
                footerHtml = `<div class="footer-sig"><div class="sig-box">${titiMangsa}<br>Pengawas Ruang,<br><br><br><br><b>${p1Name}</b><br>NIP. ${p1Nip}</div></div>`;
            } else {
                footerHtml = `<div class="footer-sig">
                    <div class="sig-container">
                        <div class="sig-box"><br>Pengawas 1,<br><br><br><br><b>${p1Name}</b><br>NIP. ${p1Nip}</div>
                        <div class="sig-box">${titiMangsa}<br>Pengawas 2,<br><br><br><br><b>${p2Name}</b><br>NIP. ${p2Nip}</div>
                    </div>
                </div>`;
            }

            return `<div class="dn-page dn-pp-${perPage}">${dnKop()}<div style="text-align:center; font-weight:800; font-size:11pt; margin-bottom:10px; text-transform:uppercase;">${document.getElementById('title-absen').value}</div><table style="width:100%; font-weight:700; font-size:9.5pt; margin-bottom:8px;"><tr><td width="140">MATA PELAJARAN</td><td>: ${document.getElementById('abs-mapel').value}</td><td width="80">RUANG</td><td>: ${roomNum}</td></tr><tr><td>HARI, TANGGAL</td><td>: ${document.getElementById('abs-date').value}</td><td>TAHUN</td><td>: ${document.getElementById('in-year').value}</td></tr>${dnWaktuKelasRow()}</table><table class="abs-table"><thead><tr><th width="40">NO</th><th width="140">NO PESERTA</th><th>NAMA PESERTA</th><th width="200">TANDA TANGAN</th></tr></thead><tbody>${rowsHtml}</tbody></table>${footerHtml}</div>`;
        }

        /* Konfigurasi Format List pengawas: per = jumlah pengawas per ruang, rooms = jumlah ruang, count = total pengawas */
        function dnPCfg() {
            const v = (document.getElementById('p-format') || {}).value || '4';
            const rEl = document.getElementById('p-rooms'), nr = Math.max(1, parseInt(rEl && rEl.value) || 4);
            if (v === 'p1') return { per: 1, rooms: nr, count: nr, custom: true };
            if (v === 'p2') return { per: 2, rooms: nr, count: nr * 2, custom: true };
            const c = parseInt(v) || 4;
            return { per: 2, rooms: Math.ceil(c / 2), count: c, custom: false };
        }
        function dnPengawas() {
            const format = document.getElementById('p-format').value;
            const city = document.getElementById('in-city').value;
            const pcfg = dnPCfg();
            let count = pcfg.count;
            let rowsHtml = ''; 
            for(let i=1; i<=count; i++) {
                const name = document.getElementById(`p-name-${i}`)?.value || "....................................";
                let roomCell = pcfg.per === 1
                    ? `<td align="center" style="font-size:20pt; font-weight:900;">${i}</td>`
                    : ((i % 2 !== 0) ? `<td rowspan="2" align="center" style="font-size:20pt; font-weight:900;">${Math.ceil(i/2)}</td>` : '');
                const ttd = (i % 2 !== 0) ? `${i}. .....................` : `<div style="padding-left:60px;">${i}. .....................</div>`;
                rowsHtml += `<tr><td align="center">${i}.</td><td style="text-transform:uppercase; font-weight:700;">${name}</td>${roomCell}<td><div class="zigzag-ttd">${ttd}</div></td></tr>`;
            }
            const dateOnly = document.getElementById('p-date').value.split(',')[1] || '';
            return `<div class="dn-page">${dnKop()}<div style="text-align:center; font-weight:800; font-size:12pt; margin-bottom:15px; text-transform:uppercase;">${document.getElementById('title-pengawas').value}</div><div style="margin-left: 20px; margin-bottom: 15px; font-weight: 700; font-size: 10pt;"><table><tr><td width="150">Mata Pelajaran</td><td>: ${document.getElementById('p-mapel').value}</td></tr><tr><td>Hari/Tanggal</td><td>: ${document.getElementById('p-date').value}</td></tr><tr><td>Waktu</td><td>: ${document.getElementById('p-time').value}</td></tr></table></div><table class="abs-table"><thead><tr><th width="50">No.</th><th>Nama Pengawas</th><th width="80">Ruang</th><th width="220">Tanda Tangan</th></tr></thead><tbody>${rowsHtml}</tbody></table><div class="footer-sig"><div class="sig-box">${city}, ${dateOnly}<br>Ketua Panitia Pelaksana<br><br><br><br><br><u><b>${document.getElementById('p-ketua').value}</b></u><br>NIP. ${document.getElementById('p-nip').value}</div></div></div>`;
        }

        function dnTemplate() {
            if (typeof XLSX === 'undefined') return dnNote('Error', 'Library Excel belum termuat.', 'error');
            const wb = XLSX.utils.book_new(); const ws = XLSX.utils.aoa_to_sheet([["No Peserta", "NISN", "Nama Peserta", "Kelas"], ["24-01-01-001", "1234567890", "NAMA PESERTA", "1 A"]]);
            ws['!cols'] = [{ wch: 18 }, { wch: 16 }, { wch: 34 }, { wch: 10 }];
            XLSX.utils.book_append_sheet(wb, ws, "Data"); downloadXlsx(wb, "Template_PSAJ.xlsx");
        }
        
    
        /* ================= CETAK DENAH: TAMBAHAN INTEGRASI ================= */
        var dnInited = false, dnDefaults = {};
        window.dnInit = function() {
            if (!dnInited) {
                dnInited = true;
                document.querySelectorAll('#page-cetak-denah input, #page-cetak-denah select').forEach(function(el) { if (el.id && el.type !== 'file') dnDefaults[el.id] = el.value; });
                dnLoadDB();
            } else dnUpdate();
        };
        function dnNote(t, m, i) { if (typeof Swal !== 'undefined') Swal.fire(t, m || '', i || 'success'); else alert(t + (m ? '\n' + m : '')); }
        window.dnFromSiswa = function() {
            if (!isGAS()) ensureSiswa();
            if (!dbSiswa.length) return dnNote('Data siswa kosong', isGAS() ? 'Buka menu Data Siswa lebih dulu agar data termuat.' : 'Isi atau impor data di menu Data Siswa.', 'info');
            dnStudents = dbSiswa.map(dnNormalizeStudent);
            var f = 0;
            dbSiswa.forEach(function(s) { if (s.foto) { f++; if (s.nisn) dnPhotos[String(s.nisn).trim()] = s.foto; if (s.no_peserta) dnPhotos[String(s.no_peserta).trim()] = s.foto; } });
            dnSave();
            dnNote('Berhasil', dnStudents.length + ' peserta dan ' + f + ' foto diambil dari Data Siswa.');
        };
        window.dnPrint = function() {
            var pages = document.getElementById('dn-pages').innerHTML;
            var css = ''; document.querySelectorAll('style').forEach(function(st) { var t = st.textContent; if (t.indexOf(DN_MARK) > -1) css = t.split(DN_MARK)[1].split(DN_END)[0]; });
            var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Denah</title><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800;900&display=swap" rel="stylesheet"><style>' + css +
                '@page{size:215mm 330mm;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;padding:0;background:#fff;font-family:"Plus Jakarta Sans",sans-serif}' +
                '.dn-stage{display:block!important;background:#fff!important;padding:0!important;border-radius:0!important;overflow:visible!important}' +
                '#dn-pages .dn-page{zoom:1!important;width:215mm!important;height:330mm!important;margin:0!important;box-shadow:none!important;break-after:page}#dn-pages .dn-page:last-child{break-after:auto}' +
                '</style></head><body><div id="page-cetak-denah"><div id="dn-pages" class="dn-stage">' + pages + '</div></div></body></html>';
            var old = document.getElementById('dnPrintFrame'); if (old) old.remove();
            var f = document.createElement('iframe'); f.id = 'dnPrintFrame';
            f.style.cssText = 'position:fixed;left:-10000px;top:0;width:215mm;height:330mm;border:0;';
            document.body.appendChild(f);
            var d = f.contentWindow.document; d.open(); d.write(html); d.close();
            var go = function() { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { dnNote('Gagal mencetak', 'Browser memblokir pencetakan.', 'error'); } setTimeout(function() { if (f.parentNode) f.remove(); }, 60000); };
            var done = false, once = function() { if (!done) { done = true; go(); } };
            try { f.contentWindow.document.fonts.ready.then(function() { setTimeout(once, 300); }); } catch (e) {}
            setTimeout(once, 1800);
        };

        /* ================= PENINGKATAN TAMPILAN ================= */
        var baseDash = renderDashboard;
        renderDashboard = function() {
            baseDash();
            var hd = document.querySelector('#dashboardContainer .hero-date');
            if (hd) hd.innerHTML += ' &middot; <span id="heroClock"></span>';
            tickClock();
            document.querySelectorAll('#dashboardContainer .stat-value').forEach(function(el) {
                var n = parseInt(el.textContent, 10);
                if (!isNaN(n) && String(n) === el.textContent.trim() && n > 0) {
                    var t0 = null;
                    (function step(ts) { if (!t0) t0 = ts; var p = Math.min((ts - t0) / 900, 1); el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(performance.now());
                }
            });
        };
        function tickClock() { var c = document.getElementById('heroClock'); if (c) c.textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
        setInterval(tickClock, 1000);

        var cmdIdx = 0;
        function cmdItems() {
            var q = (document.getElementById('cmdkInput').value || '').toLowerCase(), out = [];
            document.querySelectorAll('.nav-item-custom').forEach(function(n) {
                var m = (n.getAttribute('onclick') || '').match(/showPage\('([^']+)'/), t = n.textContent.replace(/Baru/, '').trim();
                if (m && (!q || t.toLowerCase().indexOf(q) > -1)) out.push({ pg: m[1], t: t, ic: n.querySelector('i').className, el: n });
            });
            return out;
        }
        function cmdRender() {
            var it = cmdItems(); cmdIdx = Math.max(0, Math.min(cmdIdx, it.length - 1));
            document.getElementById('cmdkList').innerHTML = it.length ? it.map(function(x, i) {
                return '<div class="cmdk-item' + (i === cmdIdx ? ' on' : '') + '" onclick="cmdGo(\'' + x.pg + '\', ' + i + ')"><i class="' + x.ic + '"></i><span>' + escapeHTML(x.t) + '</span><kbd>Enter</kbd></div>';
            }).join('') : '<div class="cmdk-empty">Menu tidak ditemukan</div>';
        }
        window.cmdGo = function(pg, i) { var it = cmdItems(); closeCmdk(); if (i != null && it[i] && it[i].el) it[i].el.click(); else window.showPage(pg); };
        window.openCmdk = function() { if (!sessionToken) return; var b = document.getElementById('cmdk'); b.classList.add('open'); var i = document.getElementById('cmdkInput'); i.value = ''; cmdIdx = 0; cmdRender(); setTimeout(function() { i.focus(); }, 30); };
        window.closeCmdk = function() { document.getElementById('cmdk').classList.remove('open'); };
        document.addEventListener('keydown', function(e) {
            var b = document.getElementById('cmdk'); if (!b) return;
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); b.classList.contains('open') ? closeCmdk() : openCmdk(); return; }
            if (!b.classList.contains('open')) return;
            if (e.key === 'Escape') closeCmdk();
            else if (e.key === 'ArrowDown') { e.preventDefault(); cmdIdx++; cmdRender(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); cmdIdx--; cmdRender(); }
            else if (e.key === 'Enter') { var it = cmdItems(); if (it[cmdIdx]) cmdGo(it[cmdIdx].pg, cmdIdx); }
        });
        document.getElementById('cmdkInput').addEventListener('input', function() { cmdIdx = 0; cmdRender(); });
        document.getElementById('cmdk').addEventListener('click', function(e) { if (e.target === this) closeCmdk(); });

        /* ================= DAFTAR HADIR & PENGAWAS: MAPEL DARI JADWAL + DATEPICKER ================= */
        var DN_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        var DN_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        function dnIsoToParts(iso) { var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? { y: +m[1], mo: +m[2], d: +m[3] } : null; }
        function dnFmtDate(iso) {
            var p = dnIsoToParts(iso); if (!p) return '';
            var dt = new Date(p.y, p.mo - 1, p.d);
            return DN_HARI[dt.getDay()] + ', ' + p.d + ' ' + DN_BULAN[p.mo - 1] + ' ' + p.y;
        }
        function dnLegacyDateToIso(txt) {
            var m = String(txt || '').match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/); if (!m) return '';
            var bi = DN_BULAN.findIndex(function(b) { return b.toLowerCase() === m[2].toLowerCase(); }); if (bi < 0) return '';
            return m[3] + '-' + String(bi + 1).padStart(2, '0') + '-' + m[1].padStart(2, '0');
        }
        function dnJadwalList() {
            try { if (!isJadwalLoaded && !isGAS()) { ensureJadwal(); if (typeof applyJadwalKelasMetadata === 'function') applyJadwalKelasMetadata(); } } catch (e) {}
            return (typeof dbJadwal !== 'undefined' && Array.isArray(dbJadwal)) ? dbJadwal : [];
        }
        function dnJadwalLabel(it) {
            var tgl = ''; var dm = String(it.tahun || '').match(/(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
            if (dm) tgl = dnFmtDate(dm[3] + '-' + dm[2].padStart(2, '0') + '-' + dm[1].padStart(2, '0'));
            var kls = (it.kelas || 'pagi') === 'siang' ? 'Siang' : 'Pagi';
            return String(it.mapel || '-') + (tgl ? ' — ' + tgl : '') + (it.pukul ? ' (' + it.pukul + ')' : '') + ' · ' + kls;
        }
        function dnJadwalRefresh() {
            var list = dnJadwalList();
            if (!isJadwalLoaded && isGAS() && typeof gasRun === 'function' && !window.dnJadwalFetching) {
                window.dnJadwalFetching = true;
                gasRun('getJadwal', sessionToken).then(function(res) { window.dnJadwalFetching = false; if (res && res.success) { dbJadwal = res.data || []; if (typeof applyJadwalKelasMetadata === 'function') applyJadwalKelasMetadata(); isJadwalLoaded = true; dnJadwalRefresh(); } }).catch(function() { window.dnJadwalFetching = false; });
            }
            [['abs', 'abs-mapel'], ['p', 'p-mapel']].forEach(function(pr) {
                var sel = document.getElementById(pr[0] + '-mapel-sel'), hid = document.getElementById(pr[1]); if (!sel || !hid) return;
                var cur = sel.value, curText = String(hid.value || '').trim();
                var html = '<option value="">' + (list.length ? '— Pilih mata pelajaran —' : '— Belum ada data Jadwal Ujian —') + '</option>';
                list.forEach(function(it) { html += '<option value="' + it.id + '">' + escapeHTML(dnJadwalLabel(it)) + '</option>'; });
                sel.innerHTML = html;
                if (cur && sel.querySelector('option[value="' + cur + '"]')) sel.value = cur;
                else if (curText) {
                    var hit = list.find(function(it) { return String(it.mapel || '').trim().toUpperCase() === curText.toUpperCase(); });
                    if (hit) sel.value = String(hit.id);
                    else { var o = document.createElement('option'); o.value = '__cur'; o.textContent = curText + ' (tersimpan)'; sel.appendChild(o); sel.value = '__cur'; }
                }
            });
        }
        window.dnPickSync = function(p) {
            var dEl = document.getElementById(p + '-date-pick'), a = document.getElementById(p + '-time-start'), b = document.getElementById(p + '-time-end');
            var hidDate = document.getElementById(p === 'abs' ? 'abs-date' : 'p-date'), hidTime = document.getElementById(p === 'abs' ? 'abs-time' : 'p-time');
            var full = dnFmtDate(dEl.value);
            hidDate.value = full;
            var hv = document.getElementById(p + '-hari-view'); if (hv) hv.textContent = 'Hari: ' + (full ? full.split(',')[0] : '-');
            hidTime.value = (a.value && b.value) ? a.value.replace(':', '.') + ' - ' + b.value.replace(':', '.') : (a.value ? a.value.replace(':', '.') + ' - selesai' : '');
            dnSave();
        };
        window.dnPickMapel = function(p) {
            var sel = document.getElementById(p + '-mapel-sel'); if (!sel || sel.value === '__cur') return;
            var hid = document.getElementById(p === 'abs' ? 'abs-mapel' : 'p-mapel');
            var it = dnJadwalList().find(function(x) { return String(x.id) === String(sel.value); });
            if (!it) { hid.value = ''; dnSave(); return; }
            hid.value = String(it.mapel || '').toUpperCase();
            var dm = String(it.tahun || '').match(/(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
            if (dm) document.getElementById(p + '-date-pick').value = dm[3] + '-' + dm[2].padStart(2, '0') + '-' + dm[1].padStart(2, '0');
            var tm = String(it.pukul || '').match(/(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})/);
            if (tm) { document.getElementById(p + '-time-start').value = tm[1].padStart(2, '0') + ':' + tm[2]; document.getElementById(p + '-time-end').value = tm[3].padStart(2, '0') + ':' + tm[4]; }
            dnPickSync(p);
        };
        /* Sinkron setelah data tersimpan dimuat / direset (data lama berupa teks diubah menjadi nilai datepicker) */
        function dnPickRestore(savedCfg) {
            [['abs', 'abs-date', 'abs-time'], ['p', 'p-date', 'p-time']].forEach(function(x) {
                var p = x[0], cfg = savedCfg || {};
                if (savedCfg && !(p + '-date-pick' in cfg)) {
                    var legacy = (p === 'p' && !(x[1] in cfg)) ? (cfg['abs-date'] || '') : (cfg[x[1]] || '');
                    var iso = dnLegacyDateToIso(legacy); if (iso) document.getElementById(p + '-date-pick').value = iso;
                    var tm = String(cfg[x[2]] || (p === 'p' ? cfg['abs-time'] : '') || '').match(/(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})/);
                    if (tm) { document.getElementById(p + '-time-start').value = tm[1].padStart(2, '0') + ':' + tm[2]; document.getElementById(p + '-time-end').value = tm[3].padStart(2, '0') + ':' + tm[4]; }
                    if (p === 'p' && !('p-mapel' in cfg) && cfg['abs-mapel']) document.getElementById('p-mapel').value = cfg['abs-mapel'];
                }
                var dEl = document.getElementById(p + '-date-pick'), a = document.getElementById(p + '-time-start'), b = document.getElementById(p + '-time-end');
                var full = dnFmtDate(dEl.value);
                document.getElementById(x[1]).value = full;
                var hv = document.getElementById(p + '-hari-view'); if (hv) hv.textContent = 'Hari: ' + (full ? full.split(',')[0] : '-');
                document.getElementById(x[2]).value = (a.value && b.value) ? a.value.replace(':', '.') + ' - ' + b.value.replace(':', '.') : '';
            });
            dnJadwalRefresh();
        }
        window.dnJadwalRefresh = dnJadwalRefresh;
        /* ================= DAFTAR HADIR: PILIH KELAS ================= */
        // Satu normalisasi sumber peserta untuk panel denah/daftar hadir.
        // IndexedDB tetap menjadi sumber utama; dbSiswa dipakai sebagai fallback
        // ketika aplikasi dibuka di browser/origin baru atau database denah kosong.
        function dnNormalizeStudent(s) {
            s = s || {};
            return {
                no: String(s.no != null ? s.no : (s.no_peserta != null ? s.no_peserta : (s.nomor_peserta || ''))).trim(),
                nisn: String(s.nisn != null ? s.nisn : '').trim(),
                nama: String(s.nama != null ? s.nama : (s.name || '')).trim(),
                kelas: String(s.kelas != null ? s.kelas : (s.class || '')).trim()
            };
        }
        function dnEnsureStudents() {
            if (!Array.isArray(dnStudents)) dnStudents = [];
            try {
                // Sumber tunggal: Data Siswa (Data Master). Denah, album foto, dan daftar hadir
                // selalu mengikuti data terbaru tanpa import terpisah.
                if (!isGAS()) {
                    if (typeof ensureSiswa === 'function') ensureSiswa();
                    if ((!Array.isArray(dbSiswa) || !dbSiswa.length) && localStorage.getItem('dbSiswa')) {
                        var saved = JSON.parse(localStorage.getItem('dbSiswa'));
                        if (Array.isArray(saved)) { dbSiswa = saved; isSiswaLoaded = true; }
                    }
                }
                var source = Array.isArray(dbSiswa) ? dbSiswa : [];
                if (source.length) {
                    var photos = {};
                    dnStudents = source.map(function(s) {
                        var row = dnNormalizeStudent(s);
                        if (s && s.foto) {
                            if (row.nisn) photos[row.nisn] = s.foto;
                            if (row.no) photos[row.no] = s.foto;
                        }
                        return row;
                    });
                    dnPhotos = photos;
                    return dnStudents;
                }
            } catch (err) { console.warn('Sinkron data siswa untuk denah gagal:', err); }
            // Data Siswa kosong: pakai salinan terakhir yang tersimpan (jika ada)
            dnStudents = dnStudents.map(dnNormalizeStudent);
            return dnStudents;
        }
        function dnKelasOf(s) {
            if (s && s.kelas) return String(s.kelas).trim();
            try {
                if (!isGAS()) ensureSiswa();
                if (!window.dnKelasMap || window.dnKelasMapN !== (dbSiswa || []).length) {
                    window.dnKelasMap = {}; window.dnKelasMapN = (dbSiswa || []).length;
                    (dbSiswa || []).forEach(function(x) {
                        var k = String(x.kelas || '').trim();
                        if (x.nisn) window.dnKelasMap[String(x.nisn).trim()] = k;
                        if (x.no_peserta) window.dnKelasMap[String(x.no_peserta).trim()] = k;
                    });
                }
                return window.dnKelasMap[String(s && s.nisn || '').trim()] || window.dnKelasMap[String(s && (s.no || s.no_peserta) || '').trim()] || '';
            } catch (e) { return ''; }
        }
        function dnFilterKelas(list) {
            var el = document.getElementById('abs-kelas'), v = el ? el.value : 'all';
            return list.filter(function(s) { return kelasCocok(dnKelasOf(s), v); });
        }
        function dnFilterMainKelas(list) {
            var el = document.getElementById('main-kelas'), v = el ? el.value : 'all';
            if (!v || v === 'all') return list;
            return list.filter(function(s) { return kelasCocok(dnKelasOf(s), v); });
        }
        window.dnKelasRefresh = function(want, wantMain) {
            var list = dnEnsureStudents();
            var el = document.getElementById('abs-kelas');
            if (el) {
                var w = want != null ? want : (el.value && el.value !== '' ? el.value : (window.dnKelasWant || 'all'));
                var pick = kelasBangunOpsi(el, list, dnKelasOf, w, true);
                window.dnKelasWant = pick;
                var info = document.getElementById('abs-kelas-info');
                if (info) info.textContent = list.length ? (kelasUnik(list.map(dnKelasOf)).length ? '' : 'Kolom Kelas belum terisi. Isi kolom Kelas di menu Data Siswa (atau impor ulang Excel di Data Siswa).') : 'Belum ada data peserta. Impor data di menu Data Siswa.';
            }
            var elMain = document.getElementById('main-kelas');
            if (elMain) {
                var wMain = wantMain != null ? wantMain : (elMain.value && elMain.value !== '' ? elMain.value : (window.dnMainKelasWant || 'all'));
                var pickMain = kelasBangunOpsi(elMain, list, dnKelasOf, wMain, true);
                window.dnMainKelasWant = pickMain;
                var infoMain = document.getElementById('main-kelas-info');
                if (infoMain) {
                    var filteredCount = dnFilterMainKelas(list).length;
                    infoMain.textContent = list.length
                        ? (kelasUnik(list.map(dnKelasOf)).length
                            ? ('Menampilkan ' + filteredCount + ' siswa' + (pickMain !== 'all' ? ' (' + kelasLabel(pickMain) + ')' : ''))
                            : 'Kolom Kelas belum terisi di Data Siswa.')
                        : 'Belum ada data peserta.';
                }
            }
            return list;
        };
        function dnWaktuKelasRow() {
            var el = document.getElementById('abs-kelas'), v = el ? el.value : 'all', t = document.getElementById('abs-time').value;
            if (!el || v === 'all') return `<tr><td>WAKTU</td><td colspan="3">: ${t}</td></tr>`;
            var teks = v === 'lain' ? '-' : v;
            return `<tr><td>WAKTU</td><td>: ${t}</td><td>KELAS</td><td>: ${teks}</td></tr>`;
        }
        /* ================= PENGAWAS OTOMATIS DARI DATA PANITIA ================= */
        function dnPanitiaData() {
            if (isGAS()) { return isSKLoaded ? (dbPanitia || []) : null; }
            return isSKLoaded ? (dbPanitia || []) : (JSON.parse(localStorage.getItem('dbPanitia')) || mockPanitia);
        }
        function dnNipClean(n) { n = String(n || '').trim(); return (n === '-' || n === '') ? '' : n; }
        function dnSetVal(id, v) { var el = document.getElementById(id); if (el) el.value = v; }
        window.dnPanitiaSync = function(save, notify) {
            var arr = dnPanitiaData();
            if (arr === null) {
                if (typeof gasRun === 'function' && !window.dnPanFetching) {
                    window.dnPanFetching = true;
                    gasRun('getSKData', sessionToken).then(function(res) { window.dnPanFetching = false; if (res && res.success) { dbSK = res.sk || {}; dbPanitia = res.panitia || []; isSKLoaded = true; dnPanitiaSync(save, notify); } }).catch(function() { window.dnPanFetching = false; });
                }
                return;
            }
            var pengawas = arr.filter(function(x) { return /pengawas/i.test(x.jabatan_panitia || ''); });
            var ketua = arr.filter(function(x) { return /ketua/i.test(x.jabatan_panitia || '') && !/wakil|sekretaris/i.test(x.jabatan_panitia || ''); })[0];
            var changed = false;
            var infoTxt = pengawas.length ? (pengawas.length + ' pengawas ditemukan di Data Panitia.') : 'Belum ada anggota berjabatan "Pengawas" di Data Panitia (menu Data Master → Data Panitia).';
            var ia = document.getElementById('abs-auto-info'), ip = document.getElementById('p-auto-info');
            if (ia) ia.textContent = infoTxt; if (ip) ip.textContent = infoTxt;
            /* Daftar Hadir per ruang */
            var autoAbs = (document.getElementById('abs-auto-pan') || {}).value !== '0';
            if (autoAbs) {
                dnRoomInputs();
                var mode = document.getElementById('abs-p-mode').value, per = mode === '2' ? 2 : 1;
                for (var r = 1; r <= 4; r++) {
                    var p1 = pengawas[(r - 1) * per], p2 = per === 2 ? pengawas[(r - 1) * per + 1] : null;
                    dnSetVal('abs-p-name-r' + r, p1 ? String(p1.nama || '') : ''); dnSetVal('abs-p-nip-r' + r, p1 ? dnNipClean(p1.nip) : '');
                    if (per === 2) { dnSetVal('abs-p2-name-r' + r, p2 ? String(p2.nama || '') : ''); dnSetVal('abs-p2-nip-r' + r, p2 ? dnNipClean(p2.nip) : ''); }
                }
                changed = true;
            }
            /* Daftar Hadir Pengawas gabungan */
            var autoP = (document.getElementById('p-auto-pan') || {}).value !== '0';
            if (autoP) {
                dnPInputs();
                var cnt = dnPCfg().count;
                for (var i = 1; i <= cnt; i++) dnSetVal('p-name-' + i, pengawas[i - 1] ? String(pengawas[i - 1].nama || '') : '');
                if (ketua) { dnSetVal('p-ketua', String(ketua.nama || '')); dnSetVal('p-nip', dnNipClean(ketua.nip)); }
                changed = true;
            }
            if (changed) { try { dnSaveDB(); } catch (e) {} dnUpdate(); }
            if (notify) dnNote(pengawas.length ? 'Tersinkron' : 'Data pengawas kosong', pengawas.length ? (pengawas.length + ' pengawas diambil dari Data Panitia.') : 'Tambahkan anggota dengan jabatan panitia "Pengawas" di menu Data Panitia.', pengawas.length ? 'success' : 'info');
        };
        /* Menu sidebar terpisah: Cetak Denah, Cetak Daftar Hadir, Daftar Hadir Pengawas (memakai engine halaman yang sama) */
        var DN_MENU = {
            main: { t: 'Cetak Denah', s: 'Album foto dan denah tempat duduk (F4)' },
            absen: { t: 'Cetak Daftar Hadir', s: 'Daftar hadir peserta per ruang (F4)' },
            pengawas: { t: 'Daftar Hadir Pengawas', s: 'Daftar hadir pengawas gabungan (F4)' }
        };
        window.dnMenu = function(m) {
            if (!DN_MENU[m]) m = 'main';
            dnSwitch(m);
            var t = document.getElementById('pageTitle'); if (t) t.innerText = DN_MENU[m].t;
            var sb = document.getElementById('pageSub'); if (sb) sb.innerText = DN_MENU[m].s;
        };
        window.dnSwitch = dnSwitch; window.dnStatus = dnStatus; window.dnAcc = dnAcc; window.dnLogo = dnLogo; window.dnPInputs = dnPInputs; window.dnSave = dnSave; window.dnSaveDB = dnSaveDB; window.dnClear = dnClear; window.dnTemplate = dnTemplate; window.dnUpdate = dnUpdate;
        /* ================= CETAK ID CARD PANITIA (UKURAN 10,5 x 8,5 CM) ================= */
        var kpList = [], kpFoto = '', kpCounter = 0, kpInited = false;
        var KP_MARK = '/* ===== KARTU PANITIA (scoped) ===== */', KP_END = '/* ===== END KARTU PANITIA ===== */';
        var kpLogo = tw();
        var KP_NOFOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="#eeeeee"/><text x="150" y="212" font-family="Arial" font-size="34" font-weight="700" fill="#999" text-anchor="middle">FOTO</text></svg>');
        var KP_THEMES = [
            { val: 'kpt-blue', name: 'Biru Samudra' }, { val: 'kpt-red', name: 'Merah Delima' },
            { val: 'kpt-green', name: 'Hijau Zamrud' }, { val: 'kpt-purple', name: 'Ungu Elegan' },
            { val: 'kpt-orange', name: 'Oranye Senja' }, { val: 'kpt-dark', name: 'Gelap Modern' },
            { val: 'kpt-gold', name: 'Emas Premium' }, { val: 'kpt-cyber', name: 'Neon Cyberpunk' },
            { val: 'kpt-tropical', name: 'Tropis' }, { val: 'kpt-mystic', name: 'Hijau Mistis' },
            { val: 'kpt-rose', name: 'Merah Bara' }, { val: 'kpt-ocean', name: 'Biru Laut' },
            { val: 'kpt-forest', name: 'Hutan Rimba' }, { val: 'kpt-midnight', name: 'Tengah Malam' },
            { val: 'kpt-sunset', name: 'Matahari Terbenam' }
        ];
        var KP_SUB = { PSAJ: 'PENILAIAN SUMATIF AKHIR JENJANG', PSAT: 'PENILAIAN SUMATIF AKHIR TAHUN', TKA: 'TES KEMAMPUAN AKADEMIK', SPMB: 'SELEKSI PENERIMAAN MURID BARU', SAS: 'SUMATIF AKHIR SEMESTER' };

        function kpTahunAkhir(t) { return t.indexOf('/') > -1 ? t.split('/').pop().trim() : t.trim(); }
        function kpTema(jabatan) {
            if (['KEPALA SEKOLAH', 'PENANGGUNG JAWAB', 'KETUA PANITIA'].indexOf(jabatan) > -1) return 'kpt-red';
            if (['PROKTOR UTAMA', 'TEKNISI / TIM IT'].indexOf(jabatan) > -1) return 'kpt-blue';
            if (jabatan === 'PENGAWAS RUANG') return 'kpt-green';
            return 'kpt-purple';
        }
        function kpPersist() { try { localStorage.setItem('kpList', JSON.stringify({ list: kpList, counter: kpCounter })); } catch (e) {} }

        window.kpInit = function() {
            if (!kpInited) {
                kpInited = true;
                try { var s = JSON.parse(localStorage.getItem('kpList')); if (s && s.list) { kpList = s.list; kpCounter = s.counter || kpList.length; } } catch (e) {}
                var kpFotoInput = document.getElementById('kpin-foto');
                if (kpFotoInput) kpFotoInput.addEventListener('change', function(e) {
                    var f = e.target.files[0]; if (!f) return;
                    var r = new FileReader(); r.onload = function() { kpFoto = r.result; }; r.readAsDataURL(f);
                });
                document.getElementById('kpin-logo').addEventListener('change', function(e) {
                    var f = e.target.files[0]; if (!f) return;
                    var r = new FileReader(); r.onload = function() { kpLogo = r.result; kpRender(); }; r.readAsDataURL(f);
                });
            }
            try { var sd = localStorage.getItem('kpDesain'), se = document.getElementById('kpDesain'); if (sd && se) se.value = sd; } catch (e) {}
            kpDesainUI(); kpLayout(); kpRender();
        };
        /* Desain kartu: landscape (10,5 x 8,5 cm) atau portrait (8,5 x 10,5 cm) */
        function kpPortrait() { var e = document.getElementById('kpDesain'); return !!e && e.value === 'portrait'; }
        function kpDesainCls() { return kpPortrait() ? ' kp-portrait' : ''; }
        function kpDesainUI() {
            var u = kpPortrait() ? '8,5 × 10,5 cm' : '10,5 × 8,5 cm';
            var a = document.getElementById('kpUkuranNote'), b = document.getElementById('kpBtnUkuran');
            if (a) a.textContent = u; if (b) b.textContent = u;
        }
        window.kpDesain = function() {
            try { localStorage.setItem('kpDesain', document.getElementById('kpDesain').value); } catch (e) {}
            kpDesainUI(); kpRender();
        };

        function kpBuild(nama, nip, jabatan, foto) {
            var kegiatan = val('kpin-kegiatan'), tahun = val('kpin-tahun');
            kpCounter++;
            return { id: kpCounter, idUnik: 'PAN-' + kegiatan + '-' + kpTahunAkhir(tahun) + '-' + String(kpCounter).padStart(3, '0'),
                kegiatan: kegiatan, judul: val('kpin-judul'), subTeks: KP_SUB[kegiatan] || '', tahunFull: tahun, tahunMasa: new Date().getFullYear().toString(),
                jabatan: jabatan, tema: kpTema(jabatan), nama: nama, nip: nip || '-', foto: foto || KP_NOFOTO };
        }
        window.kpTambah = function() {
            var nama = val('kpin-nama');
            if (!nama) return dnNote('Harap isi nama!', '', 'warning');
            kpList.push(kpBuild(nama, val('kpin-nip'), val('kpin-jabatan'), kpFoto));
            kpRender();
            document.getElementById('kpin-nama').value = '';
        };
        window.kpUpdate = function() {
            if (!kpList.length) return;
            var kg = val('kpin-kegiatan'), th = val('kpin-tahun'), jd = val('kpin-judul');
            kpList.forEach(function(it) {
                it.kegiatan = kg; it.subTeks = KP_SUB[kg] || ''; it.tahunFull = th; it.tahunMasa = new Date().getFullYear().toString(); it.judul = jd;
                it.idUnik = 'PAN-' + kg + '-' + kpTahunAkhir(th) + '-' + String(it.id).padStart(3, '0');
            });
            kpRender();
        };
        function kpJabatan(j) {
            var u = String(j || '').toUpperCase(), opts = [].map.call(document.getElementById('kpin-jabatan').options, function(o) { return o.value; });
            if (opts.indexOf(u) > -1) return u;
            var map = [['PENANGGUNG', 'PENANGGUNG JAWAB'], ['KEPALA', 'KEPALA SEKOLAH'], ['KETUA', 'KETUA PANITIA'], ['SEKRETARIS', 'SEKRETARIS'], ['BENDAHARA', 'BENDAHARA'],
                ['PROKTOR', 'PROKTOR UTAMA'], ['TEKNISI', 'TEKNISI / TIM IT'], ['IT', 'TEKNISI / TIM IT'], ['KONSUMSI', 'SEKSI KONSUMSI'], ['PERLENGKAPAN', 'SEKSI PERLENGKAPAN'], ['PENGAWAS', 'PENGAWAS RUANG']];
            for (var i = 0; i < map.length; i++) if (u.indexOf(map[i][0]) > -1) return map[i][1];
            return 'ANGGOTA PANITIA';
        }
        window.kpFromSK = function() {
            var arr;
            if (isGAS()) { if (!isSKLoaded) return dnNote('Data SK belum termuat', 'Buka menu Data SK Panitia lebih dulu.', 'info'); arr = dbPanitia; }
            else arr = isSKLoaded ? dbPanitia : (JSON.parse(localStorage.getItem('dbPanitia')) || mockPanitia);
            if (!arr || !arr.length) return dnNote('Data panitia kosong', 'Tambahkan anggota di menu Data SK Panitia.', 'info');
            arr.forEach(function(p) { kpList.push(kpBuild(String(p.nama || '').toUpperCase(), String(p.nip || ''), kpJabatan(p.jabatan_panitia), '')); });
            kpRender();
            dnNote('Berhasil', arr.length + ' kartu panitia dibuat dari Data SK Panitia.');
        };
        window.kpGantiTema = function(id, t) {
            var f = document.getElementById('kp-front-' + id), b = document.getElementById('kp-back-' + id);
            if (f) f.className = 'kp-id-card' + kpDesainCls() + ' ' + t; if (b) b.className = 'kp-id-card kp-back-side' + kpDesainCls() + ' ' + t;
            var it = kpList.filter(function(x) { return x.id === id; })[0]; if (it) it.tema = t;
            kpPersist();
        };
        window.kpFotoKartu = function(id, input) {
            var f = input.files && input.files[0]; if (!f) return;
            if (!/^image\//.test(f.type)) { input.value = ''; return dnNote('File bukan gambar', 'Pilih file foto (JPG/PNG).', 'warning'); }
            var it = kpList.filter(function(x) { return x.id === id; })[0]; if (!it) return;
            var r = new FileReader();
            r.onload = function() {
                var img = new Image();
                img.onload = function() {
                    var k = Math.min(1, 600 / img.width, 800 / img.height), c = document.createElement('canvas');
                    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
                    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                    it.foto = c.toDataURL('image/jpeg', 0.88); kpRender();
                };
                img.onerror = function() { dnNote('Foto tidak dapat dibaca', '', 'error'); };
                img.src = r.result;
            };
            r.readAsDataURL(f);
        };
        window.kpHapus = function(id) { kpList = kpList.filter(function(x) { return x.id !== id; }); kpRender(); };
        window.kpReset = function() {
            if (!kpList.length) return;
            Swal.fire({ title: 'Hapus semua kartu?', text: 'Seluruh daftar kartu panitia akan dihapus.', icon: 'warning', showCancelButton: true, confirmButtonText: 'Hapus', cancelButtonText: 'Batal', confirmButtonColor: '#c23a4b' })
                .then(function(r) { if (r.isConfirmed) { kpList = []; kpCounter = 0; kpRender(); } });
        };
        window.kpLayout = function() {
            var a = document.getElementById('kp-print-area'); if (a) a.classList.toggle('kp-lay-landscape', val('kpLayout') === 'landscape');
        };
        function kpRender() {
            var area = document.getElementById('kp-print-area'); if (!area) return;
            var out = '';
            kpList.forEach(function(it) {
                var qr = qrLocal('VALIDASI PANITIA\nID: ' + it.idUnik + '\nNama: ' + it.nama + '\nJabatan: ' + it.jabatan);
                var opt = KP_THEMES.map(function(t) { return '<option value="' + t.val + '"' + (it.tema === t.val ? ' selected' : '') + '>' + t.name + '</option>'; }).join('');
                var judul = escapeHTML(it.judul), nama = escapeHTML(it.nama), nip = escapeHTML(it.nip), jab = escapeHTML(it.jabatan);
                out += '<div class="kp-card-group" id="kp-wrapper-' + it.id + '">' +
                    '<div class="kp-card-controls"><select onchange="kpGantiTema(' + it.id + ', this.value)">' + opt + '</select>' +
                    '<label class="kp-upload" title="Unggah foto untuk ' + nama + '"><i class="fa-solid fa-camera"></i> ' + (it.foto === KP_NOFOTO ? 'Upload Foto' : 'Ganti Foto') + '<input type="file" accept="image/*" onchange="kpFotoKartu(' + it.id + ', this)"></label>' +
                    '<button type="button" onclick="kpHapus(' + it.id + ')">Hapus</button></div>' +
                    '<div class="kp-card-faces">' +
                    '<div class="kp-id-card' + kpDesainCls() + ' ' + it.tema + '" id="kp-front-' + it.id + '">' +
                        '<div class="kp-luxury-dots"></div><div class="kp-guilloche"></div>' +
                        '<div class="kp-bg-accent-line"></div><div class="kp-bg-top"></div><div class="kp-bg-bottom-circle"></div>' +
                        '<img src="' + kpLogo + '" class="kp-watermark" alt="">' +
                        '<div class="kp-card-header"><h1>' + judul + '</h1><p>' + it.subTeks + '<br>TAHUN PELAJARAN ' + escapeHTML(it.tahunFull) + '</p></div>' +
                        '<div class="kp-card-body"><div class="kp-photo-area"><div class="kp-photo-box"><img src="' + it.foto + '" alt=""></div><div class="kp-jabatan-badge">' + jab + '</div></div>' +
                        '<div class="kp-info-area"><div class="kp-info-name">' + nama + '</div><div class="kp-info-nip">NIP/ID: ' + nip + '</div><div class="kp-info-id">ID: ' + it.idUnik + '</div></div></div>' +
                        '<div class="kp-card-footer"><div class="kp-valid-thru">Masa Berlaku: Selama Kegiatan ' + it.kegiatan + ' ' + it.tahunMasa + '</div>' +
                        '<div class="kp-footer-logo-area"><img src="' + kpLogo + '" class="kp-custom-logo" alt=""><div class="kp-footer-brand">PANITIA PELAKSANA</div></div></div>' +
                    '</div>' +
                    '<div class="kp-id-card kp-back-side' + kpDesainCls() + ' ' + it.tema + '" id="kp-back-' + it.id + '">' +
                        '<div class="kp-luxury-dots" style="opacity:.5;"></div><img src="' + kpLogo + '" class="kp-watermark" alt="">' +
                        '<div class="kp-back-header"><h3>TATA TERTIB PANITIA ' + it.kegiatan + '</h3></div>' +
                        '<div class="kp-back-main"><div class="kp-back-content"><ol>' +
                            '<li>ID Card wajib dipakai selama kegiatan berlangsung di lingkungan sekolah.</li>' +
                            '<li>Menjaga kerahasiaan dokumen, kelancaran, dan integritas kegiatan.</li>' +
                            '<li>Dilarang memindahtangankan kartu ini kepada orang lain.</li>' +
                            '<li>Melaksanakan tugas sesuai instruksi Penanggung Jawab.</li></ol></div>' +
                        '<div class="kp-qr"><img src="' + qr + '" alt=""><div style="font-size:7px;font-weight:bold;margin-top:3px;">SCAN VALIDASI</div></div></div>' +
                        '<div class="kp-back-footer"><strong>PENTING:</strong> Kembalikan ke Sekretariat Panitia ' + judul + ' jika ditemukan.</div>' +
                    '</div></div></div>';
            });
            area.innerHTML = out || '<div class="kp-empty"><i class="fa-solid fa-address-card"></i><b>Belum ada kartu</b><span>Isi data personal lalu klik "Tambahkan Kartu", atau klik "Ambil dari Data Panitia (SK)".</span></div>';
            kpPersist();
        }
        window.kpPrint = function() {
            if (!kpList.length) return dnNote('Belum ada kartu', 'Tambahkan minimal satu kartu terlebih dahulu.', 'info');
            var land = val('kpLayout') === 'landscape', por = kpPortrait(), stacked = !land, css = '';
            var cw = por ? '8.5cm' : '10.5cm', ch = por ? '10.5cm' : '8.5cm', gh = por ? (stacked ? 'auto' : '11.8cm') : '9cm';
            var fd = (por && stacked) ? 'column' : 'row';
            var brk = (por && stacked) ? '.kp-card-group{page-break-after:always;break-after:page}.kp-card-group:last-child{page-break-after:auto;break-after:auto}' : '.kp-card-group:nth-child(2n){page-break-after:always;break-after:page}' + (por ? '.kp-card-group:last-child{page-break-after:auto;break-after:auto}' : '');
            document.querySelectorAll('style').forEach(function(st) { var t = st.textContent; if (t.indexOf(KP_MARK) > -1) css = t.split(KP_MARK)[1].split(KP_END)[0]; });
            var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>ID Card Panitia</title><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet"><style>' + css +
                '@page{size:A4 ' + (por ? 'portrait' : 'landscape') + ';margin:8mm}' +
                '*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}html,body{margin:0;padding:0;background:#fff;font-family:Poppins,Arial,sans-serif}' +
                '#page-cetak-panitia{display:block}.kp-stage{background:#fff!important;padding:0!important;border-radius:0!important;display:block!important;overflow:visible!important}' +
                '#kp-print-area{display:grid!important;grid-template-columns:1fr!important;grid-auto-rows:auto!important;gap:0!important}.kp-card-controls{display:none!important}' +
                '.kp-card-group{background:none!important;border:0!important;padding:0!important;margin:0!important;backdrop-filter:none!important;break-inside:avoid;page-break-inside:avoid;height:' + gh + ';display:flex!important;align-items:center;justify-content:center}' +
                brk +
                '.kp-card-faces{display:flex!important;align-items:center;justify-content:center;flex-direction:' + fd + '!important;gap:' + (por && stacked ? '10mm' : '8mm') + '!important}' +
                '.kp-id-card{box-shadow:none!important;border:.5pt dashed #555!important;outline:.25pt dashed #999;outline-offset:1mm;width:' + cw + '!important;height:' + ch + '!important;flex:none!important;position:relative!important}' +
                (por ? '.kp-id-card{outline:none!important}' : '') + '.kp-id-card:before,.kp-id-card:after{content:"";position:absolute;width:3mm;height:3mm;border-color:#555;border-style:solid;pointer-events:none;z-index:99}.kp-id-card:before{top:-2mm;left:-2mm;border-width:.5pt 0 0 .5pt}.kp-id-card:after{bottom:-2mm;right:-2mm;border-width:0 .5pt .5pt 0}' +
                '</style></head><body><div id="page-cetak-panitia"><div class="kp-stage"><div id="kp-print-area" class="' + (land ? 'kp-lay-landscape' : '') + '">' + document.getElementById('kp-print-area').innerHTML + '</div></div></div></body></html>';
            var old = document.getElementById('kpPrintFrame'); if (old) old.remove();
            var f = document.createElement('iframe'); f.id = 'kpPrintFrame';
            f.style.cssText = 'position:fixed;left:-10000px;top:0;width:297mm;height:210mm;border:0;';
            document.body.appendChild(f);
            var d = f.contentWindow.document; d.open(); d.write(html); d.close();
            var done = false, go = function() {
                if (done) return; done = true;
                try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { dnNote('Gagal mencetak', 'Browser memblokir pencetakan.', 'error'); }
                setTimeout(function() { if (f.parentNode) f.remove(); }, 60000);
            };
            var imgs = [].slice.call(d.images).map(function(i) { return i.complete ? 0 : new Promise(function(r) { i.onload = i.onerror = r; }); });
            var fonts = d.fonts ? d.fonts.ready : 0;
            Promise.all(imgs.concat([fonts])).then(function() { setTimeout(go, 300); });
            setTimeout(go, 5000);
        };

        /* ================= ADMINISTRASI KEGIATAN: BERITA ACARA & DAFTAR HADIR PANITIA ================= */
        var AD_MARK = '/* ===== ADMINISTRASI (scoped) ===== */', AD_END = '/* ===== END ADMINISTRASI ===== */';
        var KEG = {
            PSAJ: { n: 'PENILAIAN SUMATIF AKHIR JENJANG', p: 'peserta didik', a: 'penilaian', m: 'Mata Pelajaran' },
            PSAT: { n: 'PENILAIAN SUMATIF AKHIR TAHUN', p: 'peserta didik', a: 'penilaian', m: 'Mata Pelajaran' },
            TKA: { n: 'TES KEMAMPUAN AKADEMIK', p: 'peserta', a: 'tes', m: 'Mata Uji' },
            SPMB: { n: 'SELEKSI PENERIMAAN MURID BARU', p: 'calon murid', a: 'seleksi', m: 'Jenis Seleksi' },
            SAS: { n: 'SUMATIF AKHIR SEMESTER', p: 'peserta didik', a: 'penilaian', m: 'Mata Pelajaran' }
        };
        var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        var adKeg = 'SAS', adInited = false;

        function terbilang(n) {
            var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
            n = Math.floor(n);
            if (n < 12) return s[n];
            if (n < 20) return terbilang(n - 10) + ' belas';
            if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh' + (n % 10 ? ' ' + terbilang(n % 10) : '');
            if (n < 200) return 'seratus' + (n - 100 ? ' ' + terbilang(n - 100) : '');
            if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
            if (n < 2000) return 'seribu' + (n - 1000 ? ' ' + terbilang(n - 1000) : '');
            return terbilang(Math.floor(n / 1000)) + ' ribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
        }
        function adTgl(v) {
            var d = v ? new Date(v + 'T00:00:00') : new Date();
            return { hari: HARI[d.getDay()], tgl: d.getDate(), bulan: BULAN[d.getMonth()], tahun: d.getFullYear() };
        }
        function adIso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
        function ensureSKData() {
            if (isSKLoaded) return true;
            if (isGAS()) return false;
            dbSK = JSON.parse(localStorage.getItem('dbSK')) || mockSK;
            dbPanitia = JSON.parse(localStorage.getItem('dbPanitia')) || mockPanitia;
            isSKLoaded = true; return true;
        }
        function dots(v, n) { v = String(v == null ? '' : v).trim(); return v ? escapeHTML(v) : new Array(n || 30).join('.'); }
        function adKop() {
            var k = dbSK || {};
            return '<div class="ad-kop">' + (k.logo ? '<img src="' + escapeHTML(k.logo) + '" class="ad-kop-logo" alt="">' : '') +
                '<div class="ad-kop-text"><div class="ad-k1">' + escapeHTML(k.instansi || '') + '</div><div class="ad-k2">' + escapeHTML(k.dinas || '') + '</div>' +
                '<div class="ad-k3">' + escapeHTML(k.sekolah || '') + '</div><div class="ad-k4">' + escapeHTML(k.kecamatan || '') + '</div>' +
                '<div class="ad-k5">' + escapeHTML(k.alamat || '') + (k.email ? ' &middot; ' + escapeHTML(k.email) : '') + '</div></div></div>';
        }
        function adKota() { var t = (dbSK && dbSK.tempat_tgl) || ''; return t.split(',')[0].trim() || '..............'; }
        function adKetua() {
            var p = (dbPanitia || []).filter(function(x) { return /ketua/i.test(x.jabatan_panitia || '') && !/wakil|sekretaris/i.test(x.jabatan_panitia || ''); })[0];
            return p || { nama: '..............................', nip: '..............................' };
        }
        function adSigBox(role, nama, nip, kota) {
            return '<div class="ad-sig">' + (kota ? kota + '<br>' : '<br>') + role + '<br><br><br><br><b><u>' + escapeHTML(nama || '..............................') + '</u></b><br>NIP. ' + escapeHTML(nip || '..............................') + '</div>';
        }
        function adSyncKeg(v) {
            adKeg = KEG[v] ? v : 'SAS';
            ['baKegiatan', 'hpKegiatan'].forEach(function(id) { var e = document.getElementById(id); if (e) e.value = adKeg; });
        }
        function adPrintArea(areaId, label) {
            var area = document.getElementById(areaId);
            if (!area || !area.querySelector('.ad-page')) return dnNote('Belum ada dokumen', 'Lengkapi data terlebih dahulu.', 'info');
            var css = ''; document.querySelectorAll('style').forEach(function(st) { var t = st.textContent; if (t.indexOf(AD_MARK) > -1) css = t.split(AD_MARK)[1].split(AD_END)[0]; });
            var html = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>' + label + '</title><style>' + css +
                '@page{size:215mm 330mm;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;padding:0;background:#fff}' +
                '.ad-stage{display:block!important;background:#fff!important;padding:0!important;border-radius:0!important;overflow:visible!important}' +
                '.ad-page{zoom:1!important;margin:0!important;box-shadow:none!important;break-after:page}.ad-page:last-child{break-after:auto}' +
                '</style></head><body><div class="ad-stage">' + area.innerHTML + '</div></body></html>';
            var old = document.getElementById('adPrintFrame'); if (old) old.remove();
            var f = document.createElement('iframe'); f.id = 'adPrintFrame';
            f.style.cssText = 'position:fixed;left:-10000px;top:0;width:215mm;height:330mm;border:0;';
            document.body.appendChild(f);
            var d = f.contentWindow.document; d.open(); d.write(html); d.close();
            var done = false, go = function() {
                if (done) return; done = true;
                try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { dnNote('Gagal mencetak', 'Browser memblokir pencetakan.', 'error'); }
                setTimeout(function() { if (f.parentNode) f.remove(); }, 60000);
            };
            var imgs = [].slice.call(d.images).map(function(i) { return i.complete ? 0 : new Promise(function(r) { i.onload = i.onerror = r; }); });
            Promise.all(imgs).then(function() { setTimeout(go, 300); }); setTimeout(go, 4000);
        }
        function adNeedSK(areaId) {
            if (ensureSKData()) return false;
            var a = document.getElementById(areaId);
            if (a) a.innerHTML = '<div class="kp-empty"><i class="fa-solid fa-triangle-exclamation"></i><b>Data SK belum termuat</b><span>Buka menu Data SK Panitia terlebih dahulu, lalu kembali ke menu ini.</span></div>';
            return true;
        }

        /* ---------- BERITA ACARA ---------- */
        window.baInit = function() {
            if (!adInited) { adInited = true; var t = adTgl(); var el = document.getElementById('baTanggal'); if (!el.value) el.value = adIso(new Date()); var h = document.getElementById('hpTanggal'); if (!h.value) h.value = adIso(new Date()); }
            adSyncKeg(adKeg); baRender();
        };
        window.baSyncKeg = function() { adSyncKeg(val('baKegiatan')); baRender(); };
        window.baIsiSiswa = function() {
            if (!isGAS()) ensureSiswa();
            if (!dbSiswa.length) return dnNote('Data siswa kosong', 'Isi atau impor data di menu Data Siswa.', 'info');
            var r = Math.max(1, parseInt(val('baJmlRuang'), 10) || 1);
            document.getElementById('baSeharusnya').value = Math.ceil(dbSiswa.length / r);
            baRender();
        };
        window.baRender = function() {
            var area = document.getElementById('ba-pages'); if (!area) return;
            if (adNeedSK('ba-pages')) return;
            var kg = KEG[val('baKegiatan')] || KEG.SAS, kode = val('baKegiatan') || 'SAS', tahun = val('baTahun') || '2025/2026', t = adTgl(val('baTanggal'));
            var jml = Math.max(1, Math.min(50, parseInt(val('baJmlRuang'), 10) || 1)), r0 = parseInt(val('baRuang'), 10) || 1, k = dbSK || {};
            var sh = val('baSeharusnya'), hd = val('baHadir'), td = val('baTidak');
            if (sh !== '' && hd !== '' && td === '') td = String(Math.max(0, parseInt(sh, 10) - parseInt(hd, 10)));
            var kota = val('baTempat') || adKota(), ketua = adKetua();
            var tglRes = kota + ', ' + t.tgl + ' ' + t.bulan + ' ' + t.tahun;
            var catatan = val('baCatatan') || '-';
            var out = '';
            for (var i = 0; i < jml; i++) {
                var ruang = String(r0 + i).padStart(3, '0');
                var row = function(no, lbl, v) { return '<tr><td class="n">' + no + '.</td><td class="l">' + lbl + '</td><td class="c">:</td><td>' + v + '</td></tr>'; };
                out += '<div class="ad-page">' + adKop() +
                    '<div class="ad-title">BERITA ACARA PELAKSANAAN<br>' + kg.n + ' (' + kode + ')<br>TAHUN PELAJARAN ' + escapeHTML(tahun) + '</div>' +
                    '<p class="ad-p">Pada hari ini <b>' + t.hari + '</b> tanggal <b>' + terbilang(t.tgl) + '</b> bulan <b>' + t.bulan + '</b> tahun <b>' + terbilang(t.tahun) + '</b>, pukul <b>' + escapeHTML(val('baMulai') || '..:..') + '</b> s.d. <b>' + escapeHTML(val('baSelesai') || '..:..') +
                        '</b> WIB, bertempat di <b>' + escapeHTML(k.sekolah || '') + '</b>, telah diselenggarakan ' + kg.a + ' dalam rangka pelaksanaan <b>' + kg.n + ' (' + kode + ')</b> Tahun Pelajaran ' + escapeHTML(tahun) + ' dengan keterangan sebagai berikut:</p>' +
                    '<table class="ad-tbl">' +
                        row(1, kg.m, dots(val('baMapel'), 40)) + row(2, 'Ruang', ruang) +
                        row(3, 'Jumlah ' + kg.p + ' seharusnya', dots(sh, 8) + ' orang') + row(4, 'Jumlah ' + kg.p + ' yang hadir', dots(hd, 8) + ' orang') +
                        row(5, 'Jumlah ' + kg.p + ' tidak hadir', dots(td, 8) + ' orang') + row(6, 'Nomor peserta tidak hadir', dots(val('baNoTidak'), 40)) +
                        row(7, 'Catatan selama pelaksanaan', escapeHTML(catatan).replace(/\n/g, '<br>')) +
                    '</table>' +
                    '<p class="ad-p">Demikian berita acara ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.</p>' +
                    '<div class="ad-sigrow"><div class="ad-sig"><br>Pengawas 1,<br><br><br><br><b><u>' + escapeHTML(val('baPengawas1') || '..............................') + '</u></b><br>NIP. ' + escapeHTML(val('baNip1') || '..............................') + '</div>' +
                        '<div class="ad-sig">' + escapeHTML(tglRes) + '<br>Pengawas 2,<br><br><br><br><b><u>' + escapeHTML(val('baPengawas2') || '..............................') + '</u></b><br>NIP. ' + escapeHTML(val('baNip2') || '..............................') + '</div></div>' +
                    '<div class="ad-mengetahui">Mengetahui,</div>' +
                    '<div class="ad-sigrow">' + adSigBox('Ketua Panitia', ketua.nama, ketua.nip, '') + adSigBox('Kepala Sekolah', k.nama_kepsek, k.nip_kepsek, '') + '</div>' +
                    '</div>';
            }
            area.innerHTML = out;
        };
        window.baPrint = function() { adPrintArea('ba-pages', 'Berita Acara'); };

        /* ---------- DAFTAR HADIR PANITIA ---------- */
        window.hpInit = function() { baInit(); hpRender(); };
        window.hpSyncKeg = function() { adSyncKeg(val('hpKegiatan')); hpRender(); };
        window.hpRender = function() {
            var area = document.getElementById('hp-pages'); if (!area) return;
            if (adNeedSK('hp-pages')) return;
            var kg = KEG[val('hpKegiatan')] || KEG.SAS, kode = val('hpKegiatan') || 'SAS', tahun = val('hpTahun') || '2025/2026', t = adTgl(val('hpTanggal'));
            var kol = Math.max(1, Math.min(5, parseInt(val('hpKolom'), 10) || 1)), k = dbSK || {}, list = dbPanitia || [];
            var cap = kol >= 3 ? 22 : (kol === 2 ? 28 : 33), maxL = 1;
            list.forEach(function(p) { maxL = Math.max(maxL, Math.ceil(String(p.nama || '').length / cap)); });
            var rowH = Math.max(13, (maxL + 1) * 4.6 + 4), PER = Math.max(5, Math.min(12, Math.floor((kol >= 3 ? 136 : 145) / rowH)));
            var acara = val('hpAcara') || ('Pelaksanaan ' + kg.n + ' (' + kode + ')');
            var kota = val('hpTempat') || adKota(), ketua = adKetua();
            var tglRes = kota + ', ' + t.tgl + ' ' + t.bulan + ' ' + t.tahun;
            if (!list.length) { area.innerHTML = '<div class="kp-empty"><i class="fa-solid fa-users-slash"></i><b>Data panitia kosong</b><span>Tambahkan anggota di menu Data SK Panitia.</span></div>'; return; }
            var pages = Math.ceil(list.length / PER), out = '';
            for (var pg = 0; pg < pages; pg++) {
                var wNo = 6, wJab = kol >= 3 ? 15 : 20, wNama = kol >= 3 ? 28 : (kol === 2 ? 34 : 38), wTtd = ((100 - wNo - wJab - wNama) / kol).toFixed(2);
                var head = '<th style="width:' + wNo + '%">No</th><th style="width:' + wNama + '%">Nama Lengkap</th><th style="width:' + wJab + '%">Jabatan dalam Panitia</th>';
                var ths = ''; for (var c = 1; c <= kol; c++) ths += '<th style="width:' + wTtd + '%">' + (kol > 1 ? 'Tanda Tangan<br>Hari ke-' + c : 'Tanda Tangan') + '</th>';
                var rows = '';
                list.slice(pg * PER, pg * PER + PER).forEach(function(p, i) {
                    var no = pg * PER + i + 1, tds = '';
                    for (var c = 1; c <= kol; c++) tds += '<td class="ttd">' + (kol === 1 ? (no % 2 ? no + '. ........' : '<span style="padding-left:30px">' + no + '. ........</span>') : '') + '</td>';
                    rows += '<tr style="height:' + rowH.toFixed(1) + 'mm"><td class="n">' + no + '</td><td><b>' + escapeHTML(p.nama) + '</b><br><small>NIP. ' + escapeHTML(p.nip || '-') + '</small></td><td>' + escapeHTML(p.jabatan_panitia || '') + '</td>' + tds + '</tr>';
                });
                var last = pg === pages - 1;
                out += '<div class="ad-page">' + adKop() +
                    '<div class="ad-title">DAFTAR HADIR PANITIA<br>' + kg.n + ' (' + kode + ')<br>TAHUN PELAJARAN ' + escapeHTML(tahun) + '</div>' +
                    '<table class="ad-info"><tr><td>Acara</td><td>: ' + escapeHTML(acara) + '</td></tr><tr><td>Hari, Tanggal</td><td>: ' + t.hari + ', ' + t.tgl + ' ' + t.bulan + ' ' + t.tahun + '</td></tr>' +
                    '<tr><td>Waktu</td><td>: ' + escapeHTML(val('hpWaktu') || '..........') + '</td></tr><tr><td>Tempat</td><td>: ' + escapeHTML(val('hpLokasi') || k.sekolah || '') + '</td></tr></table>' +
                    '<table class="ad-grid' + (kol >= 3 ? ' ad-dense' : '') + '"><thead><tr>' + head + ths + '</tr></thead><tbody>' + rows + '</tbody></table>' +
                    (last ? '<div class="ad-sigrow" style="margin-top:8mm">' + adSigBox('Kepala Sekolah', k.nama_kepsek, k.nip_kepsek, '') + adSigBox('Ketua Panitia', ketua.nama, ketua.nip, escapeHTML(tglRes)) + '</div>' : '') +
                    '</div>';
            }
            area.innerHTML = out;
        };
        window.hpPrint = function() { adPrintArea('hp-pages', 'Daftar Hadir Panitia'); };

        /* ================= ADMINISTRASI KEGIATAN: POS (PROSEDUR OPERASIONAL STANDAR) ================= */
        var POS_KOP = ASET[10];
        var POS_KOP_W = 927, POS_KOP_H = 188;
        var POS_PRESET = {
            PSAS: { k: 'Penilaian Sumatif Akhir Semester', s: 'PSAS', p: 'peserta didik' },
            SAS: { k: 'Penilaian Sumatif Akhir Semester', s: 'SAS', p: 'peserta didik' },
            PSAJ: { k: 'Penilaian Sumatif Akhir Jenjang', s: 'PSAJ', p: 'peserta didik' },
            PSAT: { k: 'Penilaian Sumatif Akhir Tahun', s: 'PSAT', p: 'peserta didik' },
            TKA: { k: 'Tes Kemampuan Akademik', s: 'TKA', p: 'peserta' },
            SPMB: { k: 'Seleksi Penerimaan Murid Baru', s: 'SPMB', p: 'calon murid' }
        };
        var POS_JENIS = {
            pelaksanaan: { n: 'Pelaksanaan', judul: 'PELAKSANAAN {KEGIATAN}', aksi: 'melaksanakan {kegiatan} ({singkatan})' },
            soal: { n: 'Penyusunan Soal', judul: 'PENYUSUNAN SOAL {KEGIATAN}', aksi: 'menyusun soal dan instrumen {kegiatan} ({singkatan})' },
            pengawasan: { n: 'Pengawasan Ruang', judul: 'PENGAWASAN RUANG {KEGIATAN}', aksi: 'mengawasi pelaksanaan {kegiatan} ({singkatan}) di ruang' },
            nilai: { n: 'Pengolahan Nilai & Tindak Lanjut', judul: 'PENGOLAHAN NILAI DAN TINDAK LANJUT {KEGIATAN}', aksi: 'mengolah hasil {kegiatan} ({singkatan}) dan menindaklanjutinya' },
            lengkap: { n: 'Dokumen Lengkap (SK + Bab I-VII)', judul: 'PENYELENGGARAAN {KEGIATAN}', aksi: 'menyelenggarakan {kegiatan} ({singkatan})', doc: true }
        };
        var POS_STEPS = {
            pelaksanaan: [
                ['Menetapkan SK Panitia dan jadwal {kegiatan} ({singkatan}) berdasarkan Kalender Pendidikan', [0, 1], 'Kalender Pendidikan, SK Panitia', '1 hari', 'SK Panitia dan jadwal tetap'],
                ['Menyusun pembagian ruang, denah tempat duduk, dan daftar pengawas', [1, 2], 'Data {peserta}, data guru', '2 hari', 'Denah dan daftar pengawas'],
                ['Menyiapkan naskah soal, lembar jawaban, daftar hadir, dan berita acara', [1, 2], 'Naskah, lembar jawaban, daftar hadir, berita acara', '3 hari', 'Perangkat {singkatan} siap'],
                ['Mensosialisasikan jadwal dan tata tertib kepada {peserta} serta orang tua/wali', [1, 2, 3], 'Jadwal, tata tertib', '1 hari', '{peserta} dan orang tua memahami ketentuan'],
                ['Menyiapkan ruang, kartu peserta, dan nomor meja {peserta}', [1, 2], 'Kartu peserta, nomor meja', 'H-1', 'Ruang siap digunakan'],
                ['Mendistribusikan naskah dan perangkat {singkatan} ke ruang sesuai jadwal', [1, 2], 'Naskah, tanda terima', '30 menit sebelum mulai', 'Naskah diterima pengawas'],
                ['Melaksanakan {singkatan}: membuka, membacakan tata tertib, dan mengawasi secara jujur dan tertib', [2, 3], 'Naskah, daftar hadir, jam', 'Sesuai jadwal', 'Pelaksanaan tertib dan jujur'],
                ['Mengisi berita acara dan daftar hadir, lalu mengumpulkan hasil pekerjaan {peserta}', [2], 'Berita acara, daftar hadir', '15 menit setelah selesai', 'Berita acara dan hasil terkumpul'],
                ['Menerima, memeriksa kelengkapan, dan menyimpan hasil secara aman', [1, 2], 'Map/amplop tertutup', 'Hari H', 'Hasil tersimpan dan terdata'],
                ['Melaksanakan {singkatan} susulan bagi {peserta} yang berhalangan dengan alasan sah', [0, 1, 2, 3], 'Surat izin, bukti pendukung', 'Maks. 1 minggu', 'Nilai susulan tercatat'],
                ['Menyusun laporan pelaksanaan dan evaluasi untuk perbaikan', [0, 1], 'Laporan, berita acara', '3 hari setelah selesai', 'Laporan dan rekomendasi']
            ],
            soal: [
                ['Menganalisis capaian dan tujuan pembelajaran yang telah diajarkan pada semester {semester}', [2], 'CP, ATP, modul ajar', '3 hari', 'Daftar cakupan materi'],
                ['Menyusun kisi-kisi {singkatan} (cakupan tujuan pembelajaran, bentuk soal, level kognitif, jumlah soal)', [2], 'Format kisi-kisi', '2 hari', 'Kisi-kisi'],
                ['Menulis soal, kunci jawaban, rubrik, dan pedoman penskoran sesuai kisi-kisi', [2], 'Kisi-kisi, kaidah penulisan soal', '1 minggu', 'Draf naskah soal'],
                ['Menelaah soal (kesesuaian materi, konstruksi, dan bahasa) oleh sejawat/tim', [1, 2], 'Format telaah soal', '2 hari', 'Hasil telaah'],
                ['Merevisi soal berdasarkan hasil telaah', [2], 'Hasil telaah', '2 hari', 'Naskah soal revisi'],
                ['Mengesahkan naskah soal {singkatan}', [0], 'Naskah soal final', '1 hari', 'Naskah soal sah'],
                ['Memperbanyak dan menyimpan naskah secara rahasia', [1], 'Mesin penggandaan, lemari terkunci', 'Maks. 3 hari sebelum {singkatan}', 'Naskah siap dan aman']
            ],
            pengawasan: [
                ['Pengawas hadir dan menerima perangkat {singkatan} dari panitia', [1, 2], 'Daftar pengawas, tanda terima', '30 menit sebelum mulai', 'Perangkat diterima'],
                ['Memeriksa ruang, tata letak tempat duduk, dan kesiapan {peserta}', [2, 3], 'Denah ruang', '15 menit sebelum mulai', 'Ruang dan {peserta} siap'],
                ['Membuka amplop naskah di hadapan {peserta}, lalu membagikan naskah dan lembar jawaban', [2, 3], 'Naskah, lembar jawaban', 'Saat mulai', 'Naskah terdistribusi'],
                ['Membacakan tata tertib dan petunjuk pengerjaan', [2, 3], 'Tata tertib', '5 menit', '{peserta} memahami petunjuk'],
                ['Mengawasi pelaksanaan dan mencatat kejadian khusus', [2, 3], 'Catatan pengawas', 'Sesuai durasi', 'Pelaksanaan jujur dan tertib'],
                ['Mengisi daftar hadir dan berita acara', [2], 'Daftar hadir, berita acara', 'Sebelum selesai', 'Dokumen terisi lengkap'],
                ['Mengumpulkan dan menyusun lembar jawaban sesuai nomor peserta', [2, 3], 'Lembar jawaban', '10 menit setelah selesai', 'Lembar jawaban lengkap'],
                ['Menyerahkan hasil pekerjaan dan berita acara kepada panitia', [1, 2], 'Tanda terima', 'Hari H', 'Hasil diterima panitia'],
                ['Melaporkan kejadian khusus kepada Kepala Sekolah apabila diperlukan', [0, 1, 2], 'Laporan kejadian', 'Hari H', 'Tindak lanjut ditetapkan']
            ],
            nilai: [
                ['Mengoreksi hasil {singkatan} berdasarkan kunci jawaban dan pedoman penskoran', [2], 'Hasil pekerjaan, kunci, rubrik', '3 hari', 'Skor terkoreksi'],
                ['Merekapitulasi nilai {singkatan} ke dalam daftar nilai', [2], 'Daftar nilai', '1 hari', 'Rekap nilai'],
                ['Mengolah nilai akhir bersama hasil penilaian sumatif lain sesuai ketentuan dan panduan asesmen yang berlaku', [2], 'Rekap nilai, kriteria pengolahan', '2 hari', 'Nilai akhir mata pelajaran'],
                ['Menganalisis capaian tujuan pembelajaran dan menentukan tindak lanjut (remedial/pengayaan)', [2, 3], 'Hasil analisis', '2 hari', 'Rencana remedial/pengayaan'],
                ['Memverifikasi dan mengesahkan nilai', [0, 1], 'Rekap nilai', '1 hari', 'Nilai tervalidasi'],
                ['Menyampaikan hasil kepada {peserta} dan orang tua/wali', [2, 3], 'Laporan hasil', 'Sesuai kalender', 'Hasil tersampaikan'],
                ['Mengisi rapor dan mengarsipkan seluruh dokumen {singkatan}', [1, 2], 'Rapor, arsip', 'Sebelum pembagian rapor', 'Rapor dan arsip lengkap']
            ]
        };
        var POS = null, POS_INITED = false;

        function posNowTA() { var d = new Date(), y = d.getFullYear(); return d.getMonth() >= 6 ? { ta: y + '/' + (y + 1), sm: 'Ganjil' } : { ta: (y - 1) + '/' + y, sm: 'Genap' }; }
        function posDefault() {
            var x = posNowTA(), pr = POS_PRESET.PSAS;
            return { jenis: 'pelaksanaan', preset: 'PSAS', kegiatan: pr.k, singkatan: pr.s, peserta: pr.p, tahun: x.ta, semester: x.sm, judul: '', nomor: '', tBuat: '', tRevisi: '', tEfektif: '', tempat: '', tTtd: '',
                kepsek: { jab: 'Kepala Sekolah', nama: '', nip: '' }, penyusun: { jab: 'Ketua Panitia', nama: '', nip: '' },
                roles: ['Kepala Sekolah', 'Ketua Panitia', 'Guru / Pengawas', 'Peserta Didik'], kopMode: 'sekolah', kopV: 2, kopCustom: null, sekolahDok: 'SDN Muara Bakti 01', nomorSK: '', komite: '', dokKop: true, dokLogo: true, t: {} };
        }
        function posTpl(j) {
            var jn = POS_JENIS[j] || POS_JENIS.pelaksanaan;
            var kait = Object.keys(POS_JENIS).filter(function(x) { return x !== j && !POS_JENIS[x].doc; }).map(function(x) { return 'POS ' + POS_JENIS[x].n + ' {kegiatan}'; });
            kait.push('POS Penyusunan Kalender Pendidikan');
            return {
                tujuan: 'POS ini disusun sebagai pedoman kerja bagi {sekolah} dalam ' + jn.aksi + ' Tahun Pelajaran {tahun} Semester {semester} agar berjalan tertib, objektif, transparan, akuntabel, dan sesuai dengan ketentuan peraturan perundang-undangan.',
                dasar: ['Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
                    'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan sebagaimana telah diubah dengan Peraturan Pemerintah Nomor 4 Tahun 2022;',
                    'Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Nomor 21 Tahun 2022 tentang Standar Penilaian Pendidikan pada Pendidikan Anak Usia Dini, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah;',
                    'Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 10 Tahun 2025 tentang Standar Kompetensi Lulusan;',
                    'Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 1 Tahun 2026 tentang Standar Proses;',
                    'Panduan Pembelajaran dan Asesmen yang diterbitkan oleh Kementerian Pendidikan Dasar dan Menengah;',
                    'Kalender Pendidikan Tahun Pelajaran {tahun} dan Surat Keputusan Panitia {kegiatan} {sekolah}.'].join('\n'),
                kualif: ['Kepala Sekolah;', 'Panitia {singkatan} yang ditetapkan dengan Surat Keputusan;', 'Guru/pengawas yang memahami tata tertib dan prosedur {singkatan};', 'Mampu mengoperasikan administrasi dan perangkat pendukung.'].join('\n'),
                kait: kait.join('\n'),
                alat: ['SK Panitia dan jadwal {singkatan};', 'Denah ruang, kartu peserta, dan nomor meja;', 'Naskah soal, lembar jawaban, daftar hadir, dan berita acara;', 'Alat tulis, ruang, dan jam dinding;', 'Komputer/printer dan perangkat pendukung.'].join('\n'),
                peringatan: 'Apabila POS ini tidak dilaksanakan, {singkatan} berpotensi berjalan tidak tertib dan tidak objektif, hasil penilaian tidak dapat dipertanggungjawabkan, serta pengolahan nilai dan rapor menjadi terlambat.',
                catat: ['Berita acara pelaksanaan;', 'Daftar hadir {peserta} dan panitia;', 'Rekapitulasi nilai;', 'Laporan pelaksanaan {singkatan};', 'Arsip dokumen {singkatan} Tahun Pelajaran {tahun}.'].join('\n'),
                steps: (POS_STEPS[j] || POS_STEPS.pelaksanaan).map(function(s) { return { u: s[0], p: s[1].slice(), k: s[2], w: s[3], o: s[4] }; })
            };
        }
        function posT(j) { j = j || POS.jenis; if (!POS.t[j]) POS.t[j] = posTpl(j); return POS.t[j]; }
        function posLoad() {
            var s = null; try { s = JSON.parse(localStorage.getItem('posState')); } catch (e) {}
            POS = Object.assign(posDefault(), s || {});
            if (s && !s.kopV) { if (s.kopMode === 'gambar' && !(s.kopCustom && s.kopCustom.d)) POS.kopMode = 'sekolah'; POS.kopV = 2; }
            POS.kepsek = Object.assign({ jab: 'Kepala Sekolah', nama: '', nip: '' }, POS.kepsek);
            POS.penyusun = Object.assign({ jab: 'Ketua Panitia', nama: '', nip: '' }, POS.penyusun);
            if (!POS_JENIS[POS.jenis]) POS.jenis = 'pelaksanaan';
            if (!Array.isArray(POS.roles) || POS.roles.length < 4) POS.roles = posDefault().roles;
            if (!POS.t || typeof POS.t !== 'object') POS.t = {};
        }
        function posSave() {
            try { localStorage.setItem('posState', JSON.stringify(POS)); }
            catch (e) { try { var c = POS.kopCustom; POS.kopCustom = null; localStorage.setItem('posState', JSON.stringify(POS)); POS.kopCustom = c; } catch (e2) {} }
        }
        function posFillSK(force) {
            ensureSKData();
            var k = dbSK || {}, ke = adKetua(), kn = (ke && ke.nama && ke.nama.indexOf('....') < 0) ? ke.nama : '', kp = (ke && ke.nip && ke.nip.indexOf('....') < 0) ? ke.nip : '', kt = adKota();
            if (force || !POS.kepsek.nama) POS.kepsek.nama = k.nama_kepsek || '';
            if (force || !POS.kepsek.nip) POS.kepsek.nip = k.nip_kepsek || '';
            if (force || !POS.penyusun.nama) POS.penyusun.nama = kn;
            if (force || !POS.penyusun.nip) POS.penyusun.nip = kp;
            if (force || !POS.tempat) POS.tempat = kt.indexOf('..') > -1 ? '' : kt;
            if (!POS.tTtd) POS.tTtd = adIso(new Date());
        }
        function posTok(s) {
            var k = dbSK || {}, up = String(POS.kegiatan || '').toUpperCase();
            return String(s == null ? '' : s).replace(/\{KEGIATAN\}/g, up).replace(/\{SINGKATAN\}/g, String(POS.singkatan || '').toUpperCase())
                .replace(/\{kegiatan\}/g, POS.kegiatan || '').replace(/\{singkatan\}/g, POS.singkatan || '').replace(/\{peserta\}/g, POS.peserta || 'peserta didik')
                .replace(/\{sekolah\}/g, k.sekolah || 'sekolah').replace(/\{tahun\}/g, POS.tahun || '').replace(/\{semester\}/g, POS.semester || '').replace(/ \(\)/g, '');
        }
        function posTgl(v) { if (!v) return ''; var d = adTgl(v); return d.tgl + ' ' + d.bulan + ' ' + d.tahun; }
        function posJudul(j) {
            j = j || POS.jenis;
            if (j === POS.jenis && String(POS.judul || '').trim()) return posTok(POS.judul).trim();
            return posTok(POS_JENIS[j].judul + ' ({SINGKATAN})');
        }
        function posList(txt, num) {
            var a = String(txt || '').split('\n').map(function(s) { return s.trim(); }).filter(Boolean).map(posTok);
            if (!a.length) return ['-'];
            return a.map(function(s, i) { return num ? { n: (i + 1) + '.', t: s } : { t: s, al: 'j' }; });
        }
        function posDots(v, n) { v = String(v == null ? '' : v).trim(); return v || new Array(n || 28).join('.'); }

        /* ---------- MODEL DOKUMEN (dipakai bersama oleh pratinjau & Word) ---------- */
        function posModel(j) {
            j = j || POS.jenis;
            var T = posT(j), k = dbSK || {}, M = [], judul = posJudul(j);
            if (POS.kopMode === 'teks') { var sd = posSekData();
                M.push({ k: 'p', t: sd.instansi, al: 'c', b: 1, sz: 12 }); M.push({ k: 'p', t: sd.dinas, al: 'c', b: 1, sz: 13 });
                M.push({ k: 'p', t: sd.nama, al: 'c', b: 1, sz: 16 }); if (sd.kecamatan) M.push({ k: 'p', t: sd.kecamatan, al: 'c', b: 1, sz: 11 });
                M.push({ k: 'p', t: sd.alamat + (sd.email ? ' \u00b7 ' + sd.email : ''), al: 'c', sz: 9, bb: 1, sa: 8 });
            } else M.push({ k: 'kop' });
            M.push({ k: 'p', t: 'PROSEDUR OPERASIONAL STANDAR (POS)', al: 'c', b: 1, sz: 13, sb: 4 });
            M.push({ k: 'p', t: judul.toUpperCase(), al: 'c', b: 1, sz: 12 });
            M.push({ k: 'p', t: String(k.sekolah || '').toUpperCase(), al: 'c', b: 1, sz: 11 });
            M.push({ k: 'p', t: 'TAHUN PELAJARAN ' + POS.tahun + ' \u2013 SEMESTER ' + String(POS.semester).toUpperCase(), al: 'c', b: 1, sz: 11, sa: 8 });
            var H = function(t, sp) { return { l: t, b: 1, sh: 1, al: 'c', span: sp }; };
            var nm = /^POS\b/i.test(judul) ? judul : 'POS ' + judul;
            M.push({ k: 'tbl', w: [50, 125], sz: 10.5, rows: [
                [{ l: 'Nomor POS', b: 1, sh: 1 }, { l: posDots(posTok(POS.nomor), 40) }],
                [{ l: 'Tanggal Pembuatan', b: 1, sh: 1 }, { l: posTgl(POS.tBuat) || posDots('', 24) }],
                [{ l: 'Tanggal Revisi', b: 1, sh: 1 }, { l: posTgl(POS.tRevisi) || '-' }],
                [{ l: 'Tanggal Efektif', b: 1, sh: 1 }, { l: posTgl(POS.tEfektif) || posDots('', 24) }],
                [{ l: 'Disahkan oleh', b: 1, sh: 1 }, { l: [POS.kepsek.jab, { t: posDots(POS.kepsek.nama, 30), b: 1 }] }],
                [{ l: 'Nama POS', b: 1, sh: 1 }, { l: [{ t: nm.toUpperCase(), b: 1 }] }]
            ] });
            M.push({ k: 'p', t: '', sz: 6 });
            M.push({ k: 'tbl', w: [87.5, 87.5], sz: 10, rows: [
                [H('TUJUAN', 2), { vm: 'x' }],
                [{ l: posList(T.tujuan, false), span: 2 }, { vm: 'x' }],
                [H('DASAR HUKUM'), H('KUALIFIKASI PELAKSANA')],
                [{ l: posList(T.dasar, true) }, { l: posList(T.kualif, true) }],
                [H('KETERKAITAN'), H('PERALATAN / PERLENGKAPAN')],
                [{ l: posList(T.kait, true) }, { l: posList(T.alat, true) }],
                [H('PERINGATAN'), H('PENCATATAN DAN PENDATAAN')],
                [{ l: posList(T.peringatan, false) }, { l: posList(T.catat, true) }]
            ].map(function(r) { return r.filter(function(c) { return c.vm !== 'x'; }); }) });
            M.push({ k: 'br' });
            M.push({ k: 'p', t: 'URAIAN PROSEDUR', al: 'c', b: 1, sz: 12, sa: 1 });
            M.push({ k: 'p', t: nm.toUpperCase(), al: 'c', b: 1, sz: 11, sa: 6 });
            var R = [0, 1, 2, 3].map(function(i) { return { l: posTok(POS.roles[i] || ''), b: 1, sh: 1, al: 'c', sz: 7.5 }; });
            var rows = [
                [{ l: 'No.', b: 1, sh: 1, al: 'c', vm: 'restart', va: 1 }, { l: 'Kegiatan', b: 1, sh: 1, al: 'c', vm: 'restart', va: 1 }, H('Pelaksana', 4), H('Mutu Baku', 3), { l: 'Ket.', b: 1, sh: 1, al: 'c', vm: 'restart', va: 1 }],
                [{ vm: 'cont' }, { vm: 'cont' }].concat(R, [{ l: 'Kelengkapan', b: 1, sh: 1, al: 'c', sz: 8 }, { l: 'Waktu', b: 1, sh: 1, al: 'c', sz: 8 }, { l: 'Output', b: 1, sh: 1, al: 'c', sz: 8 }, { vm: 'cont' }])
            ];
            T.steps.forEach(function(s, i) {
                var r = [{ l: String(i + 1), al: 'c' }, { l: posTok(s.u), al: 'l' }];
                for (var x = 0; x < 4; x++) r.push({ l: (s.p || []).indexOf(x) > -1 ? '\u25cf' : '', al: 'c', va: 1 });
                r.push({ l: posTok(s.k) }, { l: posTok(s.w) }, { l: posTok(s.o) }, { l: '' });
                rows.push(r);
            });
            M.push({ k: 'tbl', w: [8, 43, 14, 14, 14, 14, 22, 16, 21, 9], sz: 9, hdr: 2, rows: rows });
            M.push({ k: 'p', t: '\u25cf  = pelaksana kegiatan', sz: 8.5, sb: 3, sa: 8, i: 1 });
            var kota = POS.tempat || '..............', tg = posTgl(POS.tTtd) || '..............';
            var sigL = ['', 'Disusun oleh,', POS.penyusun.jab + ',', '', '', '', { t: posDots(POS.penyusun.nama, 30), b: 1, u: 1 }, 'NIP. ' + posDots(POS.penyusun.nip, 22)];
            var sigR = [kota + ', ' + tg, 'Disahkan oleh,', POS.kepsek.jab + ',', '', '', '', { t: posDots(POS.kepsek.nama, 30), b: 1, u: 1 }, 'NIP. ' + posDots(POS.kepsek.nip, 22)];
            M.push({ k: 'tbl', w: [87.5, 87.5], sz: 11, bd: false, rows: [[{ l: sigL, al: 'c' }, { l: sigR, al: 'c' }]] });
            return M;
        }

        /* ---------- RENDERER: PRATINJAU HTML ---------- */
        var POS_JC = { c: 'center', r: 'right', j: 'justify', l: 'left' };
        function posRuns(t) {
            var out = [], re = /\*\*(.+?)\*\*/g, i = 0, m; t = String(t == null ? '' : t);
            while ((m = re.exec(t))) { if (m.index > i) out.push({ t: t.slice(i, m.index) }); out.push({ t: m[1], b: 1 }); i = re.lastIndex; }
            if (i < t.length) out.push({ t: t.slice(i) });
            return out;
        }
        function posLines(c) {
            var l = c.l; if (typeof l === 'string') l = l.split('\n'); if (!l || !l.length) l = [''];
            return l.map(function(x) { x = (typeof x === 'string') ? { t: x } : Object.assign({}, x); if (c.b && x.b == null) x.b = 1; return x; });
        }
        function posHLine(x, al, sz) {
            al = x.al || al || 'l';
            var inner = posRuns(x.t).map(function(r) { var s = escapeHTML(r.t); if (r.b || x.b) s = '<b>' + s + '</b>'; if (x.u) s = '<u>' + s + '</u>'; if (x.i) s = '<i>' + s + '</i>'; return s; }).join('');
            if (x.n) return '<div class="pos-h"><span>' + escapeHTML(x.n) + '</span><span>' + inner + '</span></div>';
            return '<div style="text-align:' + POS_JC[al] + ';' + ((x.sz || sz) ? 'font-size:' + (x.sz || sz) + 'pt;' : '') + '">' + (inner || '&nbsp;') + '</div>';
        }
        /* ---------- KOP DARI DATA MASTER (menu Data Sekolah) ---------- */
        var POS_SEK = { key: null, d: '', w: 0, h: 0, logoD: '', logoW: 0, logoH: 0, noLogo: false }, POS_SEK_P = null;
        function posNeedSek() { return POS.kopMode === 'sekolah' || POS.kopMode === 'teks'; }
        function posKopIsCustom() { return POS.kopMode !== 'sekolah' && !!(POS.kopCustom && POS.kopCustom.d); }
        function posSekData() {
            var s = {}, k = dbSK || {};
            try { s = kartuResolve(dbSekolah || {}); } catch (e) { s = dbSekolah || {}; }
            var own = String((dbSekolah && dbSekolah.alamat) || '').trim();
            return { instansi: String(s.instansi || '').trim(), dinas: String(s.dinas || '').trim(), nama: String(s.nama || '').trim(), kecamatan: String(s.kecamatan || '').trim(),
                alamat: String(s.alamat || '').trim(), email: own ? '' : String(k.email || '').trim(), logo: safeImg(s.logo) };
        }
        function posSekKey(d) { var l = d.logo || ''; return [d.instansi, d.dinas, d.nama, d.kecamatan, d.alamat, d.email, l.length + ':' + l.slice(0, 60) + l.slice(-60)].join('\u0001'); }
        function posSekIsReady() { return POS_SEK.key === posSekKey(posSekData()); }
        function posSekImg(src) {
            return new Promise(function(res) {
                if (!src) return res(null);
                var im = new Image(); if (!/^data:/i.test(src)) im.crossOrigin = 'anonymous';
                im.onload = function() { res(im.naturalWidth ? im : null); }; im.onerror = function() { res(null); }; im.src = src;
            });
        }
        function posSekWrap(g, txt, maxW) {
            var out = [], cur = '';
            String(txt || '').split(/\s+/).filter(Boolean).forEach(function(w) { var t = cur ? cur + ' ' + w : w; if (cur && g.measureText(t).width > maxW) { out.push(cur); cur = w; } else cur = t; });
            if (cur) out.push(cur); return out;
        }
        function posSekDraw(d, im) {
            var S = 12, W = 175 * S, pt = S * 25.4 / 72, FF = '"Times New Roman", Times, serif', mg = document.createElement('canvas').getContext('2d');
            var lgW = 0, lgH = 0; if (im) { var sc = Math.min(22 * S / im.naturalWidth, 26 * S / im.naturalHeight); lgW = im.naturalWidth * sc; lgH = im.naturalHeight * sc; }
            var maxW = im ? W - 2 * 26 * S : W - 2 * S, rows = [], textH = 0;
            [[d.instansi, 12, 1], [d.dinas, 13, 1], [d.nama, 16, 1], [d.kecamatan, 11, 1], [d.alamat + (d.email ? ' \u00b7 ' + d.email : ''), 9, 0]].forEach(function(r) {
                if (!r[0]) return; mg.font = (r[2] ? 'bold ' : '') + (r[1] * pt) + 'px ' + FF;
                posSekWrap(mg, r[0], maxW).forEach(function(t) { var lh = r[1] * pt * 1.2; rows.push({ t: t, sz: r[1], b: r[2], lh: lh }); textH += lh; });
            });
            var padT = 2 * S, gap = 2.5 * S, ruleH = 5.4 * pt, padB = 1.5 * S, ch = Math.max(textH, lgH), H = Math.ceil(padT + ch + gap + ruleH + padB);
            var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
            g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
            if (im) g.drawImage(im, S, padT + (ch - lgH) / 2, lgW, lgH);
            var y = padT + (ch - textH) / 2;
            rows.forEach(function(r) { g.font = (r.b ? 'bold ' : '') + (r.sz * pt) + 'px ' + FF; g.fillText(r.t, W / 2, y + r.lh / 2); y += r.lh; });
            var yr = padT + ch + gap; g.fillRect(0, yr, W, 3 * pt); g.fillRect(0, yr + 4.4 * pt, W, 1 * pt);
            return { d: c.toDataURL('image/png'), w: W, h: H };
        }
        function posSekLogoPng(im) {
            if (!im) return null;
            try {
                var sc = Math.min(1, 480 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(im.naturalWidth * sc)); c.height = Math.max(1, Math.round(im.naturalHeight * sc));
                c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return { d: c.toDataURL('image/png'), w: c.width, h: c.height };
            } catch (e) { return null; }
        }
        function posSekEnsure() {
            var d = posSekData(), key = posSekKey(d);
            if (POS_SEK.key === key) return Promise.resolve(POS_SEK);
            if (POS_SEK_P && POS_SEK_P.key === key) return POS_SEK_P.p;
            var blank = function(lost) { return { key: key, d: '', w: 0, h: 0, logoD: '', logoW: 0, logoH: 0, noLogo: lost }; };
            var p = posSekImg(d.logo).then(function(im) {
                var out = null, lp = posSekLogoPng(im), lost = !!d.logo && !im;
                try { out = posSekDraw(d, im); } catch (e) { lost = !!d.logo; try { out = posSekDraw(d, null); } catch (e2) { out = null; } }
                POS_SEK = out ? { key: key, d: out.d, w: out.w, h: out.h, logoD: lp ? lp.d : '', logoW: lp ? lp.w : 0, logoH: lp ? lp.h : 0, noLogo: lost } : blank(lost);
            }).catch(function() { POS_SEK = blank(!!d.logo); }).then(function() { if (POS_SEK_P && POS_SEK_P.key === key) POS_SEK_P = null; posKopNoteUI(); return POS_SEK; });
            POS_SEK_P = { key: key, p: p }; return p;
        }
        function posSekReadyP() { return posNeedSek() ? posSekEnsure() : Promise.resolve(); }
        function posLogoSrc() { return (posNeedSek() && !posKopIsCustom() && POS_SEK.logoD) ? { d: POS_SEK.logoD, w: POS_SEK.logoW, h: POS_SEK.logoH } : { d: POS_LK_LOGO, w: POS_LK_LOGO_W, h: POS_LK_LOGO_H }; }
        function posKopNoteUI() {
            var e = document.getElementById('posKopNote'); if (!e || !POS) return;
            if (posNeedSek()) {
                var d = posSekData(), t = 'Kop mengikuti menu <b>Data Sekolah</b>: ' + (d.nama ? escapeHTML(d.nama) : '<i>nama sekolah belum diisi</i>') + '. Ubah di Data Sekolah, lalu buka ulang menu ini.';
                if (POS.kopMode === 'sekolah' && POS_SEK.noLogo) t += ' <span style="color:#b45309">Logo belum bisa disematkan (tautan gambar diblokir browser). Unggah ulang logo di Data Sekolah agar tampil di kop.</span>';
                e.innerHTML = t;
            } else e.innerHTML = 'Kop memakai gambar. Pilih <b>Kop dari Data Sekolah</b> agar mengikuti data master.';
        }
        function posKopSrc() {
            if (posNeedSek() && !posKopIsCustom() && POS_SEK.d) return { d: POS_SEK.d, w: POS_SEK.w, h: POS_SEK.h };
            if (POS.kopMode !== 'sekolah' && POS.kopCustom && POS.kopCustom.d) return POS.kopCustom;
            return { d: POS_KOP, w: POS_KOP_W, h: POS_KOP_H };
        }
        function posHBlock(b) {
            if (b.k === 'kop') { var kk = posKopSrc(); return '<img class="pos-kop" alt="Kop" src="' + kk.d + '" style="aspect-ratio:' + kk.w + '/' + kk.h + '">'; }
            if (b.k === 'p') return '<div style="text-align:' + POS_JC[b.al || 'l'] + ';font-size:' + (b.sz || 11) + 'pt;margin:' + (b.sb || 0) + 'pt 0 ' + (b.sa || 0) + 'pt;' + (b.bb ? 'border-bottom:3.5pt double #000;padding-bottom:1.5mm;' : '') + '">' + posHLine({ t: b.t, b: b.b, i: b.i, u: b.u }, b.al) + '</div>';
            if (b.k === 'tbl') {
                var rows = b.rows, pos = [];
                rows.forEach(function(r) { var g = 0, a = []; r.forEach(function(c) { a.push(g); g += (c.span || 1); }); pos.push(a); });
                var h = '<table class="pos-tb' + (b.bd === false ? '' : ' bd') + '" style="font-size:' + (b.sz || 10) + 'pt"><colgroup>' + b.w.map(function(w) { return '<col style="width:' + w + 'mm">'; }).join('') + '</colgroup>';
                rows.forEach(function(r, ri) {
                    h += '<tr>';
                    r.forEach(function(c, ci) {
                        if (c.vm === 'cont') return;
                        var rs = 1;
                        if (c.vm === 'restart') for (var q = ri + 1; q < rows.length; q++) { var f = false; rows[q].forEach(function(c2, i2) { if (pos[q][i2] === pos[ri][ci] && c2.vm === 'cont') f = true; }); if (f) rs++; else break; }
                        h += '<td' + (c.span > 1 ? ' colspan="' + c.span + '"' : '') + (rs > 1 ? ' rowspan="' + rs + '"' : '') + (c.sh ? ' class="sh"' : '') + (c.va ? ' style="vertical-align:middle"' : '') + '>' + posLines(c).map(function(x) { return posHLine(x, c.al, c.sz); }).join('') + '</td>';
                    });
                    h += '</tr>';
                });
                return h + '</table>';
            }
            return '';
        }
        function posHtml(M) {
            var pages = [[]]; M.forEach(function(b) { if (b.k === 'br') pages.push([]); else pages[pages.length - 1].push(b); });
            return pages.map(function(pg) { return '<div class="ad-page pos-page">' + pg.map(posHBlock).join('') + '</div>'; }).join('');
        }

        /* ---------- RENDERER: WORD (.docx, F4) ---------- */
        function posXe(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
        function posTw(mm) { return Math.round(mm * 56.693); }
        function posXRun(t, b, i, u, sz) { return '<w:r><w:rPr>' + (b ? '<w:b/>' : '') + (i ? '<w:i/>' : '') + '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/>' + (u ? '<w:u w:val="single"/>' : '') + '</w:rPr><w:t xml:space="preserve">' + posXe(t) + '</w:t></w:r>'; }
        function posXLine(x, al, defSz, extra) {
            extra = extra || {}; al = x.al || al || 'l';
            var sz = Math.round((x.sz || defSz || 11) * 2), runs = posRuns(x.t).map(function(r) { return posXRun(r.t, r.b || x.b, x.i, x.u, sz); }).join(''), ind = '';
            if (x.n) { runs = posXRun(x.n, 0, 0, 0, sz) + '<w:r><w:tab/></w:r>' + runs; ind = '<w:ind w:left="' + posTw(6) + '" w:hanging="' + posTw(6) + '"/>'; }
            return '<w:p><w:pPr>' + (extra.keep ? '<w:keepNext/>' : '') + (extra.pb ? '<w:pageBreakBefore/>' : '') +
                (extra.bb ? '<w:pBdr><w:bottom w:val="double" w:sz="18" w:space="3" w:color="000000"/></w:pBdr>' : '') +
                '<w:spacing w:before="' + Math.round((extra.sb || 0) * 20) + '" w:after="' + Math.round((extra.sa || 0) * 20) + '" w:line="252" w:lineRule="auto"/>' + ind +
                '<w:jc w:val="' + ({ c: 'center', r: 'right', j: 'both', l: 'left' }[al]) + '"/></w:pPr>' + runs + '</w:p>';
        }
        function posXBlock(b, st) {
            if (b.k === 'kop') {
                var kp = posKopSrc(), cx = 175 * 36000, cy = Math.min(Math.round(cx * kp.h / kp.w), 48 * 36000);
                if (cy === 48 * 36000) cx = Math.round(cy * kp.w / kp.h);
                return '<w:p><w:pPr><w:spacing w:before="0" w:after="100"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="1" name="Kop Surat"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="kop"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdKop"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
            }
            if (b.k === 'p') { var pb = st.pb; st.pb = false; return posXLine({ t: b.t, b: b.b, i: b.i, u: b.u, sz: b.sz }, b.al, 11, { sb: b.sb, sa: b.sa, bb: b.bb, pb: pb }); }
            if (b.k === 'tbl') {
                var W = b.w, sum = W.reduce(function(a, c) { return a + c; }, 0), bd = b.bd !== false, sz0 = b.sz || 10;
                var x = '<w:tbl><w:tblPr><w:tblW w:w="' + posTw(sum) + '" w:type="dxa"/>' +
                    (bd ? '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function(e) { return '<w:' + e + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>'; }).join('') + '</w:tblBorders>' : '') +
                    '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="28" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="28" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
                    W.map(function(w) { return '<w:gridCol w:w="' + posTw(w) + '"/>'; }).join('') + '</w:tblGrid>';
                b.rows.forEach(function(r, ri) {
                    x += '<w:tr><w:trPr><w:cantSplit/>' + (ri < (b.hdr || 0) ? '<w:tblHeader/>' : '') + '</w:trPr>'; var g = 0;
                    r.forEach(function(c) {
                        var sp = c.span || 1, w = 0; for (var q = g; q < g + sp; q++) w += W[q]; g += sp;
                        x += '<w:tc><w:tcPr><w:tcW w:w="' + posTw(w) + '" w:type="dxa"/>' + (sp > 1 ? '<w:gridSpan w:val="' + sp + '"/>' : '') +
                            (c.vm === 'restart' ? '<w:vMerge w:val="restart"/>' : (c.vm === 'cont' ? '<w:vMerge/>' : '')) +
                            (c.sh ? '<w:shd w:val="clear" w:color="auto" w:fill="E7E6E6"/>' : '') + (c.va ? '<w:vAlign w:val="center"/>' : '') + '</w:tcPr>' +
                            (c.vm === 'cont' ? '<w:p/>' : posLines(c).map(function(l) { return posXLine(l, c.al, c.sz || sz0, { keep: false }); }).join('')) + '</w:tc>';
                    });
                    x += '</w:tr>';
                });
                return x + '</w:tbl>';
            }
            if (b.k === 'br') { st.pb = true; return ''; }
            return '';
        }
        function posDocx(j) {
            var M = posModel(j), st = { pb: false }, body = M.map(function(b) { return posXBlock(b, st); }).join('');
            var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
            var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + '><w:body>' + body +
                '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p><w:sectPr><w:pgSz w:w="12189" w:h="18709"/><w:pgMar w:top="567" w:right="1134" w:bottom="680" w:left="1134" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>';
            var kp = posKopSrc(), m = /^data:image\/(\w+);base64,(.*)$/.exec(kp.d) || [], ext = m[1] === 'jpeg' || m[1] === 'jpg' ? 'jpeg' : 'png';
            var zip = new JSZip();
            zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>', { createFolders: false });
            zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>', { createFolders: false });
            zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdSt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdKop" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/kop.' + ext + '"/></Relationships>', { createFolders: false });
            zip.file('word/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>', { createFolders: false });
            zip.file('word/document.xml', doc, { createFolders: false });
            zip.file('word/media/kop.' + ext, m[2] || '', { base64: true, createFolders: false });
            return zip;
        }
        function posFileName(j) { if (POS_JENIS[j].doc) return ('POS_' + (POS.singkatan || 'Kegiatan') + '_Lengkap_' + String(POS.tahun)).replace(/[^\w\-]+/g, '-') + '.docx'; return ('POS_' + POS_JENIS[j].n.replace(/&/g, 'dan') + '_' + (POS.singkatan || 'Kegiatan') + '_' + String(POS.tahun).replace('/', '-')).replace(/[^\w\-]+/g, '_').replace(/_+/g, '_') + '.docx'; }
        var POS_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        window.posWord = function() {
            if (typeof JSZip === 'undefined') return dnNote('Pustaka belum siap', 'Periksa koneksi internet lalu muat ulang halaman.', 'error');
            posSave();
            posBuild(POS.jenis).then(function(z) { return z.generateAsync({ type: 'blob', mimeType: POS_MIME, compression: 'DEFLATE' }); }).then(function(bl) {
                downloadBlob(bl, posFileName(POS.jenis)); dnNote('Word diunduh', 'Berkas .docx ukuran F4 (215 x 330 mm) siap diedit di Microsoft Word.');
            }).catch(function(e) { dnNote('Gagal membuat Word', String(e && e.message || e), 'error'); });
        };
        window.posWordAll = function() {
            if (typeof JSZip === 'undefined') return dnNote('Pustaka belum siap', 'Periksa koneksi internet lalu muat ulang halaman.', 'error');
            posSave(); var all = new JSZip(), keys = Object.keys(POS_JENIS);
            Promise.all(keys.map(function(j) { return posBuild(j).then(function(z) { return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }); }).then(function(u) { all.file(posFileName(j), u); }); }))
                .then(function() { return all.generateAsync({ type: 'blob' }); })
                .then(function(bl) { downloadBlob(bl, 'POS_' + (POS.singkatan || 'Kegiatan') + '_' + String(POS.tahun).replace('/', '-') + '_Lengkap.zip'); dnNote('ZIP diunduh', keys.length + ' berkas POS Word ada di dalam ZIP.'); })
                .catch(function(e) { dnNote('Gagal membuat ZIP', String(e && e.message || e), 'error'); });
        };
        window.posPrint = function() { var a = document.getElementById('pos-pages'); if (!a) return; [].forEach.call(a.querySelectorAll('.pos-cap,.pos-pgno'), function(e) { e.remove(); }); adPrintArea('pos-pages', 'POS Kegiatan'); posRender(); };


        /* ---------- DOKUMEN LENGKAP: berkas Word asli + penggantian variabel ---------- */
        var POS_LK_TPL = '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';
        var POS_LK_LOGO = ASET[11];
        var POS_LK_LOGO_W = 161, POS_LK_LOGO_H = 173;
        function posLkPairs() {
            var P = [], k = String(POS.kegiatan || '').trim(), sg = String(POS.singkatan || '').trim().toUpperCase(), sk = String(POS.sekolahDok || '').trim(), kn = String(POS.kepsek.nama || '').trim(), kp = String(POS.kepsek.nip || '').trim();
            if (k) { P.push(['PENILAIAN SUMATIF AKHIR SEMESTER', k.toUpperCase()]); P.push(['Penilaian Sumatif Akhir Semester', k]); }
            if (sg) P.push(['PSAS', sg]);
            if (POS.tahun) P.push(['2026/2027', POS.tahun]);
            if (kn) P.push(['Rohimah, S.Pd', kn]);
            if (kp) P.push(['196806042006042004', kp]);
            if (String(POS.komite || '').trim()) P.push(['[Nama Ketua Komite]', POS.komite.trim()]);
            if (String(POS.nomor || '').trim()) P.push(['[Nomor Surat]', POS.nomor.trim()]);
            if (String(POS.nomorSK || '').trim()) P.push(['[Nomor SK]', POS.nomorSK.trim()]);
            if (String(POS.tempat || '').trim()) P.push(['Kab. Bekasi', POS.tempat.trim()]);
            if (POS.tTtd) P.push(['30 November 2026', posTgl(POS.tTtd)]);
            if (sk) { P.push(['SDN MUARA BAKTI 01', sk.toUpperCase()]); P.push(['SDN Muara Bakti 01', sk]); }
            return P;
        }
        function posLkApply(str, esc) {
            var P = posLkPairs(); if (!P.length) return str;
            var map = {}; P.forEach(function(p) { map[p[0]] = esc(p[1]); });
            var re = new RegExp(P.map(function(p) { return p[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g');
            return str.replace(re, function(m) { return map[m]; });
        }
        function posLkDraw(rid, cx, cy, id, name) {
            return '<w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="' + name + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="' + name + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>';
        }
        function posLkDocx() {
            return JSZip.loadAsync(POS_LK_TPL, { base64: true }).then(function(zip) {
                return Promise.all([zip.file('word/document.xml').async('string'), zip.file('word/_rels/document.xml.rels').async('string'), zip.file('[Content_Types].xml').async('string')]).then(function(a) {
                    var x = a[0], rels = a[1], ct = a[2], addRel = '', i;
                    if (POS.dokKop !== false && (i = x.indexOf('KEPUTUSAN KEPALA SDN')) > -1) {
                        var ps = Math.max(x.lastIndexOf('<w:p>', i), x.lastIndexOf('<w:p ', i)), kp = posKopSrc(), m = /^data:image\/(\w+);base64,(.*)$/.exec(kp.d) || [], ext = (m[1] === 'jpeg' || m[1] === 'jpg') ? 'jpeg' : 'png';
                        var cx = 160 * 36000, cy = Math.round(cx * kp.h / kp.w); if (cy > 48 * 36000) { cy = 48 * 36000; cx = Math.round(cy * kp.w / kp.h); }
                        x = x.slice(0, ps) + '<w:p><w:pPr><w:spacing w:before="0" w:after="160"/><w:jc w:val="center"/></w:pPr><w:r>' + posLkDraw('rIdPosKop', cx, cy, 9001, 'Kop Surat') + '</w:r></w:p>' + x.slice(ps);
                        zip.file('word/media/pos_kop.' + ext, m[2] || '', { base64: true, createFolders: false });
                        addRel += '<Relationship Id="rIdPosKop" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/pos_kop.' + ext + '"/>';
                        if (ct.indexOf('Extension="' + ext + '"') < 0) ct = ct.replace('<Default ', '<Default Extension="' + ext + '" ContentType="image/' + ext + '"/><Default ');
                    }
                    var tl = x.indexOf('[TEMPEL LOGO KAB. BEKASI / TUT WURI HANDAYANI]');
                    if (POS.dokLogo !== false && !posKopIsCustom() && tl > -1) {
                        var rs = x.lastIndexOf('<w:r>', tl), re = x.indexOf('</w:r>', tl) + 6, cxl = 28 * 36000, lg = posLogoSrc(), cyl = Math.round(cxl * lg.h / lg.w); if (cyl > 34 * 36000) { cyl = 34 * 36000; cxl = Math.round(cyl * lg.w / lg.h); }
                        x = x.slice(0, rs) + '<w:r>' + posLkDraw('rIdPosLogo', cxl, cyl, 9002, 'Logo') + '</w:r>' + x.slice(re);
                        zip.file('word/media/pos_logo.png', lg.d.split(',')[1], { base64: true, createFolders: false });
                        addRel += '<Relationship Id="rIdPosLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/pos_logo.png"/>';
                        if (ct.indexOf('Extension="png"') < 0) ct = ct.replace('<Default ', '<Default Extension="png" ContentType="image/png"/><Default ');
                    }
                    x = posLkApply(x, posXe);
                    zip.file('word/document.xml', x); zip.file('[Content_Types].xml', ct);
                    zip.file('word/_rels/document.xml.rels', rels.replace('</Relationships>', addRel + '</Relationships>'));
                    return zip;
                });
            });
        }
        function posBuild(j) { return posSekReadyP().then(function() { return POS_JENIS[j].doc ? posLkDocx() : posDocx(j); }); }

        /* ---------- PRATINJAU F4: paginasi & konversi dokumen lengkap ---------- */
        var POS_PX = 96 / 25.4, POS_TK = 0, POS_TM = null, PW_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', PR_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
        function posNewPage(st) {
            var d = document.createElement('div'); d.className = 'ad-page pos-page';
            d.style.setProperty('padding', st.pad[0] + 'mm ' + st.pad[1] + 'mm ' + st.pad[2] + 'mm ' + st.pad[3] + 'mm', 'important');
            d._pb = st.pad[2] * POS_PX; st.area.appendChild(d); return d;
        }
        function posOver(pg) {
            var last = pg.lastElementChild; if (!last) return false;
            var r = pg.getBoundingClientRect(), sc = (r.height / pg.offsetHeight) || 1;
            return (last.getBoundingClientRect().bottom - r.top) / sc > pg.offsetHeight - pg._pb + 0.5;
        }
        function posCross(t) { for (var i = 0; i < t.rows.length; i++) for (var c = 0; c < t.rows[i].cells.length; c++) if (t.rows[i].cells[c].rowSpan > 1 && i + t.rows[i].cells[c].rowSpan > t.rows.length) return true; return false; }
        function posAddItem(st, el, hdr) {
            st.cur.appendChild(el);
            if (!posOver(st.cur)) return;
            var i;
            if (el.tagName === 'TABLE') {
                var moved = [];
                while ((posOver(st.cur) || posCross(el)) && el.rows.length > hdr + 1) { moved.unshift(el.rows[el.rows.length - 1]); el.deleteRow(el.rows.length - 1); }
                if (posOver(st.cur) && st.cur.children.length > 1) {
                    var tb0 = el.tBodies[0] || el; moved.forEach(function(rw) { tb0.appendChild(rw); });
                    st.cur.removeChild(el); st.cur = posNewPage(st); posAddItem(st, el, hdr); return;
                }
                if (moved.length) {
                    var t2 = el.cloneNode(false), tb = document.createElement('tbody');
                    [].forEach.call(el.children, function(c) { if (c.tagName === 'COLGROUP') t2.appendChild(c.cloneNode(true)); });
                    for (i = 0; i < hdr; i++) tb.appendChild(el.rows[i].cloneNode(true));
                    moved.forEach(function(rw) { tb.appendChild(rw); }); t2.appendChild(tb);
                    st.cur = posNewPage(st); posAddItem(st, t2, hdr);
                }
            } else if (st.cur.children.length > 1) {
                var grp = [el], pv = el.previousElementSibling;
                while (pv && pv._kn) { grp.unshift(pv); pv = pv.previousElementSibling; }
                if (!pv) grp = [el];
                grp.forEach(function(g) { st.cur.removeChild(g); }); st.cur = posNewPage(st); grp.forEach(function(g) { st.cur.appendChild(g); });
            }
        }
        function posFitZoom(a) { var z = Math.max(.35, Math.min(.95, (a.clientWidth - 24) / (215 * POS_PX))); a.style.setProperty('--posz', z); }
        function posPaint(a, items, pad, note) {
            a.innerHTML = ''; var st = { area: a, pad: pad, cur: null }; posFitZoom(a);
            var cap = document.createElement('div'); cap.className = 'pos-cap'; a.appendChild(cap); st.cur = posNewPage(st);
            items.forEach(function(it) { if (it === 'PB') { if (st.cur.children.length) st.cur = posNewPage(st); return; } if (it.kn) it.el._kn = true; posAddItem(st, it.el, it.hdr || 0); });
            var pgs = [].slice.call(a.querySelectorAll('.pos-page'));
            pgs.forEach(function(pg, i) { var l = document.createElement('div'); l.className = 'pos-pgno'; l.textContent = 'Halaman ' + (i + 1) + ' dari ' + pgs.length; a.insertBefore(l, pg.nextSibling); });
            cap.textContent = 'Pratinjau ' + pgs.length + ' halaman, kertas F4 (215 × 330 mm)' + (note ? ' · ' + note : '');
        }
        function posModelItems(M) {
            return M.map(function(b, i) {
                if (b.k === 'br') return 'PB';
                var d = document.createElement('div'); d.innerHTML = posHBlock(b);
                return { el: d.firstElementChild, hdr: b.hdr || 0, kn: b.k === 'p' && !b.i };
            });
        }
        /* konversi word/document.xml (dokumen lengkap) -> elemen HTML */
        function pwc(e, n) { for (var c = e && e.firstElementChild; c; c = c.nextElementSibling) if (c.localName === n) return c; return null; }
        function pwv(e, n) { var v = e ? e.getAttributeNS(PW_NS, n) : null; return (v === '' ? null : v); }
        function pwOn(e) { return !!e && ['0', 'false', 'none'].indexOf(pwv(e, 'val')) < 0; }
        function posLkPara(p, imgs) {
            var pPr = pwc(p, 'pPr'), div = document.createElement('div'), st = [], jc = pPr && pwc(pPr, 'jc'), sp = pPr && pwc(pPr, 'spacing'), ind = pPr && pwc(pPr, 'ind'), has = false, pb = false, hang = 0;
            st.push('text-align:' + ({ center: 'center', right: 'right', both: 'justify' }[pwv(jc, 'val')] || 'left'));
            var bef = pwv(sp, 'before'), aft = pwv(sp, 'after'), ln = pwv(sp, 'line');
            st.push('margin:' + (bef ? bef / 20 : 0) + 'pt 0 ' + (aft != null ? aft / 20 : 6) + 'pt');
            st.push('line-height:' + (((ln ? ln / 240 : 1.5) * 1.15).toFixed(3)));
            if (ind) {
                var l = +pwv(ind, 'left') || 0, h = +pwv(ind, 'hanging') || 0, f = +pwv(ind, 'firstLine') || 0; hang = h / 56.693;
                st.push('margin-left:' + (l / 56.693).toFixed(2) + 'mm'); if (h) st.push('text-indent:-' + hang.toFixed(2) + 'mm'); else if (f) st.push('text-indent:' + (f / 56.693).toFixed(2) + 'mm');
            }
            div.style.cssText = st.join(';') + ';white-space:pre-wrap';
            var tabbed = false;
            [].forEach.call(p.children, function(r) {
                if (r.localName !== 'r') return;
                var rPr = pwc(r, 'rPr'), rs = [], sz = rPr && pwc(rPr, 'sz'), col = rPr && pwc(rPr, 'color'), u = rPr && pwc(rPr, 'u');
                rs.push('font-size:' + (sz ? pwv(sz, 'val') / 2 : 12) + 'pt'); if (rPr && pwOn(pwc(rPr, 'b'))) rs.push('font-weight:700'); if (rPr && pwOn(pwc(rPr, 'i'))) rs.push('font-style:italic');
                if (u && pwv(u, 'val') !== 'none') rs.push('text-decoration:underline'); if (col && pwv(col, 'val') && pwv(col, 'val') !== 'auto') rs.push('color:#' + pwv(col, 'val'));
                var css = rs.join(';');
                [].forEach.call(r.children, function(c) {
                    var n = c.localName;
                    if (n === 't') { var s1 = document.createElement('span'); s1.style.cssText = css; s1.textContent = c.textContent; div.appendChild(s1); if (c.textContent) has = true; }
                    else if (n === 'br') { if (pwv(c, 'type') === 'page') pb = true; else div.appendChild(document.createElement('br')); }
                    else if (n === 'tab') {
                        if (hang && !tabbed) { var w = document.createElement('span'); w.style.cssText = 'display:inline-block;text-indent:0;width:' + hang.toFixed(2) + 'mm'; while (div.firstChild) w.appendChild(div.firstChild); div.appendChild(w); }
                        else { var t1 = document.createElement('span'); t1.style.cssText = 'display:inline-block;width:12.5mm'; div.appendChild(t1); }
                        tabbed = true;
                    } else if (n === 'drawing') {
                        var bl = c.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main', 'blip')[0], ex = c.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing', 'extent')[0];
                        var src = bl && imgs[bl.getAttributeNS(PR_NS, 'embed')];
                        if (src && ex) { var im = document.createElement('img'); im.src = src; im.style.cssText = 'width:' + (ex.getAttribute('cx') / 36000).toFixed(2) + 'mm;height:' + (ex.getAttribute('cy') / 36000).toFixed(2) + 'mm;vertical-align:bottom'; div.appendChild(im); has = true; }
                    }
                });
            });
            if (!has && !div.querySelector('br')) { if (pb) return { pb: true, empty: true }; div.innerHTML = '<span style="font-size:12pt">&nbsp;</span>'; }
            return { el: div, kn: !!(pPr && pwc(pPr, 'keepNext')), pb: pb };
        }
        function posLkTable(tbl, imgs) {
            var pr = pwc(tbl, 'tblPr'), g = [].map.call(pwc(tbl, 'tblGrid').children, function(c) { return pwv(c, 'w') / 56.693; }), sum = g.reduce(function(a, b) { return a + b; }, 0);
            var stl = pr && pwc(pr, 'tblStyle'), gb = stl && pwv(stl, 'val') === 'TableGrid', jc = pr && pwc(pr, 'jc'), tb = document.createElement('table'), BD = '.6pt solid #000';
            tb.style.cssText = 'border-collapse:collapse;table-layout:fixed;width:' + sum.toFixed(2) + 'mm;margin:' + (jc && pwv(jc, 'val') === 'center' ? '0 auto 4mm' : '0 0 4mm');
            tb.innerHTML = '<colgroup>' + g.map(function(w) { return '<col style="width:' + w.toFixed(2) + 'mm">'; }).join('') + '</colgroup>';
            var rows = [].filter.call(tbl.children, function(c) { return c.localName === 'tr'; }), meta = rows.map(function(tr) {
                var pos = 0; return [].filter.call(tr.children, function(c) { return c.localName === 'tc'; }).map(function(tc) {
                    var pp = pwc(tc, 'tcPr'), gs = pp && pwc(pp, 'gridSpan'), vm = pp && pwc(pp, 'vMerge'), o = { tc: tc, pp: pp, span: gs ? +pwv(gs, 'val') : 1, pos: pos, vm: vm ? (pwv(vm, 'val') === 'restart' ? 'r' : 'c') : null }; pos += o.span; return o; });
            });
            var body = document.createElement('tbody');
            meta.forEach(function(row, ri) {
                var tr = document.createElement('tr');
                row.forEach(function(c) {
                    if (c.vm === 'c') return;
                    var td = document.createElement('td'), pp = c.pp, rs = 1, st = [];
                    if (c.vm === 'r') for (var q = ri + 1; q < meta.length; q++) { if (meta[q].some(function(c2) { return c2.pos === c.pos && c2.vm === 'c'; })) rs++; else break; }
                    if (c.span > 1) td.colSpan = c.span; if (rs > 1) td.rowSpan = rs;
                    var mar = pp && pwc(pp, 'tcMar'), bd = pp && pwc(pp, 'tcBorders'), shd = pp && pwc(pp, 'shd'), va = pp && pwc(pp, 'vAlign');
                    var mv = function(n, d) { var e = mar && pwc(mar, n); return e ? pwv(e, 'w') / 56.693 : d; };
                    st.push('padding:' + mv('top', 0).toFixed(2) + 'mm ' + mv('right', 1.9).toFixed(2) + 'mm ' + mv('bottom', 0).toFixed(2) + 'mm ' + mv('left', 1.9).toFixed(2) + 'mm');
                    ['top', 'left', 'bottom', 'right'].forEach(function(sd) { var b = bd && pwc(bd, sd), v = b ? pwv(b, 'val') : null; st.push('border-' + sd + ':' + ((b ? (v !== 'none' && v !== 'nil') : gb) ? BD : 'none')); });
                    if (shd && pwv(shd, 'fill') && pwv(shd, 'fill') !== 'auto') st.push('background:#' + pwv(shd, 'fill')); st.push('vertical-align:' + (va && pwv(va, 'val') === 'center' ? 'middle' : 'top'));
                    td.style.cssText = st.join(';');
                    [].forEach.call(c.tc.children, function(ch) { if (ch.localName === 'p') { var q2 = posLkPara(ch, imgs); if (q2.el) td.appendChild(q2.el); } });
                    if (!td.firstChild) td.innerHTML = '&nbsp;'; tr.appendChild(td);
                });
                body.appendChild(tr);
            });
            tb.appendChild(body); return tb;
        }
        function posLkItems(xml, imgs) {
            var doc = new DOMParser().parseFromString(xml, 'application/xml'), body = doc.getElementsByTagNameNS(PW_NS, 'body')[0], items = [], pad = [25, 25, 25, 30];
            [].forEach.call(body.children, function(c) {
                if (c.localName === 'p') { var q = posLkPara(c, imgs); if (q.empty) { items.push('PB'); return; } items.push({ el: q.el, kn: q.kn }); if (q.pb) items.push('PB'); }
                else if (c.localName === 'tbl') items.push({ el: posLkTable(c, imgs), hdr: 0 });
                else if (c.localName === 'sectPr') { var m = pwc(c, 'pgMar'); if (m) pad = ['top', 'right', 'bottom', 'left'].map(function(k) { return Math.round(pwv(m, k) / 56.693 * 10) / 10; }); }
            });
            return { items: items, pad: pad };
        }

        /* ---------- PANEL EDITOR ---------- */
        function posGet(path) { var p = path.split('.'), o = p[0] === 't' ? posT() : POS; if (p[0] === 't') p.shift(); for (var i = 0; i < p.length; i++) { if (o == null) return ''; o = o[p[i]]; } return o == null ? '' : o; }
        function posSet(path, v) { var p = path.split('.'), o = p[0] === 't' ? posT() : POS; if (p[0] === 't') p.shift(); for (var i = 0; i < p.length - 1; i++) o = o[p[i]]; o[p[p.length - 1]] = v; }
        function posFillInputs() {
            document.querySelectorAll('#posPanel [data-pk]').forEach(function(e) { if (e.type === 'checkbox') e.checked = posGet(e.dataset.pk) !== false && !!posGet(e.dataset.pk); else e.value = posGet(e.dataset.pk); });
            var lk = !!POS_JENIS[POS.jenis].doc; document.querySelectorAll('#posPanel [data-sec]').forEach(function(e) { var on = e.dataset.sec === 'lk' ? lk : !lk; e.classList.toggle('d-none', !on); });
            posStepsUI(); posKopNoteUI();
        }
        function posPanel() {
            var f = function(l, k, t, ph) { return '<div class="kp-fg"><label>' + l + '</label><input type="' + (t || 'text') + '" data-pk="' + k + '" placeholder="' + (ph || '') + '"></div>'; };
            var ta = function(l, k, r) { return '<div class="kp-fg"><label>' + l + '</label><textarea rows="' + (r || 3) + '" data-pk="' + k + '"></textarea></div>'; };
            var opt = function(o, fn) { return Object.keys(o).map(function(x) { return '<option value="' + x + '">' + fn(x, o[x]) + '</option>'; }).join(''); };
            return '<h2 class="kp-title">Cetak POS Kegiatan</h2><p class="kp-note mb-3">Prosedur Operasional Standar (POS) siap unduh dalam format <b>Word F4</b>. Ubah nama kegiatan, redaksi di seluruh dokumen otomatis mengikuti. Gunakan kode <code>{kegiatan}</code> <code>{singkatan}</code> <code>{peserta}</code> <code>{sekolah}</code> <code>{tahun}</code> <code>{semester}</code> pada teks sendiri agar ikut berubah.</p>' +
                '<details open><summary>📌 Jenis POS &amp; Kegiatan</summary><div class="kp-dc">' +
                '<div class="kp-fg"><label>Jenis POS</label><select data-pk="jenis">' + opt(POS_JENIS, function(k, v) { return v.n; }) + '</select></div>' +
                '<div class="kp-fg"><label>Pilihan Kegiatan</label><select data-pk="preset">' + opt(POS_PRESET, function(k, v) { return k + ' - ' + v.k; }) + '<option value="CUSTOM">Kegiatan lain (ketik sendiri)</option></select></div>' +
                f('Nama Kegiatan', 'kegiatan', 'text', 'Cth: Penilaian Sumatif Akhir Semester') + f('Singkatan', 'singkatan', 'text', 'Cth: SAS') + f('Sebutan Peserta', 'peserta', 'text', 'peserta didik') + f('Tahun Pelajaran', 'tahun') +
                '<div class="kp-fg"><label>Semester</label><select data-pk="semester"><option>Ganjil</option><option>Genap</option></select></div>' +
                f('Judul POS (kosongkan = otomatis)', 'judul', 'text', 'Cth: PELAKSANAAN {KEGIATAN} ({SINGKATAN})') + '</div></details>' +
                '<details><summary>🗂️ Identitas Dokumen</summary><div class="kp-dc">' + f('Nomor POS', 'nomor', 'text', 'Cth: 421.2/POS-01/SDN.MB01/2026') + f('Tanggal Pembuatan', 'tBuat', 'date') + f('Tanggal Revisi', 'tRevisi', 'date') + f('Tanggal Efektif', 'tEfektif', 'date') + f('Tempat Penetapan (Kota)', 'tempat') + f('Titimangsa (Tanggal Tanda Tangan)', 'tTtd', 'date') + '</div></details>' +
                '<details><summary>✍️ Pejabat &amp; Penandatangan</summary><div class="kp-dc">' + f('Jabatan Pengesah', 'kepsek.jab') + f('Nama Kepala Sekolah', 'kepsek.nama') + f('NIP Kepala Sekolah', 'kepsek.nip') + f('Jabatan Penyusun', 'penyusun.jab') + f('Nama Penyusun / Ketua Panitia', 'penyusun.nama') + f('NIP Penyusun', 'penyusun.nip') + '</div></details>' +
                '<details><summary>🖼️ Kop Surat</summary><div class="kp-dc"><div class="kp-fg"><label>Jenis Kop</label><select data-pk="kopMode"><option value="sekolah">Kop dari Data Sekolah (data master)</option><option value="gambar">Gambar kop (sesuai contoh)</option><option value="teks">Teks kop dari Data Sekolah (bisa diedit di Word)</option></select></div><p class="kp-note mb-2" id="posKopNote"></p>' +
                '<div class="kp-fg"><label>Ganti Gambar Kop (PNG/JPG)</label><input type="file" accept="image/*" onchange="posKopUpload(this)"></div><button type="button" class="kp-btn kp-btn-sk" onclick="posKopReset()">↩️ Pakai Kop Contoh</button></div></details>' +
                '<details open id="posLkSec" data-sec="lk" class="d-none"><summary>📘 Dokumen PSAS Lengkap</summary><div class="kp-dc">' + f('Nama Sekolah (singkat)', 'sekolahDok', 'text', 'Cth: SDN Muara Bakti 01') + f('Nomor SK', 'nomorSK', 'text', 'Mengisi [Nomor SK]') + f('Nama Ketua Komite', 'komite', 'text', 'Mengisi [Nama Ketua Komite]') + '<label class="pos-chk"><input type="checkbox" data-pk="dokKop"> Sisipkan kop sekolah di halaman SK</label><label class="pos-chk"><input type="checkbox" data-pk="dokLogo"> Ganti placeholder logo dengan lambang dari kop</label><p class="kp-note mb-0">Nomor POS (bagian Identitas Dokumen) mengisi [Nomor Surat]. Tempat dan titimangsa mengisi lembar pengesahan dan SK. Nama dan NIP Kepala Sekolah dari bagian Pejabat.</p></div></details>' +
                '<details data-sec="n"><summary>📚 Redaksi Isi (satu butir per baris)</summary><div class="kp-dc">' + ta('Tujuan', 't.tujuan', 4) + ta('Dasar Hukum', 't.dasar', 8) + ta('Kualifikasi Pelaksana', 't.kualif', 4) + ta('Keterkaitan', 't.kait', 4) + ta('Peralatan / Perlengkapan', 't.alat', 4) + ta('Peringatan', 't.peringatan', 3) + ta('Pencatatan dan Pendataan', 't.catat', 4) + '</div></details>' +
                '<details data-sec="n"><summary>👥 Nama Pelaksana (kolom bagan)</summary><div class="kp-dc">' + f('Pelaksana 1', 'roles.0') + f('Pelaksana 2', 'roles.1') + f('Pelaksana 3', 'roles.2') + f('Pelaksana 4', 'roles.3') + '</div></details>' +
                '<details open data-sec="n"><summary>🧭 Langkah Prosedur</summary><div class="kp-dc"><div id="posSteps"></div><button type="button" class="kp-btn kp-btn-add" onclick="posStepAdd()">➕ Tambah Langkah</button></div></details>' +
                '<div class="kp-bg"><button type="button" class="kp-btn kp-btn-sk" onclick="posWord()">📄 Unduh Word (.docx) F4</button><button type="button" class="kp-btn kp-btn-sk" onclick="posWordAll()">🗜️ Unduh Semua Jenis POS (ZIP)</button><button type="button" class="kp-btn kp-btn-print" onclick="posPrint()">🖨️ Cetak / PDF (F4)</button><button type="button" class="kp-btn kp-btn-print" onclick="posRefreshSK()">🔄 Ambil Ulang dari Data SK</button><button type="button" class="kp-btn kp-btn-reset" onclick="posReset()">♻️ Kembalikan Redaksi Standar</button></div>';
        }
        function posStepsUI() {
            var T = posT(), box = document.getElementById('posSteps'); if (!box) return;
            box.innerHTML = T.steps.map(function(s, i) {
                return '<div class="pos-st"><div class="pos-st-h"><b>Langkah ' + (i + 1) + '</b><span><button type="button" onclick="posStepMove(' + i + ',-1)" title="Naik">↑</button><button type="button" onclick="posStepMove(' + i + ',1)" title="Turun">↓</button><button type="button" onclick="posStepDel(' + i + ')" title="Hapus">🗑</button></span></div>' +
                    '<textarea rows="3" data-si="' + i + '" data-sf="u" placeholder="Uraian kegiatan"></textarea><div class="pos-chips">' +
                    [0, 1, 2, 3].map(function(r) { return '<label><input type="checkbox" data-si="' + i + '" data-sf="p" data-r="' + r + '"' + ((s.p || []).indexOf(r) > -1 ? ' checked' : '') + '> ' + escapeHTML(posTok(POS.roles[r] || ('Pelaksana ' + (r + 1)))) + '</label>'; }).join('') +
                    '</div><div class="pos-st3"><input data-si="' + i + '" data-sf="k" placeholder="Kelengkapan"><input data-si="' + i + '" data-sf="w" placeholder="Waktu"><input data-si="' + i + '" data-sf="o" placeholder="Output"></div></div>';
            }).join('') || '<div class="kp-note">Belum ada langkah. Tekan Tambah Langkah.</div>';
            box.querySelectorAll('[data-sf]').forEach(function(e) { if (e.dataset.sf !== 'p') e.value = T.steps[+e.dataset.si][e.dataset.sf] || ''; });
        }
        window.posStepAdd = function() { posT().steps.push({ u: '', p: [2], k: '', w: '', o: '' }); posSave(); posStepsUI(); posRender(); };
        window.posStepDel = function(i) { posT().steps.splice(i, 1); posSave(); posStepsUI(); posRender(); };
        window.posStepMove = function(i, d) { var a = posT().steps, j = i + d; if (j < 0 || j >= a.length) return; var t = a[i]; a[i] = a[j]; a[j] = t; posSave(); posStepsUI(); posRender(); };
        window.posKopReset = function() { POS.kopCustom = null; POS.kopMode = 'gambar'; posSave(); posFillInputs(); posRender(); };
        window.posKopUpload = function(inp) {
            var f = inp.files && inp.files[0]; if (!f) return;
            if (!/^image\//.test(f.type)) { inp.value = ''; return dnNote('Bukan gambar', 'Pilih berkas PNG atau JPG.', 'error'); }
            var r = new FileReader();
            r.onload = function() {
                var im = new Image();
                im.onload = function() {
                    var sc = Math.min(1, 1600 / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
                    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
                    POS.kopCustom = { d: c.toDataURL('image/png'), w: c.width, h: c.height }; POS.kopMode = 'gambar'; posSave(); posFillInputs(); posRender();
                    dnNote('Kop diganti', 'Gambar kop baru dipakai pada pratinjau dan berkas Word.');
                };
                im.onerror = function() { dnNote('Gambar tidak terbaca', 'Coba berkas gambar lain.', 'error'); };
                im.src = r.result;
            };
            r.readAsDataURL(f); inp.value = '';
        };
        window.posRefreshSK = function() { if (!ensureSKData()) return dnNote('Data SK belum termuat', 'Buka menu Data SK Panitia terlebih dahulu.', 'info'); posFillSK(true); posSave(); posFillInputs(); posRender(); dnNote('Diperbarui', 'Nama pejabat dan kota diambil ulang dari Data SK. Kop surat mengikuti menu Data Sekolah.'); };
        window.posReset = function() {
            var go = function() { POS.t[POS.jenis] = posTpl(POS.jenis); posSave(); posFillInputs(); posRender(); };
            if (typeof Swal === 'undefined') return go();
            Swal.fire({ title: 'Kembalikan redaksi standar?', text: 'Seluruh redaksi dan langkah pada jenis POS ini kembali ke bawaan.', icon: 'question', showCancelButton: true, confirmButtonText: 'Ya, kembalikan', cancelButtonText: 'Batal' }).then(function(x) { if (x.isConfirmed) go(); });
        };
        window.posRender = function() {
            var a = document.getElementById('pos-pages'); if (!a || !POS) return;
            if (posNeedSek() && !posSekIsReady()) { posSekEnsure().then(function() { posRender(); }); return; } posKopNoteUI(); var tk = ++POS_TK; clearTimeout(POS_TM);
            if (POS_JENIS[POS.jenis].doc) {
                POS_TM = setTimeout(function() {
                    posLkDocx().then(function(zip) { return zip.file('word/document.xml').async('string'); }).then(function(xml) {
                        if (tk !== POS_TK) return;
                        var imgs = { rIdPosKop: posKopSrc().d, rIdPosLogo: posLogoSrc().d }, o = posLkItems(xml, imgs);
                        posPaint(a, o.items, o.pad, 'mengikuti berkas Word yang diunduh');
                    }).catch(function(e) { if (tk === POS_TK) a.innerHTML = '<div class="kp-empty"><i class="fa-solid fa-triangle-exclamation"></i><b>Gagal menampilkan dokumen lengkap</b><span>' + escapeHTML(String(e && e.message || e)) + '</span></div>'; });
                }, 140);
                return;
            }
            try { posPaint(a, posModelItems(posModel()), [10, 20, 12, 20]); }
            catch (e) { a.innerHTML = '<div class="kp-empty"><i class="fa-solid fa-triangle-exclamation"></i><b>Gagal menampilkan POS</b><span>' + escapeHTML(e.message) + '</span></div>'; }
        };
        window.posInit = function() {
            var pg = document.getElementById('page-cetak-pos'); if (!pg) return;
            if (!POS_INITED) {
                POS_INITED = true; posLoad();
                pg.innerHTML = '<div class="row g-3"><div class="col-lg-4 col-xl-3 btn-print-action"><div class="kp-panel" id="posPanel"></div></div><div class="col-lg-8 col-xl-9"><div class="ad-stage" id="pos-pages"></div></div></div>';
                var pn = document.getElementById('posPanel'); pn.innerHTML = posPanel();
                var onIn = function(ev) {
                    var e = ev.target;
                    if (e.dataset.pk) {
                        var k = e.dataset.pk;
                        if (k === 'preset') { if (e.value !== 'CUSTOM' && POS_PRESET[e.value]) { var pr = POS_PRESET[e.value]; POS.kegiatan = pr.k; POS.singkatan = pr.s; POS.peserta = pr.p; } POS.preset = e.value; posSave(); posFillInputs(); posRender(); return; }
                        if (k === 'jenis') { POS.jenis = e.value; POS.judul = ''; if (POS_JENIS[e.value].doc && POS.preset === 'SAS') { var pp = POS_PRESET.PSAS; POS.preset = 'PSAS'; POS.kegiatan = pp.k; POS.singkatan = pp.s; POS.peserta = pp.p; } posSave(); posFillInputs(); posRender(); return; }
                        posSet(k, e.type === 'checkbox' ? e.checked : e.value);
                        if (k === 'kegiatan' || k === 'singkatan' || k === 'peserta') { POS.preset = 'CUSTOM'; var ps = pn.querySelector('[data-pk="preset"]'); if (ps) ps.value = 'CUSTOM'; }
                        if (k.indexOf('roles.') === 0 && ev.type === 'change') posStepsUI();
                        posSave(); posRender();
                    } else if (e.dataset.sf) {
                        var s = posT().steps[+e.dataset.si]; if (!s) return;
                        if (e.dataset.sf === 'p') { var r = +e.dataset.r, ix = s.p.indexOf(r); if (e.checked && ix < 0) s.p.push(r); if (!e.checked && ix > -1) s.p.splice(ix, 1); s.p.sort(); }
                        else s[e.dataset.sf] = e.value;
                        posSave(); posRender();
                    }
                };
                window.addEventListener('resize', function() { var a = document.getElementById('pos-pages'); if (a && a.offsetParent) posFitZoom(a); });
                pn.addEventListener('input', onIn); pn.addEventListener('change', function(ev) { if (ev.target.type === 'checkbox' || ev.target.tagName === 'SELECT' || (ev.target.dataset.pk || '').indexOf('roles.') === 0 || ev.target.type === 'date') onIn(ev); });
            }
            cjEnsureSekolah(function() { posFillSK(false); posSave(); posFillInputs(); posRender(); });
        };

        /* ================= SIDEBAR AKORDEON ================= */
        window.toggleNavGroup = function(el) {
            var g = el.closest('.nav-group'), open = g.classList.contains('open');
            document.querySelectorAll('.nav-group').forEach(function(x) { x.classList.remove('open'); });
            if (!open) g.classList.add('open');
        };
        window.syncNavGroups = function() {
            var act = document.querySelector('.nav-item-custom.active'), g = act ? act.closest('.nav-group') : null;
            document.querySelectorAll('.nav-group').forEach(function(x) { x.classList.toggle('open', x === g); });
        };

        /* ================= CADANGAN & PULIHKAN DATA ================= */
        var BACKUP_KEYS = ['dbSiswa', 'dbJadwal', 'dbJadwalKelas', 'dbSekolah', 'dbSK', 'dbPanitia', 'dbSKTeks', 'kpList', 'modeKartu', 'modeJadwal', 'kartuTema', 'kartuJadwalKelas', 'kdNisn', 'kdNuptk', 'kdNrg', 'cjSetting', 'kpDesain', 'posState'];
        window.backupData = function() {
            var data = {};
            BACKUP_KEYS.forEach(function(k) { var v = localStorage.getItem(k); if (v !== null) data[k] = v; });
            var obj = { app: 'kartu-ujian-sk', versi: 1, tanggal: new Date().toISOString(), data: data };
            downloadBlob(new Blob([JSON.stringify(obj)], { type: 'application/json' }), 'Cadangan_Kartu_Ujian_' + adIso(new Date()) + '.json');
            dnNote('Cadangan diunduh', Object.keys(data).length + ' kelompok data tersimpan di file cadangan.');
        };
        window.restoreData = function(input) {
            var f = input.files && input.files[0]; if (!f) return;
            var r = new FileReader();
            r.onload = function() {
                try {
                    var obj = JSON.parse(r.result);
                    if (!obj || obj.app !== 'kartu-ujian-sk' || !obj.data) throw new Error('Bukan file cadangan aplikasi ini.');
                    Swal.fire({ title: 'Pulihkan data?', text: 'Data di browser ini akan diganti dengan isi file cadangan.', icon: 'question', showCancelButton: true, confirmButtonText: 'Ya, pulihkan', cancelButtonText: 'Batal' }).then(function(x) {
                        if (!x.isConfirmed) return;
                        BACKUP_KEYS.forEach(function(k) { if (typeof obj.data[k] === 'string' && obj.data[k].length < 15000000) localStorage.setItem(k, obj.data[k]); });
                        location.reload();
                    });
                } catch (e) { dnNote('File tidak valid', e.message, 'error'); }
                input.value = '';
            };
            r.readAsText(f);
        };
        var baseDash2 = renderDashboard;
        renderDashboard = function() {
            baseDash2();
            var c = document.getElementById('dashboardContainer'); if (!c) return;
            function step(n, pg, t, d) { return '<div class="col-md-6 col-xl-3 mb-3"><div class="step-card" onclick="showPage(\'' + pg + '\')"><div class="step-no">' + n + '</div><div><b>' + t + '</b><span>' + d + '</span></div></div></div>'; }
            c.insertAdjacentHTML('beforeend',
                '<div class="col-12"><div class="qa-head">Mulai Cepat <small>Empat langkah menuju kartu siap cetak</small></div></div>' +
                step(1, 'sekolah', 'Isi Data Sekolah', 'Kop, judul kartu, tanda tangan dan stempel') + step(2, 'siswa', 'Impor Data Siswa', 'Unduh template Excel, isi, lalu impor') +
                step(3, 'jadwal', 'Atur Jadwal Ujian', 'Hari, tanggal, pukul, dan mata pelajaran') + step(4, 'cetak', 'Cetak Kartu', 'Pilih warna kartu lalu cetak ke kertas A4') +
                '<div class="col-12"><div class="qa-head">Cadangan Data <small>Simpan agar aman saat berganti perangkat atau membersihkan browser</small></div></div>' +
                '<div class="col-12 mb-3"><div class="backup-box"><p>Unduh cadangan data yang tersimpan di browser ini (data siswa, jadwal, sekolah, SK, kartu panitia, dan pengaturan). Gunakan file cadangan untuk memulihkannya kapan saja.</p>' +
                '<div class="d-flex gap-2 flex-wrap"><button class="btn btn-primary btn-sm px-3" onclick="backupData()"><i class="fa-solid fa-download me-1"></i> Unduh Cadangan</button>' +
                '<button class="btn btn-warning btn-sm px-3" onclick="document.getElementById(\'restoreFile\').click()"><i class="fa-solid fa-upload me-1"></i> Pulihkan dari File</button>' +
                '<input type="file" id="restoreFile" accept=".json,application/json" class="d-none" onchange="restoreData(this)"></div></div></div>');
        };

        /* ================= DASHBOARD TAMPILAN BARU (sesuai desain referensi) ================= */
        var AX_IMG = {"sekolah": ASET[12], "siswa": ASET[13], "jadwal": ASET[14], "panitia": ASET[15], "kartu": ASET[16], "meja": ASET[17], "ljk": ASET[18], "denah": ASET[19], "sk": ASET[20], "csk": ASET[21], "idc": ASET[22]};
        var AX_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        var AX_BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        function axPad(n) { return (n < 10 ? '0' : '') + n; }
        function axClockText() {
            var d = new Date();
            return (AX_HARI[d.getDay()] + ', ' + d.getDate() + ' ' + AX_BLN[d.getMonth()] + ' ' + d.getFullYear()).toUpperCase() + ' - ' + axPad(d.getHours()) + '.' + axPad(d.getMinutes()) + '.' + axPad(d.getSeconds());
        }
        function axTick() { var c = document.getElementById('axClock'); if (c) c.textContent = axClockText(); }
        setInterval(axTick, 1000);

        function axCounts() {
            var nS = dbSiswa.length, nJ = dbJadwal.length, nP = dbPanitia.length;
            if (!isGAS()) {
                try {
                    if (!isSiswaLoaded) nS = (JSON.parse(localStorage.getItem('dbSiswa')) || mockSiswa).length;
                    if (!isJadwalLoaded) nJ = (JSON.parse(localStorage.getItem('dbJadwal')) || mockJadwal).length;
                    if (!isSKLoaded) nP = (JSON.parse(localStorage.getItem('dbPanitia')) || mockPanitia).length;
                } catch (e) {}
            }
            return { s: nS, j: nJ, p: nP };
        }
        function axTile(onclick, icon, title, sub) {
            var ic = AX_IMG[icon] ? '<span class="ax-ti"><img src="' + AX_IMG[icon] + '" alt="" width="54" height="54"></span>'
                : '<span class="ax-ti ax-fa ' + icon.split('|')[1] + '"><i class="fa-solid ' + icon.split('|')[0] + '"></i></span>';
            return '<button type="button" class="ax-tile" onclick="' + onclick + '">' + ic + '<span class="ax-tt"><b>' + title + '</b><small>' + sub + '</small></span></button>';
        }
        function axGo(pg) { return "showPage('" + pg + "')"; }
        function axSec(key, cls, ico, title, sub, tiles, extra, art) {
            return '<section class="ax-sec ax-' + cls + (art ? ' has-art' : '') + '" data-sec="' + key + '">' +
                '<div class="ax-sh"><span class="ax-sh-ic"><i class="fa-solid ' + ico + '"></i></span><b>' + title + '</b><span class="ax-sh-bar"></span><em>' + sub + '</em>' +
                '<button type="button" class="ax-all" onclick="axAll(\'' + key + '\', this)">Lihat semua <i class="fa-solid fa-arrow-right"></i></button></div>' +
                '<div class="ax-grid">' + tiles + '</div>' + (extra ? '<div class="ax-grid ax-extra" hidden>' + extra + '</div>' : '') +
                (art ? '<div class="ax-art2" aria-hidden="true"></div>' : '') + '</section>';
        }
        window.axAll = function(key, btn) {
            var sec = btn.closest('.ax-sec'), ex = sec ? sec.querySelector('.ax-extra') : null;
            if (ex) {
                var show = ex.hasAttribute('hidden');
                if (show) ex.removeAttribute('hidden'); else ex.setAttribute('hidden', '');
                btn.firstChild.nodeValue = show ? 'Tampilkan lebih sedikit ' : 'Lihat semua ';
            }
            var g = document.querySelector('.nav-group[data-group="' + key + '"]');
            if (g) {
                document.querySelectorAll('.nav-group').forEach(function(x) { x.classList.remove('open'); });
                g.classList.add('open');
                try { g.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
            }
        };
        window.axSearchGo = function() {
            var q = (document.getElementById('axSearch').value || '').trim();
            openCmdk();
            var i = document.getElementById('cmdkInput');
            if (i) { i.value = q; cmdIdx = 0; cmdRender(); }
        };

        renderDashboard = function() {
            var nama = (currentUser && currentUser.fullname) ? escapeHTML(currentUser.fullname) : 'Pengguna';
            if (String(nama).trim().toLowerCase() === 'super admin') nama = 'Tukang Input Data';
            var jam = new Date().getHours();
            var sapa = jam < 11 ? 'Selamat pagi' : (jam < 15 ? 'Selamat siang' : (jam < 18 ? 'Selamat sore' : 'Selamat malam'));
            var n = axCounts();
            var fotoTxt = modeKartu === 'tanpa' ? 'Tanpa foto' : 'Dengan foto';
            var jadwalTxt = modeJadwal === 'tanpa_jadwal' ? 'Tanpa jadwal' : 'Dengan jadwal';

            var hero = '<div class="ax-hero"><div class="ax-hero-art" role="img" aria-label="Siswa dan sekolah: Sukses Ujian, Raih Masa Depan Gemilang"></div>' +
                '<div class="ax-hero-in"><div class="ax-date"><i class="fa-solid fa-clock" aria-hidden="true"></i><span id="axClock">' + axClockText() + '</span></div>' +
                '<h2>' + sapa + ', <em>' + nama + '</em></h2>' +
                '<p>Kelola data peserta, jadwal ujian, serta pencetakan kartu dan SK<br>Kepanitiaan dalam satu panel yang rapi.</p>' +
                '<button type="button" class="ax-btn" onclick="' + axGo('cetak') + '"><i class="fa-solid fa-id-card" aria-hidden="true"></i> Cetak Kartu Ujian <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button></div></div>';

            function stat(cls, ic, wm, v, l) {
                return '<div class="ax-stat ' + cls + '"><span class="ax-stat-ic"><i class="fa-solid ' + ic + '"></i></span><div class="ax-stat-tx"><div class="ax-stat-n">' + v + '</div><div class="ax-stat-l">' + l + '</div></div><i class="fa-solid ' + wm + ' ax-stat-wm" aria-hidden="true"></i></div>';
            }
            var stats = '<div class="ax-stats">' +
                stat('s1', 'fa-users', 'fa-users', n.s, 'Total siswa') +
                stat('s2', 'fa-calendar-days', 'fa-calendar-days', n.j, 'Mata pelajaran terjadwal') +
                stat('s3', 'fa-user-group', 'fa-user-group', n.p, 'Anggota panitia') +
                '<div class="ax-stat s4"><span class="ax-stat-ic"><i class="fa-regular fa-image"></i></span><div class="ax-stat-tx"><span>' + fotoTxt + '</span><span>' + jadwalTxt + '</span><span>Mode kartu aktif</span></div><i class="fa-solid fa-id-card ax-stat-wm" aria-hidden="true"></i></div></div>';

            var secMaster = axSec('data-master', 'blue', 'fa-layer-group', 'Data Master', 'Kelola data dasar',
                axTile(axGo('sekolah'), 'sekolah', 'Data Sekolah', 'Kop. Judul, TTD &amp; Stempel') +
                axTile(axGo('siswa'), 'siswa', 'Data Siswa', 'Impor Excel dan foto') +
                axTile(axGo('jadwal'), 'jadwal', 'Jadwal Ujian', 'Mapel dan waktu') +
                axTile(axGo('panitia'), 'panitia', 'Data Panitia', 'Susunan panitia &amp; pengawas'));

            var secCetak = axSec('pengaturan-ujian', 'green', 'fa-circle-check', 'Pencetakan Ujian', 'Kartu dan nomor peserta',
                axTile(axGo('cetak'), 'kartu', 'Cetak Kartu', 'Kartu 10,5 &times; 8,5 cm, 4 per halaman') +
                axTile(axGo('cetak-presisi'), 'meja', 'Cetak No Meja', 'Presisi F4/Folio') +
                axTile(axGo('cetak-ljk'), 'ljk', 'Cetak LJK', 'Lembar jawaban komputer A4') +
                axTile(axGo('cetak-denah'), 'denah', 'Cetak Denah', 'Aturan, denah &amp; daftar hadir F4'),
                axTile("showPage('cetak-denah'); dnMenu('absen')", 'fa-clipboard-list|c-green', 'Cetak Daftar Hadir', 'Daftar hadir peserta F4') +
                axTile("showPage('cetak-denah'); dnMenu('pengawas')", 'fa-user-tie|c-blue', 'Daftar Hadir Pengawas', 'Tanda tangan pengawas ruang'));

            var secPanitia = axSec('kepanitiaan', 'purple', 'fa-shield-halved', 'Kepanitiaan', 'Surat keputusan panitia',
                axTile(axGo('sk'), 'sk', 'Data SK Panitia', 'SK Kepanitiaan F4') +
                axTile(axGo('cetak-sk'), 'csk', 'Cetak SK Panitia', 'Format resmi') +
                axTile(axGo('cetak-panitia'), 'idc', 'ID Card Panitia', 'Kartu identitas panitia'), '', true);

            var secAdm = axSec('administrasi-kegiatan', 'orange', 'fa-people-roof', 'Administrasi Kegiatan', 'Berita acara dan kehadiran',
                axTile(axGo('cetak-ba'), 'fa-file-lines|c-orange', 'Berita Acara', 'Otomatis sesuai jenis kegiatan') +
                axTile(axGo('cetak-hadir-panitia'), 'fa-clipboard-user|c-green', 'Daftar Hadir Panitia', 'Tanda tangan dari Data SK') +
                axTile(axGo('cetak-pos'), 'fa-diagram-project|c-purple', 'POS Kegiatan', 'Prosedur standar, unduh Word F4'));

            var secId = axSec('kartu-identitas', 'teal', 'fa-id-card', 'Kartu Identitas', 'NISN, NUPTK dan NRG',
                axTile(axGo('kartu-nisn'), 'fa-user-graduate|c-blue', 'Kartu NISN', 'Identitas peserta didik') +
                axTile(axGo('kartu-nuptk'), 'fa-chalkboard-user|c-teal', 'Kartu NUPTK', 'Identitas pendidik') +
                axTile(axGo('kartu-nrg'), 'fa-medal|c-orange', 'Kartu NRG', 'Registrasi guru'));

            var backup = '<section class="ax-sec ax-blue"><div class="ax-sh"><span class="ax-sh-ic"><i class="fa-solid fa-cloud-arrow-down"></i></span><b>Cadangan Data</b><span class="ax-sh-bar"></span><em>Simpan agar aman saat berganti perangkat</em></div>' +
                '<div class="ax-grid" style="display:block;padding-left:0"><div class="ax-backup"><p>Unduh cadangan data yang tersimpan di browser ini (data siswa, jadwal, sekolah, SK, kartu panitia, dan pengaturan). Gunakan file cadangan untuk memulihkannya kapan saja.</p>' +
                '<div class="d-flex gap-2 flex-wrap"><button class="btn btn-primary btn-sm px-3" onclick="backupData()"><i class="fa-solid fa-download me-1"></i> Unduh Cadangan</button>' +
                '<button class="btn btn-warning btn-sm px-3" onclick="document.getElementById(\'restoreFile\').click()"><i class="fa-solid fa-upload me-1"></i> Pulihkan dari File</button>' +
                '<input type="file" id="restoreFile" accept=".json,application/json" class="d-none" onchange="restoreData(this)"></div></div></div></section>';

            var c = document.getElementById('dashboardContainer'); if (!c) return;
            c.className = 'ax-dash';
            c.innerHTML = hero + stats + secMaster + secCetak + secPanitia + secAdm + secId + backup;
            axTick();
        };

        (function() {
            var m = document.getElementById('mainApp');
            if (m && !m.querySelector('.ax-wave')) m.insertAdjacentHTML('beforeend', '<div class="ax-wave" aria-hidden="true"></div>');
        })();

        // Tunggu dokumen termuat semua untuk inisiasi event/page
        document.addEventListener('DOMContentLoaded', function() {

        var inputFoto = document.getElementById('sFotoFile');
            if(inputFoto) inputFoto.addEventListener('change', function(e) { handleFotoUpload(this); });
            if (sessionToken && (!currentUser || typeof currentUser !== 'object' || typeof currentUser.username !== 'string' || sessionExpired())) {
                sessionToken = null; currentUser = null;
                ['sessionToken','currentUser','sessionStart','lastActive'].forEach(function(k) { try { localStorage.removeItem(k); } catch (e) {} });
            }
            buildImutWarnaUI(); setImutWarna(localStorage.getItem('imutWarna') || 'biru');
            checkLoginState();
            var lastTouch = 0;
            ['click', 'keydown', 'touchstart', 'scroll'].forEach(function(ev) {
                document.addEventListener(ev, function() {
                    var n = Date.now(); if (!sessionToken || n - lastTouch < 15000) return;
                    lastTouch = n; try { localStorage.setItem('lastActive', String(n)); } catch (e) {}
                }, { passive: true, capture: true });
            });
            setInterval(function() {
                if (sessionToken && sessionExpired()) { window.logout(); Swal.fire('Sesi berakhir', 'Anda keluar otomatis demi keamanan. Silakan login kembali.', 'info'); }
            }, 30000);

            /* Validasi berkas yang dipilih: ukuran & jenis (berlaku untuk semua input file) */
            document.addEventListener('change', function(e) {
                var el = e.target; if (!el || el.type !== 'file' || !el.files || !el.files[0]) return;
                var f = el.files[0], isImg = /^image\//.test(el.accept || '') || /image/.test(el.accept || '');
                var max = isImg ? 3 * 1024 * 1024 : 15 * 1024 * 1024, bad = '';
                if (f.size > max) bad = 'Ukuran berkas terlalu besar (maksimal ' + (max / 1048576) + ' MB).';
                else if (isImg && !/^image\/(png|jpe?g|gif|webp)$/.test(f.type)) bad = 'Hanya gambar PNG, JPG, GIF, atau WEBP yang diizinkan.';
                if (bad) { e.stopImmediatePropagation(); e.stopPropagation(); el.value = ''; Swal.fire('Berkas ditolak', bad, 'warning'); }
            }, true);
        });

        window.addEventListener('error', function(e) { try { console.error('App error:', e.message); } catch (x) {} });
        window.addEventListener('unhandledrejection', function(e) { try { console.error('Promise error:', e.reason); } catch (x) {} });

    })();
    