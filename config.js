// Konfigurasi Koneksi Supabase SMKN 1 Wakatobi
const SUPABASE_URL = "https://nbwpnhshhpfqtmbwewgk.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5id3BuaHNoaHBmcXRtYndld2drIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI0MTQ1ODUsImV4cCI6MjEwNzk5MDU4NX0.2Ah6o8svWPMDEI1O3zOxytNyqBIjED7GXTxowNm1Ai4";

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Kop Surat Resmi SMKN 1 Wakatobi
// Kop Surat Resmi SMKN 1 Wakatobi (dari Supabase Storage Bucket)
const KOP_SURAT_URL = `${SUPABASE_URL}/storage/v1/object/public/media-sekolah/kop_sekolah2.jpg`;

// Referensi Kepegawaian (Poin 6, 8, & 11)
const REFERENSI_KEPEGAWAIAN = {
    "Pegawai Pemerintah dengan Perjanjian Kerja (PPPK)": {
        dasarPP: "PP. No. 11 Tahun 2024",
        pangkatGolongan: [
            "Penata Muda / IX",
            "Penata Muda Tk. I / X",
            "Penata / XI"
        ]
    },
    "Pegawai Negeri Sipil (PNS)": {
        dasarPP: "PP. No. 5 Tahun 2024",
        pangkatGolongan: [
            "Penata Muda / III/a",
            "Penata Muda Tk. I / III/b",
            "Penata / III/c",
            "Penata Tk. I / III/d",
            "Pembina / IV/a",
            "Pembina Tk. I / IV/b",
            "Pembina Utama Muda / IV/c"
        ]
    }
};

const INSTANSI_DEFAULT = "Dinas Pendidikan dan Kebudayaan Provinsi Sulawesi Tenggara / SMKN 1 Wakatobi";
