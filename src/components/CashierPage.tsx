import { useMemo, useState } from 'react';
import {
  Banknote,
  Check,
  CreditCard,
  CupSoda,
  Minus,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Salad,
  Trash2,
} from 'lucide-react';
import { formatRupiah, formatTime } from '../data/menu';
import {
  CartItem,
  Order,
  OrderStatus,
  OrderType,
  PaymentMethod,
  Product,
  ProductCategory,
} from '../types';
import { ProductImage } from './ProductImage';

interface CashierPageProps {
  menu: Product[];
  orders: Order[];
  selectedOrderId: string | null;
  onSelectOrder: (orderId: string | null) => void;
  onCompletePayment: (payload: {
    orderId: string;
    paymentMethod: PaymentMethod;
    amountPaid: number;
    changeAmount: number;
  }) => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onCreateWalkInOrder: (payload: {
    customerName: string;
    orderType: OrderType;
    items: CartItem[];
    paymentMethod: PaymentMethod;
    amountPaid: number;
    changeAmount: number;
  }) => Order;
}

type QueueFilter = 'semua' | OrderStatus;
type PosTab = 'antrean' | 'pos_cepat';

export function CashierPage({
  menu,
  orders,
  selectedOrderId,
  onSelectOrder,
  onCompletePayment,
  onUpdateStatus,
  onCreateWalkInOrder,
}: CashierPageProps) {
  const [leftTab, setLeftTab] = useState<PosTab>('antrean');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('semua');
  const [posCategory, setPosCategory] = useState<'semua' | ProductCategory>('semua');
  const [walkInCart, setWalkInCart] = useState<CartItem[]>([]);
  const [walkInCustomer, setWalkInCustomer] = useState('');
  const [walkInType, setWalkInType] = useState<OrderType>('takeaway');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('tunai');
  const [cashInput, setCashInput] = useState<string>('');
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const filteredOrders = useMemo(() => {
    if (queueFilter === 'semua') return orders;
    return orders.filter((o) => o.status === queueFilter);
  }, [orders, queueFilter]);

  const filteredMenu = useMemo(() => {
    if (posCategory === 'semua') return menu;
    return menu.filter((m) => m.category === posCategory);
  }, [menu, posCategory]);

  const metrics = useMemo(() => {
    const paidOrders = orders.filter((o) => o.status !== 'menunggu_bayar');
    const revenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
    const waitingCount = orders.filter((o) => o.status === 'menunggu_bayar').length;
    return {
      totalTransactions: orders.length,
      waitingCount,
      revenue,
    };
  }, [orders]);

  const walkInTotal = useMemo(
    () => walkInCart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [walkInCart]
  );

  const activeTotal = selectedOrder ? selectedOrder.total : walkInTotal;
  const parsedCash = Number(cashInput.replace(/\D/g, '')) || 0;
  const effectivePaid = paymentMethod === 'tunai' ? parsedCash : activeTotal;
  const changeAmount = Math.max(0, effectivePaid - activeTotal);
  const canPay =
    activeTotal > 0 && (paymentMethod !== 'tunai' || effectivePaid >= activeTotal);

  const addWalkInItem = (product: Product) => {
    setReceiptOrder(null);
    onSelectOrder(null);
    const option = product.options[0];
    const key = `${product.id}__${option}`;
    setWalkInCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          category: product.category,
          portion: product.portion,
          option,
          price: product.price,
          qty: 1,
          image: product.image,
        },
      ];
    });
  };

  const updateWalkInQty = (key: string, delta: number) => {
    setWalkInCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const handleSelectQueueOrder = (order: Order) => {
    setReceiptOrder(order.status !== 'menunggu_bayar' ? order : null);
    onSelectOrder(order.id);
    setCashInput(String(order.total));
    setPaymentMethod(order.paymentMethod ?? 'tunai');
  };

  const handlePay = () => {
    if (!canPay) return;

    if (selectedOrder) {
      onCompletePayment({
        orderId: selectedOrder.id,
        paymentMethod,
        amountPaid: effectivePaid,
        changeAmount,
      });
      setReceiptOrder({
        ...selectedOrder,
        status: 'diproses',
        paymentMethod,
        amountPaid: effectivePaid,
        changeAmount,
      });
      setCashInput('');
    } else if (walkInCart.length > 0) {
      const created = onCreateWalkInOrder({
        customerName: walkInCustomer.trim() || 'Tamu Kasir',
        orderType: walkInType,
        items: walkInCart,
        paymentMethod,
        amountPaid: effectivePaid,
        changeAmount,
      });
      setWalkInCart([]);
      setWalkInCustomer('');
      setCashInput('');
      onSelectOrder(created.id);
      setReceiptOrder(created);
    }
  };

  const statusLabel: Record<OrderStatus, string> = {
    menunggu_bayar: 'Menunggu Bayar',
    diproses: 'Diproses',
    selesai: 'Selesai',
  };

  const statusTone: Record<OrderStatus, string> = {
    menunggu_bayar: 'text-amber-700',
    diproses: 'text-emerald-700',
    selesai: 'text-zinc-500',
  };

  const paymentLabel: Record<PaymentMethod, string> = {
    tunai: 'Tunai',
    qris: 'QRIS',
    debit: 'Kartu Debit',
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6">
      {/* Header & Daily Summary Strip */}
      <div className="flex flex-col gap-5 border-b border-zinc-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Point of Sale
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
            Kasir Jeliasse Juice
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Kelola antrean pesanan dari pelanggan atau catat transaksi langsung di meja kasir.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-6 rounded-xl border border-zinc-200 bg-white px-5 py-3.5">
          <div>
            <p className="text-xs text-zinc-500">Total Pesanan</p>
            <p className="tabular-nums mt-0.5 text-lg font-bold text-zinc-900">
              {metrics.totalTransactions}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Menunggu Bayar</p>
            <p className="tabular-nums mt-0.5 text-lg font-bold text-amber-700">
              {metrics.waitingCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Pendapatan</p>
            <p className="tabular-nums mt-0.5 text-lg font-bold text-emerald-700">
              {formatRupiah(metrics.revenue)}
            </p>
          </div>
        </div>
      </div>

      {/* Two-Column POS Layout */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        {/* Left Column: Antrean Pesanan & Input Cepat */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setLeftTab('antrean')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  leftTab === 'antrean'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Antrean Pesanan ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setLeftTab('pos_cepat');
                  onSelectOrder(null);
                  setReceiptOrder(null);
                }}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  leftTab === 'pos_cepat'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Input Menu Kasir
              </button>
            </div>

            {leftTab === 'antrean' ? (
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'semua', label: 'Semua' },
                    { id: 'menunggu_bayar', label: 'Menunggu' },
                    { id: 'diproses', label: 'Diproses' },
                    { id: 'selesai', label: 'Selesai' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setQueueFilter(item.id)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      queueFilter === item.id
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'semua', label: 'Semua' },
                    { id: 'jus', label: 'Jus Segar' },
                    { id: 'salad', label: 'Salad Buah' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setPosCategory(cat.id)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      posCategory === cat.id
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {leftTab === 'antrean' ? (
            <div className="space-y-3">
              {filteredOrders.length === 0 ? (
                <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
                  Tidak ada pesanan pada filter ini.
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const isSelected = order.id === selectedOrderId;
                  const juiceCount = order.items
                    .filter((i) => i.category === 'jus')
                    .reduce((s, i) => s + i.qty, 0);
                  const saladCount = order.items
                    .filter((i) => i.category === 'salad')
                    .reduce((s, i) => s + i.qty, 0);

                  return (
                    <div
                      key={order.id}
                      onClick={() => handleSelectQueueOrder(order)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectQueueOrder(order);
                        }
                      }}
                      className={`cursor-pointer rounded-xl border bg-white p-4 transition-colors ${
                        isSelected
                          ? 'border-zinc-900 ring-1 ring-zinc-900'
                          : 'border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-zinc-500">
                            <span className="font-semibold text-zinc-900">#{order.id}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatTime(order.createdAt)}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {order.orderType === 'dine_in' ? 'Makan di Tempat' : 'Bawa Pulang'}
                            </span>
                          </div>
                          <h3 className="mt-1 text-base font-semibold text-zinc-900">
                            {order.customerName}
                          </h3>
                        </div>

                        <div className="text-right">
                          <span className={`text-xs font-semibold ${statusTone[order.status]}`}>
                            {statusLabel[order.status]}
                          </span>
                          <p className="tabular-nums mt-0.5 text-base font-bold text-zinc-900">
                            {formatRupiah(order.total)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600">
                          {juiceCount > 0 && (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
                              <CupSoda className="h-3.5 w-3.5" />
                              {juiceCount} Jus
                            </span>
                          )}
                          {saladCount > 0 && (
                            <span className="inline-flex items-center gap-1 font-medium text-rose-800">
                              <Salad className="h-3.5 w-3.5" />
                              {saladCount} Salad
                            </span>
                          )}
                          <span className="text-zinc-400">
                            {order.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                          </span>
                        </div>

                        <div
                          className="flex items-center gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {order.status === 'menunggu_bayar' && (
                            <button
                              type="button"
                              onClick={() => handleSelectQueueOrder(order)}
                              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                            >
                              Bayar
                            </button>
                          )}
                          {order.status === 'diproses' && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(order.id, 'selesai')}
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Selesai
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredMenu.map((product) => {
                const isJuice = product.category === 'jus';
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addWalkInItem(product)}
                    className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 text-left transition-colors hover:border-zinc-400"
                  >
                    <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F3EFE8]">
                      <ProductImage
                        src={product.image}
                        alt={product.name}
                        category={product.category}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span
                        className={`text-[11px] font-semibold ${
                          isJuice ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isJuice ? 'Jus Segar' : 'Salad Buah'}
                      </span>
                      <p className="truncate text-sm font-semibold text-zinc-900">{product.name}</p>
                      <p className="tabular-nums mt-0.5 text-sm font-bold text-zinc-800">
                        {formatRupiah(product.price)}
                      </p>
                    </div>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-zinc-100 text-zinc-700">
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Panel Pembayaran & Struk */}
        <aside className="rounded-xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-20">
          {receiptOrder && receiptOrder.status !== 'menunggu_bayar' ? (
            <div>
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-emerald-700" />
                  <h2 className="text-base font-semibold text-zinc-900">
                    Struk #{receiptOrder.id}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-emerald-700">Lunas</span>
              </div>

              <div className="mt-4 space-y-1 text-xs text-zinc-600">
                <div className="flex justify-between">
                  <span>Pelanggan</span>
                  <span className="font-medium text-zinc-900">{receiptOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Waktu</span>
                  <span className="tabular-nums">{formatTime(receiptOrder.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Metode</span>
                  <span className="font-medium text-zinc-900">
                    {receiptOrder.paymentMethod
                      ? paymentLabel[receiptOrder.paymentMethod]
                      : 'Tunai'}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-y border-dashed border-zinc-300 py-3 text-xs">
                {receiptOrder.items.map((item) => (
                  <div key={item.key} className="flex justify-between gap-2">
                    <div>
                      <p className="font-medium text-zinc-900">
                        {item.qty}× {item.name}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {item.category === 'jus' ? 'Jus' : 'Salad'} · {item.option}
                      </p>
                    </div>
                    <span className="tabular-nums font-medium text-zinc-900">
                      {formatRupiah(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between font-bold text-zinc-900">
                  <span>Total</span>
                  <span className="tabular-nums">{formatRupiah(receiptOrder.total)}</span>
                </div>
                {receiptOrder.amountPaid !== undefined && (
                  <>
                    <div className="flex justify-between text-xs text-zinc-600">
                      <span>Dibayar</span>
                      <span className="tabular-nums">
                        {formatRupiah(receiptOrder.amountPaid)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs font-semibold text-emerald-700">
                      <span>Kembalian</span>
                      <span className="tabular-nums">
                        {formatRupiah(receiptOrder.changeAmount ?? 0)}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="no-print mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-50"
                >
                  <Printer className="h-4 w-4" />
                  Cetak Struk
                </button>
                {receiptOrder.status === 'diproses' && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateStatus(receiptOrder.id, 'selesai');
                      setReceiptOrder({ ...receiptOrder, status: 'selesai' });
                    }}
                    className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    Tandai Pesanan Selesai
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setReceiptOrder(null);
                    onSelectOrder(null);
                  }}
                  className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  Transaksi Baru
                </button>
              </div>
            </div>
          ) : selectedOrder || walkInCart.length > 0 ? (
            <div>
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <div>
                  <h2 className="text-base font-semibold text-zinc-900">
                    {selectedOrder ? `Tagihan #${selectedOrder.id}` : 'Transaksi Kasir Baru'}
                  </h2>
                  <p className="text-xs text-zinc-500">
                    {selectedOrder
                      ? `${selectedOrder.customerName} · ${
                          selectedOrder.orderType === 'dine_in'
                            ? 'Makan di Tempat'
                            : 'Bawa Pulang'
                        }`
                      : 'Pesanan langsung di meja kasir'}
                  </p>
                </div>
                {selectedOrder && (
                  <button
                    type="button"
                    onClick={() => onSelectOrder(null)}
                    className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
                  >
                    Tutup
                  </button>
                )}
              </div>

              {!selectedOrder && (
                <div className="mt-3 grid grid-cols-1 gap-2.5">
                  <input
                    type="text"
                    value={walkInCustomer}
                    onChange={(e) => setWalkInCustomer(e.target.value)}
                    placeholder="Nama pelanggan (opsional)"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-zinc-100 p-1">
                    <button
                      type="button"
                      onClick={() => setWalkInType('takeaway')}
                      className={`rounded-md py-1 text-xs font-medium ${
                        walkInType === 'takeaway' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'
                      }`}
                    >
                      Bawa Pulang
                    </button>
                    <button
                      type="button"
                      onClick={() => setWalkInType('dine_in')}
                      className={`rounded-md py-1 text-xs font-medium ${
                        walkInType === 'dine_in' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'
                      }`}
                    >
                      Makan di Tempat
                    </button>
                  </div>
                </div>
              )}

              {/* Itemized List */}
              <ul className="mt-3 max-h-56 divide-y divide-zinc-100 overflow-y-auto">
                {(selectedOrder ? selectedOrder.items : walkInCart).map((item) => (
                  <li key={item.key} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-zinc-900">
                        {item.qty}× {item.name}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        <span
                          className={
                            item.category === 'jus' ? 'text-emerald-700' : 'text-rose-700'
                          }
                        >
                          {item.category === 'jus' ? 'Jus' : 'Salad'}
                        </span>{' '}
                        · {item.option}
                      </p>
                    </div>

                    {selectedOrder ? (
                      <span className="tabular-nums font-semibold text-zinc-900">
                        {formatRupiah(item.price * item.qty)}
                      </span>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateWalkInQty(item.key, -1)}
                          aria-label={`Kurangi ${item.name}`}
                          className="grid h-6 w-6 place-items-center rounded border border-zinc-200 text-zinc-600"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateWalkInQty(item.key, 1)}
                          aria-label={`Tambah ${item.name}`}
                          className="grid h-6 w-6 place-items-center rounded border border-zinc-200 text-zinc-600"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateWalkInQty(item.key, -item.qty)}
                          aria-label={`Hapus ${item.name}`}
                          className="grid h-6 w-6 place-items-center text-zinc-400 hover:text-zinc-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>

              {selectedOrder?.note && (
                <p className="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
                  Catatan: {selectedOrder.note}
                </p>
              )}

              {/* Total & Payment Method */}
              <div className="mt-4 border-t border-zinc-200 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-zinc-600">Total Tagihan</span>
                  <span className="tabular-nums text-xl font-bold text-zinc-900">
                    {formatRupiah(activeTotal)}
                  </span>
                </div>

                <div className="mt-4">
                  <span className="block text-xs font-medium text-zinc-700">
                    Metode Pembayaran
                  </span>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'tunai', label: 'Tunai', Icon: Banknote },
                        { id: 'qris', label: 'QRIS', Icon: QrCode },
                        { id: 'debit', label: 'Debit', Icon: CreditCard },
                      ] as const
                    ).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentMethod(id)}
                        className={`flex flex-col items-center gap-1 rounded-lg border py-2 text-xs font-medium transition-colors ${
                          paymentMethod === id
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod === 'tunai' && (
                  <div className="mt-3 space-y-2">
                    <label htmlFor="cash-input" className="block text-xs font-medium text-zinc-700">
                      Uang Diterima
                    </label>
                    <input
                      id="cash-input"
                      type="text"
                      inputMode="numeric"
                      value={cashInput}
                      onChange={(e) => setCashInput(e.target.value.replace(/\D/g, ''))}
                      placeholder={String(activeTotal)}
                      className="tabular-nums w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm font-semibold text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[activeTotal, 50000, 100000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCashInput(String(preset))}
                          className="tabular-nums rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                        >
                          {preset === activeTotal ? 'Uang Pas' : formatRupiah(preset)}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-xs">
                      <span className="text-zinc-600">Kembalian</span>
                      <span className="tabular-nums font-bold text-emerald-700">
                        {effectivePaid >= activeTotal
                          ? formatRupiah(changeAmount)
                          : 'Nominal kurang'}
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!canPay}
                  onClick={handlePay}
                  className="mt-4 w-full rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
                >
                  Terima Pembayaran
                </button>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center">
              <Receipt className="mx-auto h-8 w-8 text-zinc-300" />
              <p className="mt-3 text-sm font-medium text-zinc-700">Belum ada tagihan dipilih</p>
              <p className="mt-1 text-xs text-zinc-500">
                Pilih pesanan dari antrean atau buka tab Input Menu Kasir untuk membuat transaksi
                baru.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
