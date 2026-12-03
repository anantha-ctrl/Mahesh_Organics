import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Package, Tags, ShoppingCart, Users, Ticket, Boxes, BarChart3,
  Image as ImageIcon, Star, Undo2, Mail, LogOut, Menu, X,
  User, Settings, KeyRound, ChevronDown, FileText,
  PanelLeftClose, PanelLeft, Search, Store,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';
import Logo from '../components/Logo';

// Grouped navigation sections
const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [
      ['/admin', LayoutDashboard, 'Dashboard', true],
    ],
  },
  {
    label: 'STORE',
    items: [
      ['/admin/products', Package, 'Products'],
      ['/admin/categories', Tags, 'Categories'],
      ['/admin/inventory', Boxes, 'Inventory'],
      ['/admin/banners', ImageIcon, 'Banners'],
    ],
  },
  {
    label: 'SALES',
    items: [
      ['/admin/orders', ShoppingCart, 'Orders'],

      ['/admin/invoices', FileText, 'Invoices'],
      ['/admin/returns', Undo2, 'Returns'],
      ['/admin/coupons', Ticket, 'Coupons'],
    ],
  },
  {
    label: 'CUSTOMERS',
    items: [
      ['/admin/customers', Users, 'Customers'],
      ['/admin/reviews', Star, 'Reviews'],
      ['/admin/messages', Mail, 'Messages'],
    ],
  },
  {
    label: 'MANAGEMENT',
    items: [
      ['/admin/reports', BarChart3, 'Reports'],
      ['/admin/settings', Settings, 'Settings'],
    ],
  },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const handleLogout = () => { logout(); navigate('/'); };

  // Close account dropdown on outside click
  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Keyboard shortcut: Ctrl+K / Cmd+K to open search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
        setSearchQuery('');
      }
      if (e.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Search: flatten all nav items for filtering
  const allNavItems = NAV_GROUPS.flatMap((g) => g.items.map(([to, , label]) => ({ to, label })));
  const filteredItems = searchQuery.trim()
    ? allNavItems.filter((n) => n.label.toLowerCase().includes(searchQuery.toLowerCase()))
    : [];

  // Get breadcrumb from current path
  const currentItem = allNavItems.find((n) => {
    if (n.to === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(n.to);
  });
  const breadcrumb = currentItem?.label || 'Dashboard';

  const ACCOUNT_LINKS = [
    ['/profile?tab=profile', User, 'Profile'],
    ['/admin/settings', Settings, 'Settings'],
    ['/profile?tab=password', KeyRound, 'Change Password'],
  ];

  const Sidebar = (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <Link to="/admin" className={`flex items-center border-b border-white/10 py-5 ${collapsed ? 'justify-center px-2' : 'gap-2 px-6'}`}>
        {collapsed
          ? <img src="/favicon.svg" alt="Mahesh Organics" className="h-10 w-10 min-w-[40px]" />
          : (
            <span className="flex flex-col">
              <Logo white className="h-10" />
              <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#E7AE45]">Admin Panel</span>
            </span>
          )}
      </Link>

      {/* Nav groups */}
      <nav className={`sidebar-scroll flex-1 space-y-1 overflow-y-auto py-3 ${collapsed ? 'px-2' : 'px-3'}`}>
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className={collapsed ? 'mb-1' : 'mb-2'}>
            {!collapsed && (
              <p className="mb-1.5 mt-4 px-4 text-[10px] font-bold uppercase tracking-[0.2em] text-white/45 first:mt-0">
                {group.label}
              </p>
            )}
            {collapsed && <div className="my-2 mx-2 border-t border-white/15" />}
            {group.items.map(([to, Icon, label, end]) => (
              <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'nav-accent-active bg-white/[0.14] font-semibold text-white'
                      : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
                  } ${collapsed ? 'justify-center p-2.5' : 'gap-3 px-4 py-2.5'}`
                }
                title={collapsed ? label : undefined}
              >
                <Icon size={collapsed ? 22 : 18} className="shrink-0" />
                {!collapsed && label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className={`border-t border-white/10 ${collapsed ? 'p-2' : 'p-3'}`}>
        {!collapsed && (
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-white/[0.06] px-3 py-2.5">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E7AE45] font-bold text-[#0F4A2A]">{user?.name?.[0] || 'A'}</span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-white">{user?.name}</span>
              <span className="block truncate text-xs text-white/55">{user?.email}</span>
            </span>
          </div>
        )}
        <div className={collapsed ? 'space-y-1' : 'grid grid-cols-2 gap-2'}>
          <Link to="/" title={collapsed ? 'View Store' : undefined}
            className={`flex items-center justify-center gap-2 rounded-xl text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white ${collapsed ? 'p-2.5' : 'border border-white/15 px-3 py-2'}`}>
            <Store size={collapsed ? 20 : 15} /> {!collapsed && 'Store'}
          </Link>
          <button onClick={handleLogout} title={collapsed ? 'Logout' : undefined}
            className={`flex w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-rose-200 transition hover:bg-rose-500/20 hover:text-white ${collapsed ? 'p-2.5' : 'border border-white/15 px-3 py-2'}`}>
            <LogOut size={collapsed ? 20 : 15} /> {!collapsed && 'Logout'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="admin-shell flex min-h-screen bg-[#F4ECDD] text-ink">
      {/* Desktop sidebar */}
      <aside className={`sticky top-0 hidden h-screen shrink-0 self-start overflow-hidden bg-[#0F4A2A] bg-kolam-soft text-white transition-all duration-300 lg:block ${collapsed ? 'w-20' : 'w-64'}`}>
        {Sidebar}
      </aside>

      {/* Mobile sidebar overlay */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-[#0F4A2A] bg-kolam-soft text-white shadow-2xl">
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-5 z-10 rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"><X size={20} /></button>
            {Sidebar}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-30 flex items-center gap-3 border-b border-black/5 px-4 py-3 dark:border-white/10 lg:px-8">
          {/* Mobile menu button */}
          <button className="-ml-1 p-1 lg:hidden" onClick={() => setOpen(true)} aria-label="menu"><Menu /></button>

          {/* Mobile logo */}
          <Link to="/admin" className="lg:hidden">
            <Logo className="h-9" />
          </Link>

          {/* Desktop: collapse toggle + breadcrumb */}
          <button onClick={() => setCollapsed((c) => !c)} className="hidden rounded-lg p-1.5 text-gray-400 transition hover:bg-gold/10 hover:text-gold lg:block" title="Toggle sidebar">
            {collapsed ? <PanelLeft size={20} /> : <PanelLeftClose size={20} />}
          </button>
          <div className="hidden items-center gap-2 lg:flex">
            <span className="text-sm text-gray-400">Admin</span>
            <span className="text-gray-300">/</span>
            <span className="text-sm font-semibold">{breadcrumb}</span>
          </div>

          {/* Right side actions */}
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            {/* Search */}
            <div className="relative" ref={searchRef}>
              <button onClick={() => { setSearchOpen((o) => !o); setSearchQuery(''); }}
                className="hidden items-center gap-2 rounded-xl border border-black/10 px-3 py-1.5 text-sm text-gray-400 transition hover:border-gold/30 hover:text-gold dark:border-white/10 sm:flex">
                <Search size={15} />
                <span className="hidden md:inline">Search...</span>
                <kbd className="ml-2 hidden rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-semibold text-gray-400 dark:bg-white/10 md:inline">⌘K</kbd>
              </button>
              {/* Mobile search icon */}
              <button onClick={() => { setSearchOpen((o) => !o); setSearchQuery(''); }}
                className="rounded-full p-2 hover:bg-gold/10 sm:hidden" aria-label="search">
                <Search size={18} />
              </button>

              {searchOpen && (
                <div className="fixed inset-x-3 top-16 z-[70] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
                  <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-glass dark:border-white/10 dark:bg-ink-soft">
                    <div className="flex items-center gap-2 border-b border-black/5 px-4 py-3 dark:border-white/10">
                      <Search size={16} className="text-gray-400" />
                      <input
                        type="text" autoFocus value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search pages..."
                        className="flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
                      />
                      <kbd className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] text-gray-400 dark:bg-white/10">ESC</kbd>
                    </div>
                    {searchQuery.trim() && (
                      <div className="max-h-64 overflow-y-auto p-2">
                        {filteredItems.length === 0 ? (
                          <p className="px-3 py-4 text-center text-sm text-gray-400">No results found</p>
                        ) : (
                          filteredItems.map((item) => (
                            <Link key={item.to} to={item.to}
                              onClick={() => setSearchOpen(false)}
                              className="block rounded-xl px-3 py-2 text-sm transition hover:bg-gold/10">
                              {item.label}
                            </Link>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link to="/" className="hidden rounded-full px-3 py-1.5 text-sm text-gray-500 transition hover:text-gold dark:text-gray-400 sm:inline-flex">
              View Store
            </Link>
            <NotificationBell />

            <div className="relative pl-1" ref={menuRef}>
              <button onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition hover:bg-gold/10">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gold to-gold-dark font-bold text-ink">
                    {user?.name?.[0]}
                  </div>
                )}
                <span className="hidden text-sm font-medium sm:block">{user?.name}</span>
                <ChevronDown size={16} className={`hidden text-gray-400 transition sm:block ${menuOpen ? 'rotate-180' : ''}`} />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-black/10 bg-white p-1.5 text-sm text-[#1F2A1F] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.25)]">
                  <div className="border-b border-black/5 px-3 py-2 dark:border-white/10">
                    <p className="font-semibold">{user?.name}</p>
                    <p className="truncate text-xs text-gray-400">{user?.email}</p>
                  </div>
                  {ACCOUNT_LINKS.map(([to, Icon, label]) => (
                    <Link key={label} to={to} onClick={() => setMenuOpen(false)}
                      className="mt-0.5 flex items-center gap-2.5 rounded-lg px-3 py-2 transition hover:bg-gold/10">
                      <Icon size={16} className="text-gray-400" /> {label}
                    </Link>
                  ))}
                  <button onClick={() => { setMenuOpen(false); handleLogout(); }}
                    className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-rose-500 transition hover:bg-rose-500/10">
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
