let daftarGuru = [];
let belumMenikah = false;
let dataKeluarga = [
    { nama: "", tglLahir: "", tglKawin: "", pekerjaan: "PPPK", keterangan: "Tercatat" },
    { nama: "", tglLahir: "", tglKawin: "", pekerjaan: "PPPK", keterangan: "Tidak Tertanggung" }
];

const OPSI_PEKERJAAN = [
    "PPPK",
    "PNS",
    "Karyawan Swasta",
    "Wiraswasta",
    "Wirausaha",
    "Pedagang",
    "Nelayan/Perikanan",
    "Petani/Pekebun",
    "TNI AD",
    "Polri",
    "Ibu Rumah Tangga",
    "Pensiunan",
    "Belum Bekerja"
];
const OPSI_KETERANGAN = ["Tercatat", "Tertanggung", "Tidak Tertanggung"];

document.addEventListener("DOMContentLoaded", async () => {
    document.getElementById("instansi").value = INSTANSI_DEFAULT;
    ubahStatusKepegawaian();
    renderKartuKeluargaInput();
    sinkronDataKeluarga();
    hitungMasaKerjaOtomatis();
    await muatDaftarGuruReadOnly();
});

// 1. BACA SAJA (SELECT) DARI TABEL GURU SUPABASE (KOLOM: nama_guru & nip)
async function muatDaftarGuruReadOnly() {
    const selectGuru = document.getElementById("pilihGuru");
    try {
        const { data, error } = await supabaseClient
            .from("guru")
            .select("*");

        if (error) throw error;

        daftarGuru = (data || []).sort((a, b) => {
            const namaA = (a.nama_guru || "").toLowerCase();
            const namaB = (b.nama_guru || "").toLowerCase();
            return namaA.localeCompare(namaB);
        });

        selectGuru.innerHTML = `<option value="">-- Pilih Nama Anda (${daftarGuru.length} guru) --</option>`;

        daftarGuru.forEach((g, idx) => {
            const nama = g.nama_guru || "Tanpa Nama";
            const nip = g.nip || "-";
            const opt = document.createElement("option");
            opt.value = idx;
            opt.textContent = `${nama} — ${nip}`;
            selectGuru.appendChild(opt);
        });

        const kepsek = daftarGuru.find(g => Number(g.id_guru ?? g.id) === 1);
        if (kepsek) {
            document.getElementById("namaKepsek").value = kepsek.nama_guru || "";
            document.getElementById("nipKepsek").value = kepsek.nip || "";
            const jabKepsek = (kepsek.jabatan || kepsek.tugas_tambahan || "").toLowerCase();
            document.getElementById("jabatanKepsek").value = jabKepsek.includes("plt") ? "Plt. Kepala Sekolah," : "Kepala Sekolah,";
        }
    } catch (err) {
        console.error("Gagal membaca tabel guru:", err);
        selectGuru.innerHTML = `<option value="">-- Gagal memuat tabel guru (Isi manual) --</option>`;
    }
}

// 2. SAAT GURU DIPILIH DARI DROPDOWN
async function pilihGuruDariDropdown() {
    const idx = document.getElementById("pilihGuru").value;
    if (idx === "") return;

    const guru = daftarGuru[Number(idx)];
    if (!guru) return;

    const nama = guru.nama_guru || "";
    const nip = String(guru.nip || "").trim();

    document.getElementById("namaLengkap").value = nama;
    document.getElementById("nip").value = nip;

    if (guru.ttl || guru.tempat_tanggal_lahir) {
        document.getElementById("ttl").value = guru.ttl || guru.tempat_tanggal_lahir;
    }
    if (guru.jenis_kelamin || guru.jk) {
        const jkRaw = String(guru.jenis_kelamin || guru.jk).toLowerCase();
        document.getElementById("jenisKelamin").value = (jkRaw === "p" || jkRaw.includes("perempuan")) ? "Perempuan" : "Laki-laki";
    }
    if (guru.agama) {
        document.getElementById("agama").value = guru.agama;
    }
    if (guru.status_kepegawaian) {
        const stRaw = String(guru.status_kepegawaian).toUpperCase();
        if (stRaw.includes("PNS") && !stRaw.includes("PPPK")) {
            document.getElementById("statusKepegawaian").value = "Pegawai Negeri Sipil (PNS)";
        } else {
            document.getElementById("statusKepegawaian").value = "Pegawai Pemerintah dengan Perjanjian Kerja (PPPK)";
        }
        ubahStatusKepegawaian();
    }

    if (nip && nip !== "-") {
        const { data: existing } = await supabaseClient
            .from("kp4_data")
            .select("*")
            .eq("nip", nip)
            .maybeSingle();

        if (existing) {
            isiFormDariDatabaseKP4(existing);
            tampilkanNotif("Data KP4 tersimpan milik " + nama + " berhasil dimuat.", "success");
            return;
        }
    }

    dataKeluarga[0].nama = nama;
    const tglLahirDariTTL = ekstrakTanggalDariTTL(document.getElementById("ttl").value);
    if (tglLahirDariTTL) dataKeluarga[0].tglLahir = tglLahirDariTTL;

    renderKartuKeluargaInput();
    sinkronDataKeluarga();
}

function isiFormDariDatabaseKP4(row) {
    document.getElementById("namaLengkap").value = row.nama_lengkap || "";
    document.getElementById("nip").value = row.nip || "";
    document.getElementById("ttl").value = row.tempat_tanggal_lahir || "";
    document.getElementById("jenisKelamin").value = row.jenis_kelamin || "Laki-laki";
    document.getElementById("agama").value = row.agama || "Islam";
    document.getElementById("statusKepegawaian").value = row.status_kepegawaian || "Pegawai Pemerintah dengan Perjanjian Kerja (PPPK)";
    ubahStatusKepegawaian();

    document.getElementById("jabatan").value = row.jabatan || "";
    document.getElementById("pangkatGolongan").value = row.pangkat_golongan || "";

    document.getElementById("tglSK").value = row.sk_tanggal || "";
    document.getElementById("blnSK").value = row.sk_bulan || "";
    document.getElementById("thnSK").value = row.sk_tahun || "";

    document.getElementById("mkTahun").value = row.masa_kerja_tahun || "";
    document.getElementById("mkBulan").value = row.masa_kerja_bulan || "";
    document.getElementById("gajiPokok").value = row.gaji_pokok || "";
    document.getElementById("alamat").value = row.alamat || "";
    document.getElementById("penghasilanLain").value = row.penghasilan_lain || 0;
    document.getElementById("pensiun").value = row.pensiun || 0;
    document.getElementById("tanggalSurat").value = row.tanggal_surat || "";

    if (row.kepala_sekolah_nama) document.getElementById("namaKepsek").value = row.kepala_sekolah_nama;
    if (row.kepala_sekolah_nip) document.getElementById("nipKepsek").value = row.kepala_sekolah_nip;
    if (row.kepala_sekolah_jabatan) document.getElementById("jabatanKepsek").value = row.kepala_sekolah_jabatan;

    belumMenikah = Boolean(row.belum_menikah);
    const cbBelumMenikah = document.getElementById("belumMenikah");
    if (cbBelumMenikah) cbBelumMenikah.checked = belumMenikah;

    if (Array.isArray(row.susunan_keluarga) && row.susunan_keluarga.length >= 2) {
        dataKeluarga = row.susunan_keluarga;
        // Pastikan tanggal perkawinan hanya ada di baris nomor 1 (index 0)
        dataKeluarga[1].tglKawin = "";
    }

    renderKartuKeluargaInput();
    sinkronDataKeluarga();

    if (row.sk_tahun) {
        hitungMasaKerjaOtomatis();
    }
}

// 3. PERUBAHAN STATUS KEPEGAWAIAN (PNS -> PP. No. 05 Tahun 2024, PPPK -> PP. No. 11 Tahun 2024)
function ubahStatusKepegawaian() {
    const status = document.getElementById("statusKepegawaian").value;
    const ref = REFERENSI_KEPEGAWAIAN[status] || {
        dasarPP: status.includes("PNS") && !status.includes("PPPK")
            ? "PP. No. 05 Tahun 2024"
            : "PP. No. 11 Tahun 2024",
        pangkatGolongan: []
    };

    const dasarPPFinal = (status.includes("PNS") && !status.includes("PPPK"))
        ? "PP. No. 05 Tahun 2024"
        : (ref.dasarPP || "PP. No. 11 Tahun 2024");

    const selectPangkat = document.getElementById("pangkatGolongan");
    selectPangkat.innerHTML = "";
    (ref.pangkatGolongan || []).forEach(item => {
        const opt = document.createElement("option");
        opt.value = item;
        opt.textContent = item;
        selectPangkat.appendChild(opt);
    });

    document.getElementById("infoDasarPP").textContent = `Otomatis: ${dasarPPFinal}`;
}

// HITUNG MASA KERJA OTOMATIS DARI TANGGAL, BULAN, DAN TAHUN SK
function hitungMasaKerjaOtomatis() {
    const tglVal = parseInt(document.getElementById("tglSK")?.value || "", 10);
    const blnVal = parseInt(document.getElementById("blnSK")?.value || "", 10);
    const thnVal = parseInt(document.getElementById("thnSK")?.value || "", 10);

    const elMkTahun = document.getElementById("mkTahun");
    const elMkBulan = document.getElementById("mkBulan");
    if (!elMkTahun || !elMkBulan) return;

    if (!thnVal || String(thnVal).length < 4 || !blnVal || blnVal < 1 || blnVal > 12) {
        elMkTahun.value = "00";
        elMkBulan.value = "00";
        return;
    }

    const hariSK = (tglVal && tglVal >= 1 && tglVal <= 31) ? tglVal : 1;
    const tanggalAcuan = ekstrakTanggalAcuanSurat() || new Date();

    let tahun = tanggalAcuan.getFullYear() - thnVal;
    let bulan = (tanggalAcuan.getMonth() + 1) - blnVal;
    let hari = tanggalAcuan.getDate() - hariSK;

    if (hari < 0) {
        bulan -= 1;
    }
    if (bulan < 0) {
        tahun -= 1;
        bulan += 12;
    }

    if (tahun < 0) {
        tahun = 0;
        bulan = 0;
    }

    elMkTahun.value = String(Math.max(0, tahun)).padStart(2, "0");
    elMkBulan.value = String(Math.max(0, bulan)).padStart(2, "0");
}

function ekstrakTanggalAcuanSurat() {
    const teksSurat = document.getElementById("tanggalSurat")?.value || "";
    const bulanMap = {
        januari: 0, februari: 1, maret: 2, april: 3, mei: 4, juni: 5,
        juli: 6, agustus: 7, september: 8, oktober: 9, november: 10, desember: 11
    };
    const match = teksSurat.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
    if (match && bulanMap[match[2]] !== undefined) {
        return new Date(Number(match[3]), bulanMap[match[2]], Number(match[1]));
    }
    return null;
}

// SAKLAR BELUM MENIKAH (MENYEMBUNYIKAN BARIS NO. 2 SUAMI/ISTRI SAAT CETAK)
function toggleBelumMenikah() {
    const el = document.getElementById("belumMenikah");
    belumMenikah = el ? Boolean(el.checked) : false;

    if (belumMenikah && dataKeluarga[1]) {
        dataKeluarga[1].nama = "";
        dataKeluarga[1].tglLahir = "";
        dataKeluarga[1].tglKawin = "";
    }

    renderKartuKeluargaInput();
    sinkronDataKeluarga();
}

// 4. KARTU SUSUNAN KELUARGA (TANGGAL PERKAWINAN HANYA PADA BARIS NO. 1 & TTL NO. 1 OTOMATIS)
function renderKartuKeluargaInput() {
    const container = document.getElementById("listKeluargaInput");
    container.innerHTML = "";

    dataKeluarga.forEach((item, index) => {
        const nomor = index + 1;
        const isPegawai = index === 0;
        const isPasangan = index === 1;
        const isAnak = index >= 2;

        if (!isPegawai) {
            item.tglKawin = "";
        }

        const labelPeran = isPegawai
            ? "No. 1 — Pegawai (Otomatis)"
            : (isPasangan ? "No. 2 — Istri / Suami" : `No. ${nomor} — Anak ke-${index - 1}`);

        const placeholderNama = isPegawai
            ? "Otomatis dari Poin 1"
            : (isPasangan ? "Nama lengkap istri / suami" : `Nama lengkap anak ke-${index - 1}`);

        const pekerjaanOptions = OPSI_PEKERJAAN.map(op =>
            `<option value="${op}" ${item.pekerjaan === op ? "selected" : ""}>${op}</option>`
        ).join("");

        const keteranganOptions = OPSI_KETERANGAN.map(op =>
            `<option value="${op}" ${item.keterangan === op ? "selected" : ""}>${op}</option>`
        ).join("");

        const card = document.createElement("div");
        card.className = "keluarga-item-card";
        if (isPasangan && belumMenikah) {
            card.style.display = "none";
        }

        card.innerHTML = `
            <div class="keluarga-item-head">
                <span class="badge-peran">${labelPeran}</span>
                ${isAnak ? `<button type="button" class="btn btn-danger" onclick="hapusBarisAnak(${index})">Hapus</button>` : ""}
            </div>
            <div class="keluarga-item-grid">
                <div class="full-span">
                    <label>Nama Lengkap</label>
                    <input type="text" id="kelNama_${index}" value="${escapeHtml(item.nama)}" placeholder="${placeholderNama}"
                        ${isPegawai ? "readonly class='input-locked'" : ""}
                        oninput="updateBarisKeluarga(${index}, 'nama', this.value)">
                </div>
                <div>
                    <label>${isPegawai ? "Tanggal Kelahiran (Otomatis dari TTL)" : "Tanggal Kelahiran (DD/MM/YYYY)"}</label>
                    <input type="text" id="kelTglLahir_${index}" value="${escapeHtml(item.tglLahir)}" placeholder="09/07/1987"
                        ${isPegawai ? "readonly class='input-locked'" : ""}
                        oninput="updateBarisKeluarga(${index}, 'tglLahir', this.value)">
                </div>
                ${isPegawai ? `
                <div>
                    <label>Tanggal Perkawinan (DD/MM/YYYY)</label>
                    <input type="text" value="${escapeHtml(item.tglKawin)}" placeholder="29/04/2011"
                        oninput="updateBarisKeluarga(${index}, 'tglKawin', this.value)">
                </div>` : ""}
                <div>
                    <label>Pekerjaan</label>
                    <select onchange="updateBarisKeluarga(${index}, 'pekerjaan', this.value)">
                        ${pekerjaanOptions}
                    </select>
                </div>
                <div>
                    <label>Keterangan</label>
                    <select onchange="updateBarisKeluarga(${index}, 'keterangan', this.value)">
                        ${keteranganOptions}
                    </select>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

function updateBarisKeluarga(index, field, value) {
    dataKeluarga[index][field] = value;
    sinkronDataKeluarga();
}

function tambahBarisAnak() {
    dataKeluarga.push({
        nama: "",
        tglLahir: "",
        tglKawin: "",
        pekerjaan: "Belum Bekerja",
        keterangan: "Tidak Tertanggung"
    });
    renderKartuKeluargaInput();
    sinkronDataKeluarga();
}

function hapusBarisAnak(index) {
    if (index >= 2) {
        dataKeluarga.splice(index, 1);
        renderKartuKeluargaInput();
        sinkronDataKeluarga();
    }
}

function sinkronDataKeluarga() {
    const nama = document.getElementById("namaLengkap").value.trim();
    dataKeluarga[0].nama = nama;

    const inputNamaBaris1 = document.getElementById("kelNama_0");
    if (inputNamaBaris1) inputNamaBaris1.value = nama;

    // Tanggal kelahiran baris No. 1 otomatis dari TTL biodata awal
    const ttlVal = document.getElementById("ttl")?.value || "";
    const tglLahirOtomatis = ekstrakTanggalDariTTL(ttlVal) || ttlVal.trim();
    dataKeluarga[0].tglLahir = tglLahirOtomatis;

    const inputTglLahirBaris1 = document.getElementById("kelTglLahir_0");
    if (inputTglLahirBaris1) inputTglLahirBaris1.value = tglLahirOtomatis;

    const elKawinSah = document.getElementById("kawinSahDengan");
    if (elKawinSah) {
        if (belumMenikah) {
            elKawinSah.value = "-";
        } else {
            elKawinSah.value = (dataKeluarga[1]?.nama || "").trim();
        }
    }

    const jumlahAnak = Math.max(0, dataKeluarga.length - 2);
    document.getElementById("jumlahAnakInfo").value = `${jumlahAnak} (${angkaKeTerbilang(jumlahAnak)}) orang anak`;
}

// 5. CETAK / SIMPAN PDF FORMAT KP4 RESMI (DENGAN KOP DARI CONFIG.JS & PERKAWINAN DI BARIS 1)
async function cetakSuratKP4() {
    sinkronDataKeluarga();
    hitungMasaKerjaOtomatis();

    const nama = document.getElementById("namaLengkap").value.trim() || "-";
    const nip = document.getElementById("nip").value.trim() || "-";
    const ttl = document.getElementById("ttl").value.trim() || "-";
    const jk = document.getElementById("jenisKelamin").value;
    const agama = document.getElementById("agama").value;
    const status = document.getElementById("statusKepegawaian").value;
    const jabatan = document.getElementById("jabatan").value.trim() || "-";
    const pangkat = document.getElementById("pangkatGolongan").value || "-";
    const instansi = document.getElementById("instansi").value;
    const mkTahun = (document.getElementById("mkTahun").value.trim() || "00").padStart(2, "0");
    const mkBulan = (document.getElementById("mkBulan").value.trim() || "00").padStart(2, "0");
    const gaji = Number(document.getElementById("gajiPokok").value || 0);
    const alamat = document.getElementById("alamat").value.trim() || "-";
    const penghasilanLain = Number(document.getElementById("penghasilanLain").value || 0);
    const pensiun = Number(document.getElementById("pensiun").value || 0);
    const namaPasangan = belumMenikah ? "-" : ((dataKeluarga[1]?.nama || "").trim() || "-");
    const jumlahAnak = Math.max(0, dataKeluarga.length - 2);
    const teksJumlahAnak = `${jumlahAnak} (${angkaKeTerbilang(jumlahAnak)})`;
    const dasarPP = (status.includes("PNS") && !status.includes("PPPK"))
        ? "PP. No. 05 Tahun 2024"
        : (REFERENSI_KEPEGAWAIAN[status]?.dasarPP || "PP. No. 11 Tahun 2024");
    const tanggalSurat = document.getElementById("tanggalSurat").value.trim() || "Wangi-Wangi, 28 November 2026";
    const jabatanKepsek = document.getElementById("jabatanKepsek").value.trim() || "Plt. Kepala Sekolah,";
    const namaKepsek = document.getElementById("namaKepsek").value.trim() || "-";
    const nipKepsek = document.getElementById("nipKepsek").value.trim() || "-";

    // Filter baris pasangan (index 1) jika belumMenikah aktif agar tabel cetak hanya menampilkan baris aktif
    const barisKeluargaAktif = dataKeluarga
        .map((item, idx) => ({ item, idx }))
        .filter(({ idx }) => !(idx === 1 && belumMenikah));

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

    const printArea = document.getElementById("printOnlyArea");
    printArea.innerHTML = `
        <div class="surat-kp4">
            <div class="kop-surat">
                <img src="${KOP_SURAT_URL}" alt="Kop SMKN 1 Wakatobi">
            </div>

            <div class="judul-surat">
                <div>SURAT KETERANGAN</div>
                <div>UNTUK MENDAPATKAN PEMBAYARAN TUNJANGAN KELUARGA</div>
            </div>

            <p class="pembuka-surat">Yang bertanda tangan di bawah ini:</p>

            <table class="tabel-identitas">
                <tr><td class="col-no">1.</td><td class="col-label">Nama Lengkap</td><td class="col-sep">:</td><td>${escapeHtml(nama)}</td></tr>
                <tr><td class="col-no">2.</td><td class="col-label">NIP</td><td class="col-sep">:</td><td>${escapeHtml(nip)}</td></tr>
                <tr><td class="col-no">3.</td><td class="col-label">Tempat / Tanggal Lahir</td><td class="col-sep">:</td><td>${escapeHtml(ttl)}</td></tr>
                <tr><td class="col-no">4.</td><td class="col-label">Jenis Kelamin</td><td class="col-sep">:</td><td>${escapeHtml(jk)}</td></tr>
                <tr><td class="col-no">5.</td><td class="col-label">Agama</td><td class="col-sep">:</td><td>${escapeHtml(agama)}</td></tr>
                <tr><td class="col-no">6.</td><td class="col-label">Status Kepegawaian</td><td class="col-sep">:</td><td>${escapeHtml(status)}</td></tr>
                <tr><td class="col-no">7.</td><td class="col-label">Jabatan Struktural / Fungsional</td><td class="col-sep">:</td><td>${escapeHtml(jabatan)}</td></tr>
                <tr><td class="col-no">8.</td><td class="col-label">Pangkat / Golongan</td><td class="col-sep">:</td><td>${escapeHtml(pangkat)}</td></tr>
                <tr><td class="col-no">9.</td><td class="col-label">Pada Instansi, Dep. / Lembaga</td><td class="col-sep">:</td><td>${escapeHtml(instansi)}</td></tr>
                <tr><td class="col-no">10.</td><td class="col-label">Masa Kerja Golongan</td><td class="col-sep">:</td><td>${mkTahun} Tahun ${mkBulan} Bulan</td></tr>
                <tr><td class="col-no">11.</td><td class="col-label">Digaji menurut ${escapeHtml(dasarPP)}</td><td class="col-sep">:</td><td>${escapeHtml(dasarPP)} dengan gaji pokok Rp. ${formatRupiah(gaji)}</td></tr>
                <tr><td class="col-no">12.</td><td class="col-label">Alamat / Tempat Tinggal</td><td class="col-sep">:</td><td>${escapeHtml(alamat)}</td></tr>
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
                        ${escapeHtml(jabatanKepsek)}
                        <div class="ruang-ttd"></div>
                        <strong style="text-decoration:underline;">${escapeHtml(namaKepsek)}</strong><br>
                        NIP. ${escapeHtml(nipKepsek)}
                    </td>
                    <td style="width:48%;">
                        ${escapeHtml(tanggalSurat)}<br>
                        Yang Menerangkan,
                        <div class="ruang-ttd"></div>
                        <strong style="text-decoration:underline;">${escapeHtml(nama)}</strong><br>
                        NIP. ${escapeHtml(nip)}
                    </td>
                </tr>
            </table>
        </div>
    `;

    const imgKop = printArea.querySelector("img");
    if (imgKop) {
        if (!imgKop.complete) {
            await new Promise((resolve) => {
                imgKop.addEventListener("load", resolve, { once: true });
                imgKop.addEventListener("error", resolve, { once: true });
                setTimeout(resolve, 1500);
            });
        }
        if (typeof imgKop.decode === "function") {
            try { await imgKop.decode(); } catch (_) {}
        }
    }

    window.print();
}

// 6. SIMPAN DATA KE TABEL kp4_data SUPABASE
async function simpanDataKP4() {
    sinkronDataKeluarga();
    hitungMasaKerjaOtomatis();

    const nip = document.getElementById("nip").value.trim();
    const nama = document.getElementById("namaLengkap").value.trim();

    if (!nip || !nama) {
        tampilkanNotif("Nama Lengkap dan NIP wajib diisi sebelum menyimpan!", "error");
        return;
    }

    if (dataKeluarga[1]) {
        dataKeluarga[1].tglKawin = "";
    }

    const payload = {
        nip: nip,
        nama_lengkap: nama,
        tempat_tanggal_lahir: document.getElementById("ttl").value.trim(),
        jenis_kelamin: document.getElementById("jenisKelamin").value,
        agama: document.getElementById("agama").value,
        status_kepegawaian: document.getElementById("statusKepegawaian").value,
        jabatan: document.getElementById("jabatan").value.trim(),
        pangkat_golongan: document.getElementById("pangkatGolongan").value,
        instansi: document.getElementById("instansi").value,
        sk_tanggal: document.getElementById("tglSK")?.value.trim() || "",
        sk_bulan: document.getElementById("blnSK")?.value.trim() || "",
        sk_tahun: document.getElementById("thnSK")?.value.trim() || "",
        masa_kerja_tahun: (document.getElementById("mkTahun").value.trim() || "00").padStart(2, "0"),
        masa_kerja_bulan: (document.getElementById("mkBulan").value.trim() || "00").padStart(2, "0"),
        gaji_pokok: Number(document.getElementById("gajiPokok").value || 0),
        alamat: document.getElementById("alamat").value.trim(),
        penghasilan_lain: Number(document.getElementById("penghasilanLain").value || 0),
        pensiun: Number(document.getElementById("pensiun").value || 0),
        belum_menikah: belumMenikah,
        nama_pasangan: belumMenikah ? "" : (dataKeluarga[1]?.nama || "").trim(),
        susunan_keluarga: dataKeluarga,
        tanggal_surat: document.getElementById("tanggalSurat").value.trim(),
        kepala_sekolah_nama: document.getElementById("namaKepsek").value.trim(),
        kepala_sekolah_nip: document.getElementById("nipKepsek").value.trim(),
        kepala_sekolah_jabatan: document.getElementById("jabatanKepsek").value.trim(),
        updated_at: new Date().toISOString()
    };

    try {
        const { error } = await supabaseClient
            .from("kp4_data")
            .upsert(payload, { onConflict: "nip" });

        if (error) throw error;
        tampilkanNotif("Data KP4 berhasil disimpan ke database!", "success");
    } catch (err) {
        console.error(err);
        tampilkanNotif("Gagal menyimpan data KP4: " + err.message, "error");
    }
}

// UTILITAS
function formatDuaDigit(el) {
    el.value = el.value.replace(/\D/g, "").slice(0, 2);
}

function formatTahunEmpatDigit(el) {
    el.value = el.value.replace(/\D/g, "").slice(0, 4);
}

function formatRupiah(angka) {
    return Number(angka || 0).toLocaleString("id-ID");
}

function angkaKeTerbilang(n) {
    const satuan = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
    if (n < 12) return satuan[n];
    if (n < 20) return satuan[n - 10] + " belas";
    if (n < 100) {
        const puluh = Math.floor(n / 10);
        const sisa = n % 10;
        return satuan[puluh] + " puluh" + (sisa > 0 ? " " + satuan[sisa] : "");
    }
    return String(n);
}

function ekstrakTanggalDariTTL(ttlStr) {
    if (!ttlStr) return "";
    const bulanMap = {
        januari: "01", februari: "02", maret: "03", april: "04", mei: "05", juni: "06",
        juli: "07", agustus: "08", september: "09", oktober: "10", november: "11", desember: "12"
    };
    const match = ttlStr.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
    if (!match) return "";
    const hari = match[1].padStart(2, "0");
    const bulan = bulanMap[match[2]];
    const tahun = match[3];
    return bulan ? `${hari}/${bulan}/${tahun}` : "";
}

function escapeHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function tampilkanNotif(pesan, tipe) {
    const el = document.getElementById("statusNotif");
    el.textContent = pesan;
    el.className = `notif ${tipe}`;
    setTimeout(() => {
        el.className = "notif hidden";
    }, 4500);
}
