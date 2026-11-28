// Manajemen Sesi & Autentikasi e-KP4 SMKN 1 Wakatobi
const SESSION_KEY_KP4 = "ekp4_smkn1wakatobi_session";
let currentUserKP4 = null;

document.addEventListener("DOMContentLoaded", () => {
    inisialisasiSesiLogin();
});

function inisialisasiSesiLogin() {
    const rawSession = localStorage.getItem(SESSION_KEY_KP4) || sessionStorage.getItem(SESSION_KEY_KP4);
    if (rawSession) {
        try {
            currentUserKP4 = JSON.parse(rawSession);
            tampilkanAplikasiUtama(currentUserKP4);
            return;
        } catch (e) {
            localStorage.removeItem(SESSION_KEY_KP4);
            sessionStorage.removeItem(SESSION_KEY_KP4);
        }
    }
    tampilkanHalamanLogin();
}

function tampilkanHalamanLogin() {
    document.getElementById("loginScreen").classList.remove("hidden");
    document.getElementById("mainAppWrapper").classList.add("hidden");
}

function togglePasswordLogin() {
    const inputPass = document.getElementById("loginPassword");
    const iconEye = document.getElementById("iconEyePass");
    if (inputPass.type === "password") {
        inputPass.type = "text";
        iconEye.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>`;
    } else {
        inputPass.type = "password";
        iconEye.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>`;
    }
}

function tampilkanPesanLogin(pesan) {
    const el = document.getElementById("loginAlert");
    el.textContent = pesan;
    el.classList.remove("hidden");
}

function lupaPasswordInfo(e) {
    e.preventDefault();
    tampilkanPesanLogin("Silakan hubungi Admin / Operator Sekolah SMKN 1 Wakatobi untuk reset password akun Anda.");
}

async function prosesLogin(event) {
    event.preventDefault();
    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    const rememberMe = document.getElementById("rememberMe").checked;
    const btnLogin = document.getElementById("btnSubmitLogin");
    const alertEl = document.getElementById("loginAlert");

    alertEl.classList.add("hidden");

    if (!username || !password) {
        tampilkanPesanLogin("Username / No. HP dan Password wajib diisi.");
        return;
    }

    btnLogin.disabled = true;
    btnLogin.innerHTML = `<span>Memverifikasi...</span>`;

    try {
        // 1. Cek sebagai Admin (tabel admin: username & password)
        let adminData = null;
        let adminErr = null;
        try {
            const resAdmin = await supabaseClient
                .from("admin")
                .select("*")
                .eq("username", username)
                .eq("password", password)
                .maybeSingle();
            adminData = resAdmin.data;
            adminErr = resAdmin.error;
        } catch (eAdmin) {
            adminErr = eAdmin;
        }

        if (!adminErr && adminData) {
            const sessionObj = {
                role: "admin",
                nama: adminData.nama || adminData.nama_admin || adminData.username || "Administrator",
                username: adminData.username
            };
            simpanSesiDanMasuk(sessionObj, rememberMe);
            return;
        }

        // 2. Cek sebagai Guru (tabel guru: no_hp & password)
        const { data: guruData, error: guruErr } = await supabaseClient
            .from("guru")
            .select("*")
            .eq("no_hp", username)
            .eq("password", password)
            .maybeSingle();

        if (guruErr && adminErr) {
            throw new Error(adminErr.message || guruErr.message);
        }

        if (guruData) {
            const sessionObj = {
                role: "guru",
                id_guru: guruData.id_guru ?? guruData.id,
                nama_guru: guruData.nama_guru,
                nip: String(guruData.nip || "").trim(),
                no_hp: guruData.no_hp
            };
            simpanSesiDanMasuk(sessionObj, rememberMe);
            return;
        }

        if (adminErr) {
            console.warn("Peringatan query tabel admin:", adminErr.message);
        }

        tampilkanPesanLogin("Username / No. HP atau Password tidak sesuai.");
    } catch (err) {
        console.error("Login error:", err);
        tampilkanPesanLogin("Gagal terhubung ke server: " + err.message);
    } finally {
        btnLogin.disabled = false;
        btnLogin.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>
            </svg>
            <span>Login</span>
        `;
    }
}

function simpanSesiDanMasuk(sessionObj, rememberMe) {
    currentUserKP4 = sessionObj;
    const serialized = JSON.stringify(sessionObj);
    if (rememberMe) {
        localStorage.setItem(SESSION_KEY_KP4, serialized);
        sessionStorage.removeItem(SESSION_KEY_KP4);
    } else {
        sessionStorage.setItem(SESSION_KEY_KP4, serialized);
        localStorage.removeItem(SESSION_KEY_KP4);
    }
    tampilkanAplikasiUtama(sessionObj);
}

function logoutKP4() {
    localStorage.removeItem(SESSION_KEY_KP4);
    sessionStorage.removeItem(SESSION_KEY_KP4);
    currentUserKP4 = null;
    location.reload();
}

function tampilkanAplikasiUtama(user) {
    document.getElementById("loginScreen").classList.add("hidden");
    document.getElementById("mainAppWrapper").classList.remove("hidden");

    const badgeUser = document.getElementById("userSessionBadge");
    if (badgeUser) {
        badgeUser.textContent = user.role === "admin"
            ? `Admin: ${user.nama}`
            : `Guru: ${user.nama_guru}`;
    }

    const btnCetakSemuaDesktop = document.getElementById("btnCetakSemuaDesktop");
    const btnCetakSemuaMobile = document.getElementById("btnCetakSemuaMobile");

    if (user.role === "admin") {
        if (btnCetakSemuaDesktop) btnCetakSemuaDesktop.classList.remove("hidden");
        if (btnCetakSemuaMobile) btnCetakSemuaMobile.classList.remove("hidden");
    } else {
        if (btnCetakSemuaDesktop) btnCetakSemuaDesktop.classList.add("hidden");
        if (btnCetakSemuaMobile) btnCetakSemuaMobile.classList.add("hidden");
    }

    sinkronAkunKeFormKP4(user);
}

// Menunggu daftarGuru di app.js selesai dimuat lalu mengunci/memilih guru yang login
function sinkronAkunKeFormKP4(user) {
    let percobaan = 0;
    const interval = setInterval(async () => {
        percobaan++;
        const selectGuru = document.getElementById("pilihGuru");
        if (selectGuru && typeof daftarGuru !== "undefined" && daftarGuru.length > 0) {
            clearInterval(interval);

            if (user.role === "guru") {
                const idx = daftarGuru.findIndex(g =>
                    (user.nip && String(g.nip || "").trim() === user.nip) ||
                    (user.no_hp && String(g.no_hp || "").trim() === String(user.no_hp).trim())
                );
                if (idx !== -1) {
                    selectGuru.value = String(idx);
                    selectGuru.disabled = true;
                    selectGuru.classList.add("input-locked");
                    await pilihGuruDariDropdown();
                }
            } else if (user.role === "admin") {
                selectGuru.disabled = false;
                selectGuru.classList.remove("input-locked");
            }
        }
        if (percobaan > 40) clearInterval(interval);
    }, 200);
}

// Fitur Khusus Admin: Cetak seluruh data KP4 tersimpan sekaligus
async function cetakSemuaKP4Admin() {
    if (!currentUserKP4 || currentUserKP4.role !== "admin") return;

    try {
        tampilkanNotif("Menyiapkan dokumen cetak semua guru...", "success");
        const { data, error } = await supabaseClient
            .from("kp4_data")
            .select("*")
            .order("nama_lengkap", { ascending: true });

        if (error) throw error;
        if (!data || data.length === 0) {
            tampilkanNotif("Belum ada data KP4 yang tersimpan di database.", "error");
            return;
        }

        const printArea = document.getElementById("printOnlyArea");
        printArea.innerHTML = data.map((row, idx) => bangunHtmlSuratKP4DariRow(row, idx < data.length - 1)).join("");

        const imgs = printArea.querySelectorAll("img");
        await Promise.all(Array.from(imgs).map(img => {
            if (img.complete) return Promise.resolve();
            return new Promise(resolve => {
                img.addEventListener("load", resolve, { once: true });
                img.addEventListener("error", resolve, { once: true });
                setTimeout(resolve, 1500);
            });
        }));

        window.print();
    } catch (err) {
        console.error(err);
        tampilkanNotif("Gagal memuat data cetak massal: " + err.message, "error");
    }
}

function bangunHtmlSuratKP4DariRow(row, withPageBreak) {
    const isBelumMenikahRow = Boolean(row.belum_menikah);
    const status = row.status_kepegawaian || "Pegawai Pemerintah dengan Perjanjian Kerja (PPPK)";
    const dasarPP = (REFERENSI_KEPEGAWAIAN[status] || REFERENSI_KEPEGAWAIAN["Pegawai Pemerintah dengan Perjanjian Kerja (PPPK)"]).dasarPP;
    const susunan = Array.isArray(row.susunan_keluarga) ? row.susunan_keluarga : [];
    const namaPasangan = isBelumMenikahRow ? "-" : ((susunan[1]?.nama || row.nama_pasangan || "").trim() || "-");
    const jumlahAnak = Math.max(0, susunan.length - 2);
    const teksJumlahAnak = `${jumlahAnak} (${angkaKeTerbilang(jumlahAnak)})`;
    const mkTahun = String(row.masa_kerja_tahun || "00").padStart(2, "0");
    const mkBulan = String(row.masa_kerja_bulan || "00").padStart(2, "0");
    const gaji = Number(row.gaji_pokok || 0);
    const penghasilanLain = Number(row.penghasilan_lain || 0);
    const pensiun = Number(row.pensiun || 0);

    const barisKeluargaAktif = susunan
        .map((item, idx) => ({ item, idx }))
        .filter(({ idx }) => !(idx === 1 && isBelumMenikahRow));

    const barisKeluargaHtml = barisKeluargaAktif.map(({ item, idx }, noUrutCetak) => `
        <tr>
            <td class="text-center">${noUrutCetak + 1}</td>
            <td>${escapeHtml(item.nama || "-")}</td>
            <td class="text-center">${escapeHtml(item.tglLahir || "")}</td>
            <td class="text-center">${idx === 0 ? escapeHtml(item.tglKawin || "") : ""}</td>
            <td class="text-center">${escapeHtml(item.pekerjaan || "")}</td>
            <td class="text-center">${escapeHtml(item.keterangan || "")}</td>
        </tr>
    `).join("");

    return `
        <div class="surat-kp4" style="${withPageBreak ? "page-break-after: always;" : ""}">
            <div class="kop-surat">
                <img src="${KOP_SURAT_URL}" alt="Kop SMKN 1 Wakatobi">
            </div>
            <div class="judul-surat">
                <div>SURAT KETERANGAN</div>
                <div>UNTUK MENDAPATKAN PEMBAYARAN TUNJANGAN KELUARGA</div>
            </div>
            <p class="pembuka-surat">Yang bertanda tangan di bawah ini:</p>
            <table class="tabel-identitas">
                <tr><td class="col-no">1.</td><td class="col-label">Nama Lengkap</td><td class="col-sep">:</td><td>${escapeHtml(row.nama_lengkap || "-")}</td></tr>
                <tr><td class="col-no">2.</td><td class="col-label">NIP</td><td class="col-sep">:</td><td>${escapeHtml(row.nip || "-")}</td></tr>
                <tr><td class="col-no">3.</td><td class="col-label">Tempat / Tanggal Lahir</td><td class="col-sep">:</td><td>${escapeHtml(row.tempat_tanggal_lahir || "-")}</td></tr>
                <tr><td class="col-no">4.</td><td class="col-label">Jenis Kelamin</td><td class="col-sep">:</td><td>${escapeHtml(row.jenis_kelamin || "-")}</td></tr>
                <tr><td class="col-no">5.</td><td class="col-label">Agama</td><td class="col-sep">:</td><td>${escapeHtml(row.agama || "-")}</td></tr>
                <tr><td class="col-no">6.</td><td class="col-label">Status Kepegawaian</td><td class="col-sep">:</td><td>${escapeHtml(status)}</td></tr>
                <tr><td class="col-no">7.</td><td class="col-label">Jabatan Struktural / Fungsional</td><td class="col-sep">:</td><td>${escapeHtml(row.jabatan || "-")}</td></tr>
                <tr><td class="col-no">8.</td><td class="col-label">Pangkat / Golongan</td><td class="col-sep">:</td><td>${escapeHtml(row.pangkat_golongan || "-")}</td></tr>
                <tr><td class="col-no">9.</td><td class="col-label">Pada Instansi, Dep. / Lembaga</td><td class="col-sep">:</td><td>${escapeHtml(row.instansi || INSTANSI_DEFAULT)}</td></tr>
                <tr><td class="col-no">10.</td><td class="col-label">Masa Kerja Golongan</td><td class="col-sep">:</td><td>${mkTahun} Tahun ${mkBulan} Bulan</td></tr>
                <tr><td class="col-no">11.</td><td class="col-label">Digaji menurut ${escapeHtml(dasarPP)}</td><td class="col-sep">:</td><td>${escapeHtml(dasarPP)} dengan gaji pokok Rp. ${formatRupiah(gaji)}</td></tr>
                <tr><td class="col-no">12.</td><td class="col-label">Alamat / Tempat Tinggal</td><td class="col-sep">:</td><td>${escapeHtml(row.alamat || "-")}</td></tr>
            </table>
            <div class="poin-13">
                <div>13. Menerangkan dengan sesungguhnya bahwa saya :</div>
                <table class="tabel-sub13">
                    <tr>
                        <td class="sub-huruf">a.</td>
                        <td class="sub-teks">Disamping jabatan utama tersebut, bekerja pula sebagai<br>dengan mendapatkan penghasilan sebesar</td>
                        <td class="col-sep">:</td>
                        <td>${penghasilanLain > 0 ? "Rp. " + formatRupiah(penghasilanLain) : "Rp. -"}</td>
                    </tr>
                    <tr>
                        <td class="sub-huruf">b.</td>
                        <td class="sub-teks">Mempunyai pensiun/pensiun janda</td>
                        <td class="col-sep">:</td>
                        <td>${pensiun > 0 ? "Rp. " + formatRupiah(pensiun) : "Rp. -"}</td>
                    </tr>
                    <tr>
                        <td class="sub-huruf">c.</td>
                        <td class="sub-teks">Kawin sah dengan</td>
                        <td class="col-sep">:</td>
                        <td>${escapeHtml(namaPasangan)}</td>
                    </tr>
                    <tr>
                        <td class="sub-huruf">d.</td>
                        <td class="sub-teks" colspan="3">Mempunyai susunan keluarga sebagai berikut :</td>
                    </tr>
                </table>
                <table class="tabel-keluarga-cetak">
                    <thead>
                        <tr>
                            <th style="width:32px;">No.</th>
                            <th>Nama Isteri / Suami<br>Tanggungan</th>
                            <th style="width:88px;">Tanggal<br>Kelahiran</th>
                            <th style="width:88px;">Perkawinan</th>
                            <th style="width:105px;">Pekerjaan</th>
                            <th style="width:120px;">Keterangan</th>
                        </tr>
                    </thead>
                    <tbody>${barisKeluargaHtml}</tbody>
                </table>
                <div class="poin-13e">
                    <span class="sub-huruf-inline">e.</span>
                    Jumlah anak seluruhnya: <strong>${teksJumlahAnak}</strong> orang yang menjadi tanggungan (termasuk yang tidak dalam daftar gaji).
                </div>
            </div>
            <p class="penutup-surat">
                Keterangan ini saya buat dengan sesungguhnya dan apabila keterangan ini ternyata tidak benar/palsu saya bersedia dituntut di muka pengadilan berdasarkan Undang-Undang yang berlaku dan bersedia mengembalikan semua penghasilan yang telah saya terima yang seharusnya bukan menjadi hak saya.
            </p>
            <table class="tabel-ttd">
                <tr>
                    <td style="width:52%;">
                        Mengetahui,<br>
                        ${escapeHtml(row.kepala_sekolah_jabatan || "Plt. Kepala Sekolah,")}
                        <div class="ruang-ttd"></div>
                        <strong style="text-decoration:underline;">${escapeHtml(row.kepala_sekolah_nama || "-")}</strong><br>
                        NIP. ${escapeHtml(row.kepala_sekolah_nip || "-")}
                    </td>
                    <td style="width:48%;">
                        ${escapeHtml(row.tanggal_surat || "-")}<br>
                        Yang Menerangkan,
                        <div class="ruang-ttd"></div>
                        <strong style="text-decoration:underline;">${escapeHtml(row.nama_lengkap || "-")}</strong><br>
                        NIP. ${escapeHtml(row.nip || "-")}
                    </td>
                </tr>
            </table>
        </div>
    `;
}
