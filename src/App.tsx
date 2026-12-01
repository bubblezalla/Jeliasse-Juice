import { useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import saladRubyRaw from './assets/images/salad_ruby_berry_1796096499422.jpg';
import juiceRubyRaw from './assets/images/juice_ruby_berry_1796096500012.jpg';
import saladMangoRaw from './assets/images/salad_mango_peach_1796096500187.jpg';
import juiceMangoRaw from './assets/images/juice_mango_peach_1796096500989.jpg';
import saladPurpleRaw from './assets/images/salad_grape_taro_1796096500887.jpg';
import juicePurpleRaw from './assets/images/juice_grape_taro_1796096501897.jpg';
import { db, handleFirestoreError, OperationType } from './firebase';
import { removeStudioBackground } from './utils/cutout';

interface SlideItem {
  id: string;
  bg: string;
  accent: string;
  line1: string;
  line2: string;
  spec: string;
  pills: [string, string];
  price: string;
  unitPrice: number;
  saladSrc: string;
  juiceSrc: string;
  saladAlt: string;
  juiceAlt: string;
}

const SLIDES: SlideItem[] = [
  {
    id: 'ruby-berry',
    bg: '#C8577A',
    accent: '#FFD3DF',
    line1: 'Jus & Salad /',
    line2: 'Ruby Berry',
    spec: 'Stroberi + Naga Merah + Apel + Yogurt',
    pills: ['100% Segar', 'Tanpa Gula'],
    price: 'Rp 38K',
    unitPrice: 38000,
    saladSrc: saladRubyRaw,
    juiceSrc: juiceRubyRaw,
    saladAlt: 'Salad buah segar Ruby Berry dalam mangkuk keramik putih',
    juiceAlt: 'Jus cold-pressed Stroberi Naga Merah dalam botol kaca',
  },
  {
    id: 'mango-peach',
    bg: '#E8A07A',
    accent: '#FFF4EA',
    line1: 'Jus & Salad /',
    line2: 'Mango Peach',
    spec: 'Mangga Harum + Persik + Jeruk + Chia',
    pills: ['Cold-Pressed', 'Buah Segar'],
    price: 'Rp 36K',
    unitPrice: 36000,
    saladSrc: saladMangoRaw,
    juiceSrc: juiceMangoRaw,
    saladAlt: 'Salad buah tropis Mango Peach dalam mangkuk keramik putih',
    juiceAlt: 'Jus cold-pressed Mangga Persik Jeruk dalam botol kaca',
  },
  {
    id: 'purple-berry',
    bg: '#9C84C8',
    accent: '#F3ECFF',
    line1: 'Jus & Salad /',
    line2: 'Purple Berry',
    spec: 'Anggur + Blueberry + Pisang + Granola',
    pills: ['Tinggi Serat', 'Buah Segar'],
    price: 'Rp 42K',
    unitPrice: 42000,
    saladSrc: saladPurpleRaw,
    juiceSrc: juicePurpleRaw,
    saladAlt: 'Salad buah Purple Berry dalam mangkuk keramik putih',
    juiceAlt: 'Jus cold-pressed Anggur Blueberry dalam botol kaca',
  },
];

type DrawerMode = null | 'cart' | 'kasir' | 'story' | 'visit' | 'build';

interface CartEntry {
  slideId: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

interface PesananItem {
  menu: string;
  jumlah: number;
  subtotal: number;
}

interface PesananDoc {
  id: string;
  nama_pemesan: string;
  items: PesananItem[];
  total: number;
  status: 'baru' | 'selesai';
  waktu?: Timestamp | null;
}

function decay(k: number, T: number) {
  const eT = Math.exp(-k * T);
  const denom = 1 - eT;
  return (t: number) => (Math.exp(-k * t) - eT) / denom;
}

function sampleCurve(
  durationMs: number,
  buildTransform: (t: number, offset: number, isEnd: boolean) => string
) {
  const steps = Math.max(1, Math.round(durationMs / 20));
  const T = durationMs / 1000;
  const keyframes: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const offset = i / steps;
    const t = offset * T;
    keyframes.push({ offset, transform: buildTransform(t, offset, i === steps) });
  }
  return keyframes;
}

function fade(el: Element | null, delay: number, duration: number, y: number) {
  if (!el) return null;
  const anim = el.animate(
    [
      { opacity: 0, transform: `translateY(${y}px)` },
      { opacity: 1, transform: 'none' },
    ],
    {
      delay,
      duration,
      easing: 'cubic-bezier(.2,.75,.25,1)',
      fill: 'both',
    }
  );
  anim.onfinish = () => anim.cancel();
  return anim;
}

function formatRupiah(amount: number) {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export default function App() {
  const [curIndex, setCurIndex] = useState(0);
  const [qty, setQty] = useState(2);
  const [cartItems, setCartItems] = useState<CartEntry[]>([
    {
      slideId: 'ruby-berry',
      name: 'Jus & Salad Ruby Berry',
      unitPrice: 38000,
      quantity: 2,
    },
  ]);
  const [drawer, setDrawer] = useState<DrawerMode>(null);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const [namaPemesan, setNamaPemesan] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orders, setOrders] = useState<PesananDoc[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [cutoutSalads, setCutoutSalads] = useState<string[]>(SLIDES.map((s) => s.saladSrc));
  const [cutoutJuices, setCutoutJuices] = useState<string[]>(SLIDES.map((s) => s.juiceSrc));

  const heroRef = useRef<HTMLElement>(null);
  const bgARef = useRef<HTMLDivElement>(null);
  const bgBRef = useRef<HTMLDivElement>(null);
  const bloomRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const w1Ref = useRef<HTMLDivElement>(null);
  const w2Ref = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLAnchorElement>(null);
  const iconRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const paraRef = useRef<HTMLParagraphElement>(null);
  const backRef = useRef<HTMLAnchorElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const specRef = useRef<HTMLParagraphElement>(null);
  const pillsRef = useRef<HTMLDivElement>(null);
  const priceRef = useRef<HTMLSpanElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);

  const smallRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bigRefs = useRef<(HTMLDivElement | null)[]>([]);

  const curRef = useRef(0);
  const autoTimerRef = useRef(0);
  const activeTransitionRef = useRef<{ finishNow: () => void } | null>(null);
  const introStartedRef = useRef(false);
  const goFnRef = useRef<(dir: number) => void>(() => {});

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartPrice = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const pendingOrdersCount = orders.filter((o) => o.status !== 'selesai').length;
  const activeSlide = SLIDES[curIndex];

  useEffect(() => {
    const q = query(collection(db, 'pesanan'), orderBy('waktu', 'desc'));

    const unsub = onSnapshot(
      q,
      (snap) => {
        setOrdersError(null);
        setOrdersLoading(false);
        const list: PesananDoc[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            nama_pemesan: typeof data.nama_pemesan === 'string' ? data.nama_pemesan : '-',
            items: Array.isArray(data.items) ? (data.items as PesananItem[]) : [],
            total: typeof data.total === 'number' ? data.total : 0,
            status: data.status === 'selesai' ? 'selesai' : 'baru',
            waktu: (data.waktu as Timestamp | undefined) ?? null,
          };
        });
        setOrders(list);
      },
      (err) => {
        setOrdersLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, 'pesanan');
        } catch (wrapped) {
          setOrdersError(wrapped instanceof Error ? wrapped.message : 'Gagal memuat pesanan.');
        }
      }
    );

    return () => unsub();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stackedMQ = window.matchMedia(
      '(max-width: 820px), (orientation: portrait) and (max-aspect-ratio: 100/115), (orientation: landscape) and (max-height: 500px)'
    );

    bgARef.current?.style.setProperty('--bc', SLIDES[0].bg);
    if (bgBRef.current) {
      bgBRef.current.style.setProperty('--bc', SLIDES[1].bg);
      bgBRef.current.style.opacity = '0';
    }
    smallRefs.current[0]?.classList.add('on');
    bigRefs.current[0]?.classList.add('on');

    const createdUrls: string[] = [];
    let cancelled = false;

    const F = () => (frameRef.current ? frameRef.current.getBoundingClientRect().width / 1440 : 1);

    const clearAuto = () => {
      if (autoTimerRef.current) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = 0;
      }
    };

    const scheduleAuto = (delayMs: number) => {
      clearAuto();
      if (reducedMQ.matches || document.hidden) return;
      autoTimerRef.current = window.setTimeout(() => {
        autoTimerRef.current = 0;
        go(1);
      }, delayMs);
    };

    const go = (dir: number) => {
      if (activeTransitionRef.current) {
        activeTransitionRef.current.finishNow();
      }

      const cur = curRef.current;
      const next = (cur + dir + SLIDES.length) % SLIDES.length;
      const oldSmall = smallRefs.current[cur];
      const oldBig = bigRefs.current[cur];
      const newSmall = smallRefs.current[next];
      const newBig = bigRefs.current[next];
      const bgA = bgARef.current;
      const bgB = bgBRef.current;
      const hero = heroRef.current;

      if (!oldSmall || !oldBig || !newSmall || !newBig || !bgA || !bgB || !hero) return;

      if (reducedMQ.matches) {
        oldSmall.classList.remove('on');
        oldBig.classList.remove('on');
        newSmall.classList.add('on');
        newBig.classList.add('on');
        bgA.style.setProperty('--bc', SLIDES[next].bg);
        root.style.setProperty('--c', SLIDES[next].bg);
        root.style.setProperty('--accent', SLIDES[next].accent);
        curRef.current = next;
        setCurIndex(next);
        return;
      }

      const f = F();
      const vh = Math.max(window.innerHeight, hero.offsetHeight);

      newSmall.classList.add('on');
      newBig.classList.add('on');

      const oldSmallRect = oldSmall.getBoundingClientRect();
      const oldBigRect = oldBig.getBoundingClientRect();
      const newSmallRect = newSmall.getBoundingClientRect();
      const newBigRect = newBig.getBoundingClientRect();

      const outSmallY = dir > 0 ? -(oldSmallRect.bottom + 40) : vh - oldSmallRect.top + 40;
      const outBigY = dir > 0 ? -(oldBigRect.bottom + 40) : vh - oldBigRect.top + 40;

      const anims: Animation[] = [];
      const timers: number[] = [];

      const exitSmallFrames = sampleCurve(280, (t) => {
        const p = t / 0.28;
        const q = Math.pow(p, 1.5);
        const x = -50 * q;
        const y = outSmallY * q;
        const rot = -8 + -8 * p;
        return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      });
      anims.push(
        oldSmall.animate(exitSmallFrames, {
          delay: 0,
          duration: 280,
          easing: 'linear',
          fill: 'both',
        })
      );

      const exitBigFrames = sampleCurve(280, (t) => {
        const p = t / 0.28;
        const q = Math.pow(p, 1.5);
        const x = 15 * q;
        const y = outBigY * q;
        const rot = -12 + 10 * p;
        return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      });
      anims.push(
        oldBig.animate(exitBigFrames, {
          delay: 15,
          duration: 280,
          easing: 'linear',
          fill: 'both',
        })
      );

      const inSmallStartY = dir > 0 ? vh - newSmallRect.top + 10 : -(newSmallRect.bottom + 10);
      const inBigStartY = dir > 0 ? vh - newBigRect.top + 10 : -(newBigRect.bottom + 10);
      const arriveCurve = decay(7.5, 0.75);

      const inSmallFrames = sampleCurve(750, (t, _, isEnd) => {
        if (isEnd) return 'translate3d(0px, 0px, 0) rotate(-8deg)';
        const e = arriveCurve(t);
        const x = 53 * f * e;
        const y = inSmallStartY * e;
        const rot = -8 + 6 * e;
        return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      });
      anims.push(
        newSmall.animate(inSmallFrames, {
          delay: 120,
          duration: 750,
          easing: 'linear',
          fill: 'both',
        })
      );

      const inBigFrames = sampleCurve(750, (t, _, isEnd) => {
        if (isEnd) return 'translate3d(0px, 0px, 0) rotate(-12deg)';
        const e = arriveCurve(t);
        const x = -25 * f * e;
        const y = inBigStartY * e;
        const rot = -12 - 8 * e;
        return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      });
      anims.push(
        newBig.animate(inBigFrames, {
          delay: 150,
          duration: 750,
          easing: 'linear',
          fill: 'both',
        })
      );

      bgB.style.setProperty('--bc', SLIDES[next].bg);
      const bgAnim = bgB.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: 470,
        duration: 230,
        easing: 'ease-in-out',
        fill: 'both',
      });
      anims.push(bgAnim);

      timers.push(
        window.setTimeout(() => {
          root.style.setProperty('--c', SLIDES[next].bg);
          root.style.setProperty('--accent', SLIDES[next].accent);
          setCurIndex(next);
        }, 470)
      );

      let done = false;
      const cleanup = () => {
        if (done) return;
        done = true;
        timers.forEach((id) => window.clearTimeout(id));
        bgA.style.setProperty('--bc', SLIDES[next].bg);
        root.style.setProperty('--c', SLIDES[next].bg);
        root.style.setProperty('--accent', SLIDES[next].accent);
        oldSmall.classList.remove('on');
        oldBig.classList.remove('on');
        newSmall.classList.add('on');
        newBig.classList.add('on');
        anims.forEach((a) => a.cancel());
        curRef.current = next;
        setCurIndex(next);
        if (activeTransitionRef.current && activeTransitionRef.current.finishNow === cleanup) {
          activeTransitionRef.current = null;
        }
      };

      activeTransitionRef.current = { finishNow: cleanup };
      Promise.all(anims.map((a) => a.finished.catch(() => {}))).then(cleanup);
      timers.push(window.setTimeout(cleanup, 940));

      scheduleAuto(3030);
    };

    goFnRef.current = go;

    const playIntro = () => {
      if (introStartedRef.current) return;
      introStartedRef.current = true;

      if (reducedMQ.matches) {
        root.classList.remove('pre');
        return;
      }

      const hero = heroRef.current;
      const bloom = bloomRef.current;
      const logo = logoRef.current;
      const w1 = w1Ref.current;
      const w2 = w2Ref.current;
      const s0Small = smallRefs.current[0];
      const s0Big = bigRefs.current[0];

      if (!hero || !bloom || !logo || !w1 || !w2 || !s0Small || !s0Big) {
        root.classList.remove('pre');
        return;
      }

      const f = F();
      const vw = window.innerWidth;
      const vh = Math.max(window.innerHeight, hero.offsetHeight);

      const r1 = w1.getBoundingClientRect();
      const r2 = w2.getBoundingClientRect();
      const rs = s0Small.getBoundingClientRect();
      const rb = s0Big.getBoundingClientRect();

      root.classList.remove('pre');

      const bloomAnim = bloom.animate(
        [
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1.06)' },
          { opacity: 0, transform: 'translate(-50%, -50%) scale(0.86)' },
        ],
        {
          delay: 0,
          duration: 260,
          easing: 'cubic-bezier(.3,.6,.3,1)',
          fill: 'both',
        }
      );
      bloomAnim.onfinish = () => bloomAnim.cancel();

      const logoAnim = logo.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: 167,
        duration: 300,
        easing: 'ease-out',
        fill: 'both',
      });
      logoAnim.onfinish = () => logoAnim.cancel();

      const wordDecay = decay(5.5, 1.0);
      const x1 = -r1.right - 4;
      const w1Anim = w1.animate(
        sampleCurve(1000, (t, _, isEnd) =>
          isEnd ? 'none' : `translateX(${(x1 * wordDecay(t)).toFixed(2)}px)`
        ),
        {
          delay: 233,
          duration: 1000,
          easing: 'linear',
          fill: 'both',
        }
      );
      w1Anim.onfinish = () => w1Anim.cancel();

      const x2 = vw - r2.left + 4;
      const w2Anim = w2.animate(
        sampleCurve(1000, (t, _, isEnd) =>
          isEnd ? 'none' : `translateX(${(x2 * wordDecay(t)).toFixed(2)}px)`
        ),
        {
          delay: 300,
          duration: 1000,
          easing: 'linear',
          fill: 'both',
        }
      );
      w2Anim.onfinish = () => w2Anim.cancel();

      const slow = decay(4.6, 0.9);
      const y0Small = vh - rs.top + 10;
      const LSmall = 160 * f;
      const s0SmallAnim = s0Small.animate(
        sampleCurve(900, (t, _, isEnd) => {
          if (isEnd) return 'translate3d(0px, 0px, 0) rotate(-8deg)';
          const s = slow(t);
          const y = (y0Small - LSmall) * Math.exp(-14 * t) + LSmall * s;
          const x = 53 * f * s;
          const rot = -8 + 6 * s;
          return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
        }),
        {
          delay: 400,
          duration: 900,
          easing: 'linear',
          fill: 'both',
        }
      );
      s0SmallAnim.onfinish = () => s0SmallAnim.cancel();

      const y0Big = vh - rb.top + 10;
      const LBig = 60 * f;
      const s0BigAnim = s0Big.animate(
        sampleCurve(900, (t, _, isEnd) => {
          if (isEnd) return 'translate3d(0px, 0px, 0) rotate(-12deg)';
          const s = slow(t);
          const y = (y0Big - LBig) * Math.exp(-14 * t) + LBig * s;
          const x = -25 * f * s;
          const rot = -12 - 8 * s;
          return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
        }),
        {
          delay: 430,
          duration: 900,
          easing: 'linear',
          fill: 'both',
        }
      );
      s0BigAnim.onfinish = () => s0BigAnim.cancel();

      fade(paraRef.current, 567, 420, 8);
      iconRefs.current.forEach((ic, i) => fade(ic, 700 + 67 * i, 320, 6));
      fade(backRef.current, 733, 420, 14);
      fade(titleRef.current, 733, 420, 14);
      fade(specRef.current, 867, 420, 14);
      fade(priceRef.current, 933, 420, 14);
      fade(pillsRef.current, 967, 420, 14);
      fade(stepRef.current, 1033, 420, 14);
      fade(ctaRef.current, 1100, 420, 14);

      scheduleAuto(3520);
    };

    const hero = heroRef.current;
    let pointerActive = false;
    let pointerId = -1;
    let startX = 0;
    let startY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button && e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('a, button, .drawer-backdrop')) return;
      pointerActive = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      clearAuto();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerActive || e.pointerId !== pointerId) return;
      pointerActive = false;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      if (Math.max(ax, ay) > 40) {
        const dir = ax >= ay ? (dx < 0 ? 1 : -1) : dy < 0 ? 1 : -1;
        go(dir);
      } else {
        scheduleAuto(3030);
      }
    };

    const onPointerCancel = () => {
      if (!pointerActive) return;
      pointerActive = false;
      scheduleAuto(3030);
    };

    let lastWheelEvent = 0;
    let lastWheelStep = 0;
    const onWheel = (e: WheelEvent) => {
      if (stackedMQ.matches) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('.drawer-backdrop')) return;
      e.preventDefault();
      const ax = Math.abs(e.deltaX);
      const ay = Math.abs(e.deltaY);
      if (Math.max(ax, ay) < 6) return;
      const now = performance.now();
      const quietBefore = now - lastWheelEvent > 380;
      const continuousStep = now - lastWheelStep > 520;
      lastWheelEvent = now;
      if (quietBefore || continuousStep) {
        lastWheelStep = now;
        const dir = (ax > ay ? e.deltaX : e.deltaY) > 0 ? 1 : -1;
        go(dir);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        clearAuto();
      } else if (introStartedRef.current && !reducedMQ.matches) {
        scheduleAuto(2000);
      }
    };

    hero?.addEventListener('pointerdown', onPointerDown);
    hero?.addEventListener('pointerup', onPointerUp);
    hero?.addEventListener('pointercancel', onPointerCancel);
    hero?.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('visibilitychange', onVisibility);

    // Prepare transparent cutouts for all 6 product images
    const prepareCutouts = Promise.all(
      SLIDES.map(async (slide, idx) => {
        const [saladClean, juiceClean] = await Promise.all([
          removeStudioBackground(slide.saladSrc),
          removeStudioBackground(slide.juiceSrc),
        ]);
        if (cancelled) return;
        if (saladClean.startsWith('blob:')) createdUrls.push(saladClean);
        if (juiceClean.startsWith('blob:')) createdUrls.push(juiceClean);
        setCutoutSalads((prev) => {
          const next = [...prev];
          next[idx] = saladClean;
          return next;
        });
        setCutoutJuices((prev) => {
          const next = [...prev];
          next[idx] = juiceClean;
          return next;
        });
      })
    );

    const hardFailsafe = window.setTimeout(() => {
      root.classList.remove('pre');
    }, 5000);

    if (reducedMQ.matches) {
      root.classList.remove('pre');
      window.clearTimeout(hardFailsafe);
      introStartedRef.current = true;
    } else {
      const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
      const softFailsafe = new Promise<void>((resolve) => window.setTimeout(resolve, 2500));

      Promise.race([Promise.all([fontsReady, prepareCutouts]), softFailsafe]).then(() => {
        if (cancelled) return;
        window.clearTimeout(hardFailsafe);
        window.requestAnimationFrame(playIntro);
      });
    }

    return () => {
      cancelled = true;
      clearAuto();
      window.clearTimeout(hardFailsafe);
      hero?.removeEventListener('pointerdown', onPointerDown);
      hero?.removeEventListener('pointerup', onPointerUp);
      hero?.removeEventListener('pointercancel', onPointerCancel);
      hero?.removeEventListener('wheel', onWheel);
      document.removeEventListener('visibilitychange', onVisibility);
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleBuyNow = () => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.slideId === activeSlide.id);
      if (existing) {
        return prev.map((item) =>
          item.slideId === activeSlide.id
            ? { ...item, quantity: item.quantity + qty }
            : item
        );
      }
      return [
        ...prev,
        {
          slideId: activeSlide.id,
          name: `Jus & Salad ${activeSlide.line2}`,
          unitPrice: activeSlide.unitPrice,
          quantity: qty,
        },
      ];
    });

    if (badgeRef.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      badgeRef.current.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
        { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }
      );
    }
  };

  const updateCartItemQty = (slideId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.slideId === slideId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0 || submittingOrder) return;
    const cleanName = namaPemesan.trim().slice(0, 80);
    if (!cleanName) {
      setOrderNotice('Masukkan nama pemesan terlebih dahulu.');
      return;
    }

    setSubmittingOrder(true);
    setOrderNotice(null);

    try {
      const sanitizedItems: PesananItem[] = cartItems.slice(0, 20).map((item) => {
        const jumlah = Math.min(99, Math.max(1, Math.round(item.quantity)));
        return {
          menu: item.name.slice(0, 100),
          jumlah,
          subtotal: item.unitPrice * jumlah,
        };
      });

      const total = sanitizedItems.reduce((sum, it) => sum + it.subtotal, 0);

      try {
        await addDoc(collection(db, 'pesanan'), {
          nama_pemesan: cleanName,
          items: sanitizedItems,
          total,
          status: 'baru',
          waktu: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'pesanan');
      }

      setOrderNotice(
        `Pesanan atas nama ${cleanName} (${totalCartCount} paket · ${formatRupiah(total)}) terkirim ke Kasir.`
      );
      setCartItems([]);
    } catch (err) {
      setOrderNotice(
        err instanceof Error ? err.message : 'Gagal mengirim pesanan. Silakan coba lagi.'
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleMarkDone = async (orderId: string) => {
    if (updatingOrderId) return;
    setUpdatingOrderId(orderId);
    try {
      await updateDoc(doc(db, 'pesanan', orderId), { status: 'selesai' });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `pesanan/${orderId}`);
      } catch (wrapped) {
        setOrdersError(wrapped instanceof Error ? wrapped.message : 'Gagal memperbarui status.');
      }
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const formatJam = (t?: Timestamp | null) => {
    if (!t || typeof t.toDate !== 'function') return '';
    return t.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <main className="hero" id="hero" ref={heroRef}>
      <div className="bg" id="bgA" ref={bgARef} />
      <div className="bg" id="bgB" ref={bgBRef} />

      <a
        className="logo"
        href="#beranda"
        aria-label="Jeliasse Juice beranda"
        ref={logoRef}
        onClick={(e) => {
          e.preventDefault();
          const diff = (0 - curRef.current + SLIDES.length) % SLIDES.length;
          if (diff !== 0) goFnRef.current(diff);
        }}
      >
        <svg viewBox="0 0 170 82" overflow="visible" aria-hidden="true">
          <g fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round">
            <path d="M18 22 L11 15" />
            <path d="M33 13 L31 4" />
            <path d="M52 12 L56 3" />
            <path d="M70 17 L78 10" />
            <path d="M104 75 L97 82" />
            <path d="M124 73 L127 82" />
            <path d="M143 67 L151 73" />
          </g>
          <text
            x="10"
            y="45"
            transform="rotate(-5 85 45)"
            fill="#fff"
            fontFamily="'Kaushan Script', cursive"
            fontSize="35"
          >
            Jeliasse
          </text>
          <text
            x="76"
            y="67"
            transform="rotate(-5 85 45)"
            fill="#fff"
            fontFamily="'Kaushan Script', cursive"
            fontSize="21"
          >
            Juice
          </text>
        </svg>
      </a>

      <div className="icons">
        <button
          className="ic user"
          type="button"
          aria-label="Kasir"
          title="Kasir"
          ref={(el) => {
            iconRefs.current[0] = el;
          }}
          onClick={() => setDrawer('kasir')}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 4h14v16l-2.5-1.5L14 20l-2-1.5L10 20l-2.5-1.5L5 20V4z" />
            <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4" />
          </svg>
          {pendingOrdersCount > 0 && <span className="badge">{pendingOrdersCount}</span>}
        </button>
        <button
          className="ic cart"
          type="button"
          id="cartBtn"
          aria-label={`Keranjang, ${totalCartCount} item`}
          ref={(el) => {
            iconRefs.current[1] = el;
          }}
          onClick={() => {
            setOrderNotice(null);
            setDrawer('cart');
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3.5 9h17l-1.6 10.2a1.5 1.5 0 0 1-1.5 1.3H6.6a1.5 1.5 0 0 1-1.5-1.3z" />
            <path d="M8 9l2.5-5M16 9l-2.5-5M9 13v4M12 13v4M15 13v4" />
          </svg>
          <span className="badge" id="badge" ref={badgeRef}>
            {totalCartCount}
          </span>
        </button>
      </div>

      <div className="stage">
        <div className="bloom" id="bloom" ref={bloomRef} />
        <div className="frame" id="frame" ref={frameRef}>
          <div className="w w1" id="w1" ref={w1Ref}>
            <i>Juice</i>
          </div>
          <div className="prods">
            {SLIDES.map((slide, i) => (
              <div key={slide.id} style={{ display: 'contents' }}>
                <div
                  className={`bowl small s${i}`}
                  ref={(el) => {
                    smallRefs.current[i] = el;
                  }}
                >
                  <img
                    className="bowl-img"
                    src={cutoutJuices[i]}
                    alt={slide.juiceAlt}
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div
                  className={`bowl big s${i}`}
                  ref={(el) => {
                    bigRefs.current[i] = el;
                  }}
                >
                  <img
                    className="bowl-img"
                    src={cutoutSalads[i]}
                    alt={slide.saladAlt}
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="w w2" id="w2" ref={w2Ref}>
            <i>Salad</i>
          </div>
        </div>
      </div>

      <div className="lower">
        <p className="para" ref={paraRef}>
          Kami meracik jus cold-pressed dan salad buah segar dengan buah pilihan — karena energi
          sehat terasa nikmat.
        </p>

        <div className="info">
          <a
            className="back"
            href="#menu"
            ref={backRef}
            onClick={(e) => {
              e.preventDefault();
              goFnRef.current(-1);
            }}
          >
            Kembali
          </a>
          <h1 className="name" ref={titleRef}>
            <span>{activeSlide.line1}</span>
            <span>{activeSlide.line2}</span>
          </h1>
          <p className="spec" ref={specRef}>
            {activeSlide.spec}
          </p>
          <div className="pills" ref={pillsRef}>
            <span className="pill">{activeSlide.pills[0]}</span>
            <span className="pill">{activeSlide.pills[1]}</span>
          </div>
        </div>

        <div className="buy">
          <span className="price" ref={priceRef}>
            {activeSlide.price}
          </span>
          <div className="step" ref={stepRef}>
            <button
              className="sb"
              id="minus"
              type="button"
              aria-label="Kurangi"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 8h8" />
              </svg>
            </button>
            <span className="qty" id="qty" aria-live="polite">
              {qty}
            </span>
            <button
              className="sb"
              id="plus"
              type="button"
              aria-label="Tambah"
              onClick={() => setQty((q) => Math.min(9, q + 1))}
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 8h8M8 4v8" />
              </svg>
            </button>
          </div>
          <button className="cta" id="cta" type="button" ref={ctaRef} onClick={handleBuyNow}>
            Beli Sekarang
          </button>
        </div>
      </div>

      {drawer && drawer !== 'kasir' && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawer(null);
          }}
        >
          <div className="drawer-panel">
            <div className="drawer-header">
              <h2 className="drawer-title">
                {drawer === 'cart' && 'Keranjang Belanja'}
                {drawer === 'story' && 'Cerita Jeliasse Juice'}
                {drawer === 'visit' && 'Lokasi Outlet'}
                {drawer === 'build' && 'Pilih Paket Segar'}
              </h2>
              <button
                type="button"
                className="drawer-close"
                aria-label="Tutup"
                onClick={() => setDrawer(null)}
              >
                ×
              </button>
            </div>

            {drawer === 'cart' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                {orderNotice && (
                  <p
                    style={{
                      margin: 0,
                      padding: '12px 14px',
                      borderRadius: '12px',
                      background: 'rgba(255,255,255,0.16)',
                      fontSize: '14px',
                      lineHeight: 1.45,
                    }}
                  >
                    {orderNotice}
                  </p>
                )}

                {cartItems.length === 0 ? (
                  <p style={{ margin: 0, opacity: 0.85, fontSize: '14px' }}>
                    Keranjang masih kosong. Pilih varian jus dan salad favoritmu.
                  </p>
                ) : (
                  <>
                    {cartItems.map((item) => (
                      <div
                        key={item.slideId}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          paddingBottom: '12px',
                          borderBottom: '1px solid rgba(255,255,255,0.14)',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '15px' }}>{item.name}</div>
                          <div
                            style={{
                              fontSize: '13px',
                              opacity: 0.82,
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {formatRupiah(item.unitPrice)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <button
                            type="button"
                            className="sb"
                            aria-label={`Kurangi ${item.name}`}
                            onClick={() => updateCartItemQty(item.slideId, -1)}
                          >
                            -
                          </button>
                          <span
                            style={{
                              fontVariantNumeric: 'tabular-nums',
                              minWidth: '1.5ch',
                              textAlign: 'center',
                            }}
                          >
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="sb"
                            aria-label={`Tambah ${item.name}`}
                            onClick={() => updateCartItemQty(item.slideId, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                    <div
                      style={{
                        marginTop: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        paddingTop: '12px',
                      }}
                    >
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--accent)' }}>
                          Nama Pemesan
                        </span>
                        <input
                          type="text"
                          className="kasir-input"
                          maxLength={80}
                          placeholder="Masukkan nama pemesan"
                          value={namaPemesan}
                          onChange={(e) => setNamaPemesan(e.target.value)}
                        />
                      </label>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontWeight: 600,
                          fontSize: '17px',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        <span>Total ({totalCartCount} paket)</span>
                        <span>{formatRupiah(totalCartPrice)}</span>
                      </div>
                      <button
                        type="button"
                        className="cta"
                        style={{ marginLeft: 0, width: '100%' }}
                        disabled={submittingOrder}
                        onClick={() => void handleCheckout()}
                      >
                        {submittingOrder ? 'Mengirim...' : 'Pesan Sekarang'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {drawer === 'story' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '14px', lineHeight: 1.6 }}>
                <p style={{ margin: 0 }}>
                  Jeliasse Juice lahir dari dapur buah segar dengan satu prinsip: memadukan sari
                  buah peras dingin (cold-pressed) dan potongan salad buah renyah tanpa pengawet
                  maupun gula tambahan.
                </p>
                <p style={{ margin: 0, opacity: 0.88 }}>
                  Setiap botol dan mangkuk diproses setiap pagi menggunakan buah panen pilihan agar
                  vitamin, serat, dan rasa alaminya tetap terjaga.
                </p>
              </div>
            )}

            {drawer === 'visit' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '14px', lineHeight: 1.6 }}>
                <p style={{ margin: 0, fontWeight: 600 }}>Jeliasse Juice Bar — Jakarta Selatan</p>
                <p style={{ margin: 0, opacity: 0.88 }}>Jl. Senopati No. 48, Kebayoran Baru</p>
                <p style={{ margin: 0, opacity: 0.88 }}>Buka setiap hari · 08.00 – 21.00 WIB</p>
              </div>
            )}

            {drawer === 'build' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      const diff = (idx - curRef.current + SLIDES.length) % SLIDES.length;
                      setDrawer(null);
                      if (diff !== 0) goFnRef.current(diff);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '14px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255,255,255,0.22)',
                      background: idx === curIndex ? 'rgba(255,255,255,0.16)' : 'transparent',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '15px' }}>{s.line2}</div>
                      <div style={{ fontSize: '12px', opacity: 0.84, marginTop: '4px' }}>{s.spec}</div>
                    </div>
                    <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {s.price}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {drawer === 'kasir' && (
        <section className="kasir-screen" role="dialog" aria-modal="true" aria-label="Kasir">
          <div className="kasir-wrap">
            <header className="kasir-topbar">
              <div className="kasir-brand">
                <h1 className="kasir-title">Jeliasse Juice</h1>
                <p className="kasir-sub">Kasir, pesanan masuk otomatis (realtime)</p>
              </div>
              <div className="kasir-actions">
                <button
                  type="button"
                  className="kasir-btn-solid"
                  onClick={() => setDrawer(null)}
                >
                  Halaman Pemesanan
                </button>
              </div>
            </header>

            <div className="kasir-section-head">
              <h2 className="kasir-h2">
                <span>Pesanan Masuk</span>
                <span className="kasir-count" id="jml">
                  {pendingOrdersCount}
                </span>
              </h2>
            </div>

            {ordersError && (
              <div className="kasir-card" style={{ borderColor: 'rgba(255, 255, 255, 0.5)' }}>
                <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>{ordersError}</p>
              </div>
            )}

            {ordersLoading ? (
              <p style={{ margin: 0, color: 'var(--accent)', fontSize: '15px' }}>
                Memuat pesanan masuk...
              </p>
            ) : orders.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--accent)', fontSize: '15px' }}>
                Belum ada pesanan.
              </p>
            ) : (
              <div className="kasir-list" id="daftar">
                {orders.map((o) => {
                  const selesai = o.status === 'selesai';
                  const jam = formatJam(o.waktu);
                  return (
                    <article className={`kasir-card${selesai ? ' selesai' : ''}`} key={o.id}>
                      <div className="kasir-card-top">
                        <div>
                          <div className="kasir-pemesan">{o.nama_pemesan || '-'}</div>
                          <div className="kasir-waktu">
                            {jam}
                            {selesai ? ' · selesai' : ''}
                          </div>
                        </div>
                        {!selesai && (
                          <button
                            type="button"
                            className="kasir-btn-solid"
                            disabled={updatingOrderId === o.id}
                            onClick={() => void handleMarkDone(o.id)}
                          >
                            {updatingOrderId === o.id ? 'Menyimpan...' : 'Selesai'}
                          </button>
                        )}
                      </div>

                      <ul className="kasir-items">
                        {o.items.map((it, idx) => (
                          <li key={`${o.id}-${idx}`}>
                            <span>
                              {it.menu}
                              <small>x{it.jumlah}</small>
                            </span>
                            <span>{formatRupiah(it.subtotal)}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="kasir-total">
                        <span>Total</span>
                        <strong>{formatRupiah(o.total)}</strong>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <footer className="kasir-footer">Jeliasse Juice · Kasir</footer>
          </div>
        </section>
      )}
    </main>
  );
}
