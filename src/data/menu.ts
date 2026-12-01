import { Order, Product } from '../types';

export const MENU_ITEMS: Product[] = [
  {
    id: 'jus-berry-ruby',
    name: 'Ruby Berry Hibiscus',
    category: 'jus',
    portion: '350 ml · Botol Kaca',
    ingredients: 'Stroberi segar, buah naga merah, seduhan hibiscus',
    price: 26000,
    image: '/src/assets/images/juice_berry_hibiscus_1796096133482.jpg',
    options: ['Normal Es', 'Sedikit Es', 'Tanpa Es'],
  },
  {
    id: 'jus-mango-citrus',
    name: 'Mango Citrus Sun',
    category: 'jus',
    portion: '350 ml · Botol Kaca',
    ingredients: 'Mangga harum manis, jeruk peras, nanas madu',
    price: 24000,
    image: '/src/assets/images/juice_mango_citrus_1796096132810.jpg',
    options: ['Normal Es', 'Sedikit Es', 'Tanpa Es'],
  },
  {
    id: 'jus-green-kiwi',
    name: 'Green Apple Kiwi',
    category: 'jus',
    portion: '350 ml · Botol Kaca',
    ingredients: 'Apel hijau, kiwi gold, daun mint segar',
    price: 28000,
    image: '/src/assets/images/juice_green_kiwi_1796096133371.jpg',
    options: ['Normal Es', 'Sedikit Es', 'Tanpa Es'],
  },
  {
    id: 'salad-classic-yogurt',
    name: 'Salad Buah Klasik',
    category: 'salad',
    portion: '400 g · Mangkuk Segar',
    ingredients: 'Mangga, stroberi, kiwi, anggur hijau, saus yogurt madu, almon',
    price: 32000,
    image: '/src/assets/images/salad_classic_creamy_1796096134073.jpg',
    options: ['Dressing Campur', 'Dressing Pisah'],
  },
  {
    id: 'salad-berry-granola',
    name: 'Berry Granola Bowl',
    category: 'salad',
    portion: '400 g · Mangkuk Segar',
    ingredients: 'Stroberi, bluberi, buah naga merah, greek yogurt, granola panggang',
    price: 35000,
    image: '/src/assets/images/salad_berry_granola_1796096135084.jpg',
    options: ['Dressing Campur', 'Dressing Pisah'],
  },
  {
    id: 'salad-tropical-citrus',
    name: 'Tropical Citrus Salad',
    category: 'salad',
    portion: '400 g · Mangkuk Segar',
    ingredients: 'Semangka, nanas, jeruk sunkist, melon madu, saus jeruk nipis',
    price: 29000,
    image: '/src/assets/images/salad_tropical_citrus_1796096134411.jpg',
    options: ['Dressing Campur', 'Dressing Pisah'],
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'JL-101',
    customerName: 'Nadia Putri',
    orderType: 'dine_in',
    note: 'Saus yogurt jangan terlalu banyak',
    items: [
      {
        key: 'jus-mango-citrus__Normal Es',
        productId: 'jus-mango-citrus',
        name: 'Mango Citrus Sun',
        category: 'jus',
        portion: '350 ml · Botol Kaca',
        option: 'Normal Es',
        price: 24000,
        qty: 1,
        image: '/src/assets/images/juice_mango_citrus_1796096132810.jpg',
      },
      {
        key: 'salad-classic-yogurt__Dressing Pisah',
        productId: 'salad-classic-yogurt',
        name: 'Salad Buah Klasik',
        category: 'salad',
        portion: '400 g · Mangkuk Segar',
        option: 'Dressing Pisah',
        price: 32000,
        qty: 1,
        image: '/src/assets/images/salad_classic_creamy_1796096134073.jpg',
      },
    ],
    total: 56000,
    status: 'menunggu_bayar',
    createdAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    source: 'pemesanan',
  },
  {
    id: 'JL-100',
    customerName: 'Raka Pratama',
    orderType: 'takeaway',
    items: [
      {
        key: 'jus-berry-ruby__Tanpa Es',
        productId: 'jus-berry-ruby',
        name: 'Ruby Berry Hibiscus',
        category: 'jus',
        portion: '350 ml · Botol Kaca',
        option: 'Tanpa Es',
        price: 26000,
        qty: 2,
        image: '/src/assets/images/juice_berry_hibiscus_1796096133482.jpg',
      },
    ],
    total: 52000,
    status: 'selesai',
    paymentMethod: 'qris',
    amountPaid: 52000,
    changeAmount: 0,
    createdAt: new Date(Date.now() - 32 * 60 * 1000).toISOString(),
    source: 'kasir',
  },
];

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
