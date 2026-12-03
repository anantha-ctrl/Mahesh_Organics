import { useEffect, useState, useCallback, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, Heart, User, Menu, X, LayoutDashboard, LogOut, ChevronDown, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import api from '../api/client';
import { money } from '../utils/currency';
import Logo from './Logo';
import TopBar from './TopBar';

/*
 * Storefront header — cream bar, logo left, centred text links, icon row right.
 * Always rendered in the light "cream" look (independent of dark mode).
 * `overlay` = fixed on top of the page (used by the landing hero).
 */
const CREAM = 'bg-[#FBF6EC]';
const GREEN = 'text-[#0F4A2A]';

export default function Navbar({ overlay = false }) {
  const { user, logout, isAdmin } = useAuth();
  const { count } = useCart();
  const { count: wishCount } = useWishlist();
  const navigate = useNavigate();

  const [cats, setCats] = useState([]);
  const [openMenu, setOpenMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [acc, setAcc] = useState(false);
  const accRef = useRef(null);
  const searchRef = useRef(null);
  const [q, setQ] = useState('');
  const [suggestions, setSuggestions] = useState([]);

  const loadCategories = useCallback(() => {
    api.get('/api/categories', { params: { _t: Date.now() } })
      .then((r) => setCats(r.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadCategories();
    window.addEventListener('focus', loadCategories);
    window.addEventListener('categories-updated', loadCategories);
    let bc;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('mahesh_organics_realtime');
        bc.onmessage = (e) => { if (e.data === 'categories-updated') loadCategories(); };
      } catch (_) {}
    }
    const timer = setInterval(() => { if (!document.hidden) loadCategories(); }, 60000);
    return () => {
      window.removeEventListener('focus', loadCategories);
      window.removeEventListener('categories-updated', loadCategories);
      if (bc) bc.close();
      clearInterval(timer);
    };
  }, [loadCategories]);

  // Debounced autocomplete
  useEffect(() => {
    if (q.trim().length < 2) { setSuggestions([]); return; }
    const t = setTimeout(() => {
      api.get(`/api/products?search=${encodeURIComponent(q)}&per_page=6`)
        .then((r) => setSuggestions(r.data.data.products || []))
        .catch(() => setSuggestions([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  // Close account dropdown on outside click; Esc closes search.
  useEffect(() => {
    const onClick = (e) => { if (accRef.current && !accRef.current.contains(e.target)) setAcc(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setSearchOpen(false); setAcc(false); } };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onClick); document.removeEventListener('keydown', onKey); };
  }, []);

  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);
  useEffect(() => { document.body.style.overflow = openMenu ? 'hidden' : ''; }, [openMenu]);

  const closeAll = () => { setOpenMenu(false); setSearchOpen(false); setSuggestions([]); setQ(''); };

  const submitSearch = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    const term = q;
    closeAll();
    navigate(`/shop?search=${encodeURIComponent(term)}`);
  };

  const goToProduct = (slug) => { closeAll(); navigate(`/product/${slug}`); };

  const links = [
    { label: 'Collections', to: '/shop' },
    ...cats.map((c) => ({ label: c.name, to: `/category/${c.slug}` })),
  ];

  const linkCls = ({ isActive }) =>
    `relative whitespace-nowrap py-2 text-[15px] font-medium xl:text-[16px] 2xl:text-[17px] ${GREEN} transition-colors hover:text-[#093A1F] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-[#0F4A2A] after:transition-transform after:duration-300 after:ease-out hover:after:scale-x-100 focus-visible:after:scale-x-100 ${isActive ? 'after:scale-x-100' : 'after:scale-x-0'}`;

  const iconBtn = `relative rounded-full p-2.5 ${GREEN} transition hover:bg-[#0F4A2A]/10`;

  return (
    <header className={`${overlay ? 'fixed inset-x-0 top-0' : 'sticky top-0'} z-50`}>
      <TopBar />


      <nav className={`${CREAM} border-b border-[#9C968C]/30`}>
        <div className="mx-auto grid max-w-[1640px] grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 sm:px-6 lg:grid-cols-[auto_1fr_auto] lg:gap-6 lg:px-8 xl:grid-cols-[1fr_auto_1fr] xl:px-16 2xl:px-32">
          {/* Logo */}
          <Link to="/" aria-label="Home" className="flex shrink-0 items-center justify-self-start">
            <Logo className="h-11 sm:h-14" />
          </Link>

          {/* Centre links (desktop) */}
          <ul className="hidden items-center justify-center gap-6 justify-self-center lg:flex xl:gap-9 2xl:gap-11">
            {links.map((l) => (
              <li key={l.to}><NavLink to={l.to} end className={linkCls}>{l.label}</NavLink></li>
            ))}
          </ul>

          {/* Icons */}
          <div className="flex items-center gap-1 justify-self-end sm:gap-2 xl:gap-4">
            <button onClick={() => setSearchOpen((o) => !o)} className={iconBtn} aria-label="Search">
              {searchOpen ? <X size={22} strokeWidth={1.8} /> : <Search size={22} strokeWidth={1.8} />}
            </button>
            <Link to="/wishlist" className={`${iconBtn} hidden sm:block`} aria-label="Wishlist">
              <Heart size={22} strokeWidth={1.8} />
              {wishCount > 0 && <Badge>{wishCount}</Badge>}
            </Link>
            <Link to="/cart" className={iconBtn} aria-label="Cart">
              <ShoppingBag size={22} strokeWidth={1.8} />
              {count > 0 && <Badge>{count}</Badge>}
            </Link>

            {/* Account dropdown */}
            <div className="relative hidden sm:block" ref={accRef}>
              <button onClick={() => setAcc((o) => !o)} aria-label="Account" aria-expanded={acc}
                className={`flex items-center gap-1 rounded-full p-2.5 ${GREEN} transition hover:bg-[#0F4A2A]/10`}>
                <User size={22} strokeWidth={1.8} />
                <ChevronDown size={15} className={`transition ${acc ? 'rotate-180' : ''}`} />
              </button>
              {acc && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-[#9C968C]/30 bg-[#FBF6EC] p-1.5 text-sm text-[#0F4A2A] shadow-xl">
                  {user ? (
                    <>
                      <div className="border-b border-[#9C968C]/30 px-3 py-2">
                        <p className="truncate font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-gray-500">{user.email}</p>
                      </div>
                      <AccLink to="/profile" icon={User} close={() => setAcc(false)}>My Profile</AccLink>
                      <AccLink to="/orders" icon={Package} close={() => setAcc(false)}>My Orders</AccLink>

                      {isAdmin && <AccLink to="/admin" icon={LayoutDashboard} close={() => setAcc(false)}>Admin Panel</AccLink>}
                    </>
                  ) : (
                    <>
                      <AccLink to="/login" icon={User} close={() => setAcc(false)}>Sign in</AccLink>
                      <AccLink to="/register" icon={User} close={() => setAcc(false)}>Create account</AccLink>
                    </>
                  )}

                  {user && (
                    <button onClick={() => { setAcc(false); logout(); navigate('/'); }}
                      className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-rose-600 transition hover:bg-rose-500/10">
                      <LogOut size={16} /> Logout
                    </button>
                  )}
                </div>
              )}
            </div>

            <button onClick={() => setOpenMenu(true)} className={`${iconBtn} lg:hidden`} aria-label="Menu">
              <Menu size={22} strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {/* Search panel */}
        {searchOpen && (
          <div className="border-t border-[#9C968C]/30 px-4 py-4 sm:px-8">
            <form onSubmit={submitSearch} className="relative mx-auto max-w-2xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0F4A2A]/50" size={18} />
              <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search oils…"
                className="w-full rounded-full border border-[#9C968C]/40 bg-[#FBF6EC] py-3 pl-11 pr-4 text-sm text-[#2B2B2B] outline-none placeholder:text-[#9C968C] focus:border-[#3F8F5B]" />
              {suggestions.length > 0 && (
                <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-[#9C968C]/30 bg-[#FBF6EC] p-2 shadow-xl">
                  {suggestions.map((p) => (
                    <button type="button" key={p.id} onClick={() => goToProduct(p.slug)}
                      className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-[#0F4A2A] hover:bg-[#3F8F5B]/15">
                      <img src={p.image} alt="" loading="lazy" className="h-12 w-10 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-gray-500">{p.brand}</p>
                      </div>
                      <span translate="no" className="text-sm font-semibold">{money(p.price)}</span>
                    </button>
                  ))}
                  <button type="submit" className="mt-1 w-full rounded-xl p-2 text-center text-sm font-medium text-[#0F4A2A] hover:bg-[#3F8F5B]/15">
                    See all results for “{q}”
                  </button>
                </div>
              )}
            </form>
          </div>
        )}
      </nav>

      {/* Mobile drawer */}
      {openMenu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpenMenu(false)} />
          <div className={`absolute right-0 top-0 flex h-full w-[82%] max-w-xs flex-col overflow-y-auto ${CREAM} p-6 ${GREEN}`}>
            <div className="mb-6 flex items-center justify-between">
              <Logo className="h-11" />
              <button onClick={() => setOpenMenu(false)} aria-label="Close menu"><X /></button>
            </div>

            <ul className="space-y-1">
              {links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} onClick={() => setOpenMenu(false)}
                    className="block border-b border-[#9C968C]/30 py-3 text-lg font-medium">{l.label}</Link>
                </li>
              ))}
            </ul>

            <div className="mt-6">
              {user ? (
                <>
                  <p className="mb-1 text-xs uppercase tracking-widest opacity-60">Hi, {user.name.split(' ')[0]}</p>
                  <ul className="space-y-1">
                    <DrawerLink to="/profile" close={() => setOpenMenu(false)}>My Profile</DrawerLink>
                    <DrawerLink to="/orders" close={() => setOpenMenu(false)}>My Orders</DrawerLink>

                    <DrawerLink to="/wishlist" close={() => setOpenMenu(false)}>Wishlist</DrawerLink>
                    {isAdmin && <DrawerLink to="/admin" close={() => setOpenMenu(false)}>Admin Dashboard</DrawerLink>}
                  </ul>
                  <button onClick={() => { logout(); setOpenMenu(false); }}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-rose-600 hover:bg-rose-500/10">
                    <LogOut size={16} /> Logout
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link to="/login" onClick={() => setOpenMenu(false)}
                    className="rounded-full bg-[#E7AE45] py-3 text-center text-sm font-bold text-[#0F4A2A] hover:bg-[#0F4A2A] hover:text-[#FBF6EC]">Login</Link>
                  <Link to="/register" onClick={() => setOpenMenu(false)}
                    className="rounded-full border border-[#3F8F5B]/50 py-3 text-center text-sm font-semibold text-[#0F4A2A] hover:bg-[#3F8F5B]/10">Create Account</Link>
                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </header>
  );
}

const Badge = ({ children }) => (
  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B07418] px-1 text-[10px] font-bold text-white">
    {children}
  </span>
);

const AccLink = ({ to, icon: Icon, close, children }) => (
  <Link to={to} onClick={close} className="mt-0.5 flex items-center gap-2.5 rounded-lg px-3 py-2 transition hover:bg-[#3F8F5B]/15">
    <Icon size={16} /> {children}
  </Link>
);

const DrawerLink = ({ to, close, children }) => (
  <li><Link to={to} onClick={close} className="block rounded-lg px-2 py-2 hover:bg-[#3F8F5B]/15">{children}</Link></li>
);
