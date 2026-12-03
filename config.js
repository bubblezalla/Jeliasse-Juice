// =====================================================================
//  PENGATURAN JELIASSE JUICE  ·  CUKUP EDIT FILE INI SAJA
// =====================================================================

// 1) Nama & slogan usaha
export const NAMA_USAHA = "Jeliasse Juice";
export const SLOGAN =
  "Kami meracik jus cold-pressed dan salad buah segar dengan buah pilihan — karena energi sehat terasa nikmat.";

// 2) Konfigurasi Firebase Firestore
export const firebaseConfig = {
  projectId: "gen-lang-client-0575328611",
  appId: "1:122773472095:web:d7391dd16dea8bc0722cea",
  apiKey: "AIzaSyAcvtKBStl6YVhe4JBVri0MIzhVZsCSm6o",
  authDomain: "gen-lang-client-0575328611.firebaseapp.com",
  storageBucket: "gen-lang-client-0575328611.firebasestorage.app",
  messagingSenderId: "122773472095",
};

export const FIRESTORE_DATABASE_ID =
  "ai-studio-berrywellberrybo-cbba9c5e-351f-4cf0-88de-38da8378172f";

// 3) Daftar produk jus & salad buah
export const PRODUK = [
  {
    id: "ruby-berry",
    bg: "#C8577A",
    accent: "#FFD3DF",
    line1: "Jus & Salad /",
    line2: "Ruby Berry",
    spec: "Stroberi + Naga Merah + Apel + Yogurt",
    pills: ["100% Segar", "Tanpa Gula"],
    price: "Rp 38K",
    unitPrice: 38000,
    saladSrc: "/src/assets/images/salad_ruby_berry_1796096499422.jpg",
    juiceSrc: "/src/assets/images/juice_ruby_berry_1796096500012.jpg",
    saladAlt: "Salad buah segar Ruby Berry dalam mangkuk keramik putih",
    juiceAlt: "Jus cold-pressed Stroberi Naga Merah dalam botol kaca",
  },
  {
    id: "mango-peach",
    bg: "#E8A07A",
    accent: "#FFF4EA",
    line1: "Jus & Salad /",
    line2: "Mango Peach",
    spec: "Mangga Harum + Persik + Jeruk + Chia",
    pills: ["Cold-Pressed", "Buah Segar"],
    price: "Rp 36K",
    unitPrice: 36000,
    saladSrc: "/src/assets/images/salad_mango_peach_1796096500187.jpg",
    juiceSrc: "/src/assets/images/juice_mango_peach_1796096500989.jpg",
    saladAlt: "Salad buah tropis Mango Peach dalam mangkuk keramik putih",
    juiceAlt: "Jus cold-pressed Mangga Persik Jeruk dalam botol kaca",
  },
  {
    id: "purple-berry",
    bg: "#9C84C8",
    accent: "#F3ECFF",
    line1: "Jus & Salad /",
    line2: "Purple Berry",
    spec: "Anggur + Blueberry + Pisang + Granola",
    pills: ["Tinggi Serat", "Buah Segar"],
    price: "Rp 42K",
    unitPrice: 42000,
    saladSrc: "/src/assets/images/salad_grape_taro_1796096500887.jpg",
    juiceSrc: "/src/assets/images/juice_grape_taro_1796096501897.jpg",
    saladAlt: "Salad buah Purple Berry dalam mangkuk keramik putih",
    juiceAlt: "Jus cold-pressed Anggur Blueberry dalam botol kaca",
  },
];
