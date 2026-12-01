import { useMemo, useState } from 'react';
import { CheckCircle2, CupSoda, Minus, Plus, Salad, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatRupiah } from '../data/menu';
import { CartItem, Order, OrderType, Product, ProductCategory } from '../types';
import { ProductImage } from './ProductImage';

interface OrderPageProps {
  menu: Product[];
  cart: CartItem[];
  onAddToCart: (product: Product, option: string) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onSubmitOrder: (payload: {
    customerName: string;
    orderType: OrderType;
    note: string;
  }) => Order;
  onOpenCashier: (orderId?: string) => void;
}

type CategoryFilter = 'semua' | ProductCategory;

export function OrderPage({
  menu,
  cart,
  onAddToCart,
  onUpdateQty,
  onRemoveItem,
  onSubmitOrder,
  onOpenCashier,
}: OrderPageProps) {
  const [filter, setFilter] = useState<CategoryFilter>('semua');
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [customerName, setCustomerName] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [note, setNote] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const juices = useMemo(() => menu.filter((item) => item.category === 'jus'), [menu]);
  const salads = useMemo(() => menu.filter((item) => item.category === 'salad'), [menu]);

  const totalQty = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);
  const totalAmount = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const getOption = (product: Product) => selectedOptions[product.id] ?? product.options[0];

  const getCartEntry = (product: Product) => {
    const opt = getOption(product);
    return cart.find((item) => item.key === `${product.id}__${opt}`);
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    const created = onSubmitOrder({
      customerName: customerName.trim() || 'Pelanggan',
      orderType,
      note: note.trim(),
    });
    setSubmittedOrder(created);
    setCustomerName('');
    setNote('');
    setMobileCartOpen(false);
  };

  const renderProductCard = (product: Product) => {
    const activeOption = getOption(product);
    const inCart = getCartEntry(product);
    const isJuice = product.category === 'jus';

    return (
      <article
        key={product.id}
        className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-shadow hover:shadow-sm"
      >
        <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3EFE8]">
          <ProductImage
            src={product.image}
            alt={product.name}
            category={product.category}
            className="h-full w-full transition-transform duration-300 hover:scale-[1.02]"
          />
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
            <span className={isJuice ? 'text-emerald-700' : 'text-rose-700'}>
              {isJuice ? 'Jus Segar' : 'Salad Buah'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{product.portion}</span>
          </div>

          <h3 className="mt-1 text-base font-semibold text-zinc-900">{product.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-zinc-600">
            {product.ingredients}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.options.map((option) => {
              const selected = activeOption === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() =>
                    setSelectedOptions((prev) => ({
                      ...prev,
                      [product.id]: option,
                    }))
                  }
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    selected
                      ? isJuice
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                        : 'border-rose-700 bg-rose-50 text-rose-800'
                      : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          <div className="mt-auto flex items-center justify-between gap-3 pt-4">
            <span className="tabular-nums text-base font-semibold text-zinc-900">
              {formatRupiah(product.price)}
            </span>

            {inCart ? (
              <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
                <button
                  type="button"
                  onClick={() => onUpdateQty(inCart.key, -1)}
                  aria-label={`Kurangi ${product.name}`}
                  className="grid h-8 w-8 place-items-center rounded-md text-zinc-700 hover:bg-white"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="tabular-nums min-w-[2ch] text-center text-sm font-semibold text-zinc-900">
                  {inCart.qty}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(inCart.key, 1)}
                  aria-label={`Tambah ${product.name}`}
                  className="grid h-8 w-8 place-items-center rounded-md text-zinc-700 hover:bg-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onAddToCart(product, activeOption)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah</span>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  const cartPanelContent = (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">Ringkasan Pesanan</h2>
          <p className="text-xs text-zinc-500">
            {totalQty > 0 ? `${totalQty} item dipilih` : 'Belum ada item di keranjang'}
          </p>
        </div>
        {mobileCartOpen && (
          <button
            type="button"
            onClick={() => setMobileCartOpen(false)}
            aria-label="Tutup keranjang"
            className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {submittedOrder && cart.length === 0 ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <p className="text-sm font-semibold text-emerald-950">
                Pesanan #{submittedOrder.id} Terkirim
              </p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                Atas nama <span className="font-medium">{submittedOrder.customerName}</span> (
                {submittedOrder.orderType === 'dine_in' ? 'Makan di Tempat' : 'Bawa Pulang'}).
                Silakan lakukan pembayaran di kasir.
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-1 border-t border-emerald-200/80 pt-3 text-xs text-emerald-950">
            {submittedOrder.items.map((item) => (
              <div key={item.key} className="flex justify-between gap-2">
                <span>
                  {item.qty}× {item.name} ({item.option})
                </span>
                <span className="tabular-nums font-medium">
                  {formatRupiah(item.price * item.qty)}
                </span>
              </div>
            ))}
            <div className="flex justify-between border-t border-emerald-200/80 pt-2 text-sm font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatRupiah(submittedOrder.total)}</span>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onOpenCashier(submittedOrder.id)}
              className="w-full rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-900"
            >
              Proses Pembayaran di Kasir
            </button>
            <button
              type="button"
              onClick={() => setSubmittedOrder(null)}
              className="w-full rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-medium text-emerald-900 transition-colors hover:bg-emerald-50"
            >
              Buat Pesanan Baru
            </button>
          </div>
        </div>
      ) : cart.length === 0 ? (
        <div className="py-10 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-zinc-300" />
          <p className="mt-3 text-sm font-medium text-zinc-700">Keranjang masih kosong</p>
          <p className="mt-1 text-xs text-zinc-500">
            Pilih jus segar atau salad buah dari daftar menu untuk mulai memesan.
          </p>
        </div>
      ) : (
        <form onSubmit={handleCheckout} className="mt-3 flex flex-col gap-4">
          <ul className="max-h-64 divide-y divide-zinc-100 overflow-y-auto pr-1">
            {cart.map((item) => (
              <li key={item.key} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium">
                    <span className={item.category === 'jus' ? 'text-emerald-700' : 'text-rose-700'}>
                      {item.category === 'jus' ? 'Jus' : 'Salad'}
                    </span>
                    <span className="text-zinc-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-zinc-500">{item.option}</span>
                  </div>
                  <p className="truncate text-sm font-medium text-zinc-900">{item.name}</p>
                  <p className="tabular-nums text-xs text-zinc-500">
                    {formatRupiah(item.price)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex items-center rounded-md border border-zinc-200 bg-zinc-50">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.key, -1)}
                      aria-label={`Kurangi ${item.name}`}
                      className="grid h-7 w-7 place-items-center text-zinc-600 hover:text-zinc-900"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="tabular-nums min-w-[1.5rem] text-center text-xs font-semibold text-zinc-900">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.key, 1)}
                      aria-label={`Tambah ${item.name}`}
                      className="grid h-7 w-7 place-items-center text-zinc-600 hover:text-zinc-900"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.key)}
                    aria-label={`Hapus ${item.name}`}
                    className="grid h-7 w-7 place-items-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-3 border-t border-zinc-200 pt-3">
            <div>
              <label htmlFor="customer-name" className="block text-xs font-medium text-zinc-700">
                Nama Pemesan
              </label>
              <input
                id="customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Budi / Meja 4"
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-zinc-700">Tipe Pesanan</span>
              <div className="mt-1 grid grid-cols-2 gap-2 rounded-lg bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => setOrderType('dine_in')}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    orderType === 'dine_in'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Makan di Tempat
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType('takeaway')}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    orderType === 'takeaway'
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Bawa Pulang
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="order-note" className="block text-xs font-medium text-zinc-700">
                Catatan (opsional)
              </label>
              <input
                id="order-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Misal: tanpa kacang, saus sedikit"
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-zinc-200 pt-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-600">Total Pembayaran</span>
              <span className="tabular-nums text-lg font-bold text-zinc-900">
                {formatRupiah(totalAmount)}
              </span>
            </div>

            <button
              type="submit"
              className="mt-3 w-full rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              Kirim Pesanan ke Kasir
            </button>
          </div>
        </form>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 lg:pb-12">
      {/* Simple Page Header + Category Switcher */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Pemesanan Harian
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
            Jus Segar &amp; Salad Buah
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-zinc-600">
            Dibuat segar setiap hari dari buah utuh pilihan. Pilih kategori jus botol atau salad
            mangkuk sesuai selera Anda.
          </p>
        </div>

        <div
          className="inline-flex self-start rounded-lg border border-zinc-200 bg-white p-1"
          role="tablist"
          aria-label="Filter kategori menu"
        >
          {(
            [
              { id: 'semua', label: 'Semua Menu' },
              { id: 'jus', label: 'Jus Segar' },
              { id: 'salad', label: 'Salad Buah' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === tab.id
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Grid: Menu Left + Sticky Cart Right */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="space-y-10">
          {(filter === 'semua' || filter === 'jus') && (
            <section aria-labelledby="section-jus">
              <div className="mb-4 flex items-center justify-between border-b border-emerald-900/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                    <CupSoda className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="section-jus" className="text-lg font-semibold text-zinc-900">
                      Jus Segar (Cold-Pressed)
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Botol kaca 350 ml · Buah diperas langsung · Tanpa gula tambahan
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium text-zinc-500">{juices.length} varian</span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {juices.map(renderProductCard)}
              </div>
            </section>
          )}

          {(filter === 'semua' || filter === 'salad') && (
            <section aria-labelledby="section-salad">
              <div className="mb-4 flex items-center justify-between border-b border-rose-900/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-rose-50 text-rose-700">
                    <Salad className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 id="section-salad" className="text-lg font-semibold text-zinc-900">
                      Salad Buah Segar
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Mangkuk 400 g · Buah potong segar · Pilihan dressing campur atau pisah
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium text-zinc-500">{salads.length} varian</span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {salads.map(renderProductCard)}
              </div>
            </section>
          )}
        </div>

        {/* Desktop Sticky Order Summary */}
        <aside className="hidden rounded-xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-20 lg:block">
          {cartPanelContent}
        </aside>
      </div>

      {/* Compact Mobile Bottom Bar (<= 15% height) */}
      {(totalQty > 0 || submittedOrder) && !mobileCartOpen && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            {totalQty > 0 ? (
              <>
                <div>
                  <p className="text-xs text-zinc-500">{totalQty} item di keranjang</p>
                  <p className="tabular-nums text-base font-bold text-zinc-900">
                    {formatRupiah(totalAmount)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(true)}
                  className="rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Lihat Pesanan
                </button>
              </>
            ) : (
              <>
                <div>
                  <p className="text-xs font-semibold text-emerald-800">
                    Pesanan #{submittedOrder?.id} dikirim
                  </p>
                  <p className="text-xs text-zinc-500">Menunggu pembayaran di kasir</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCashier(submittedOrder?.id)}
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  Buka Kasir
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Mobile Cart Sheet */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/40 lg:hidden">
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5">
            {cartPanelContent}
          </div>
        </div>
      )}
    </div>
  );
}
