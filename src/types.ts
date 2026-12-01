export type ProductCategory = 'jus' | 'salad';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  portion: string;
  ingredients: string;
  price: number;
  image: string;
  options: string[];
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  category: ProductCategory;
  portion: string;
  option: string;
  price: number;
  qty: number;
  image: string;
}

export type OrderType = 'dine_in' | 'takeaway';
export type OrderStatus = 'menunggu_bayar' | 'diproses' | 'selesai';
export type PaymentMethod = 'tunai' | 'qris' | 'debit';

export interface Order {
  id: string;
  customerName: string;
  orderType: OrderType;
  note?: string;
  items: CartItem[];
  total: number;
  status: OrderStatus;
  paymentMethod?: PaymentMethod;
  amountPaid?: number;
  changeAmount?: number;
  createdAt: string;
  source: 'pemesanan' | 'kasir';
}
