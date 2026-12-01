import { useState, useEffect, useRef } from 'react';
import {
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  Home,
  ShieldCheck,
  Wrench,
  PhoneCall,
  AlertCircle,
  CheckCheck,
  Building2,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function Layout({
  children,
  title,
  subtitle,
  navItems = [],
  activeNav,
  onNavChange,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search site, client, city...',
  headerAction,
  headerIllustration,
}) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [mobileOpen, setMobileOpen] = useState(false);

  // Notifications state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [readIds, setReadIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('read_notif_ids') || '[]');
    } catch {
      return [];
    }
  });
  const notifRef = useRef(null);

  const fetchNotifications = async () => {
    setNotifLoading(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data || []);
    } catch {
      // ignore silently if offline
    } finally {
      setNotifLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 10000);
    return () => clearInterval(timer);
  }, []);

  // When user opens Chat Board, mark chat notifications as read
  useEffect(() => {
    if (activeNav === 'chat' && notifications.length > 0) {
      const chatIds = notifications.filter((n) => n.type === 'chat_message').map((n) => n.id);
      if (chatIds.some((id) => !readIds.includes(id))) {
        const next = Array.from(new Set([...readIds, ...chatIds]));
        setReadIds(next);
        localStorage.setItem('read_notif_ids', JSON.stringify(next));
      }
    }
  }, [activeNav, notifications, readIds]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    localStorage.setItem('read_notif_ids', JSON.stringify(allIds));
  };

  const handleNotifClick = (n) => {
    if (!readIds.includes(n.id)) {
      const next = [...readIds, n.id];
      setReadIds(next);
      localStorage.setItem('read_notif_ids', JSON.stringify(next));
    }
    if (n.targetView && onNavChange) {
      onNavChange(n.targetView);
    }
    setNotifOpen(false);
  };

  const formatNotifTime = (t) =>
    t
      ? new Date(t).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

  const initials = (user?.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80 text-slate-700">
      {/* Brand */}
      <div className="relative px-4 pt-5 pb-4 flex items-center justify-center border-b border-slate-100">
        <img
          src="/lumos-logo.png"
          alt="LUMOS Building Automation Pvt. Ltd."
          className="h-9 w-auto max-w-[180px] mx-auto object-contain"
        />
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden absolute right-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.key;
          return (
            <button
              key={item.key}
              onClick={() => {
                onNavChange?.(item.key);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] text-white shadow-md shadow-blue-950/25'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                    active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Subtle Architectural Smart-Home Card at Bottom */}
      <div className="px-4 pb-3">
        <div className="rounded-2xl bg-gradient-to-br from-slate-50 via-blue-50/50 to-slate-100 border border-slate-200/70 p-3.5 text-center">
          <div className="w-9 h-9 mx-auto rounded-xl bg-white shadow-xs border border-slate-100 flex items-center justify-center text-[#1e3a8a] mb-2">
            {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <Wrench className="w-4 h-4" />}
          </div>
          <p className="text-xs font-bold text-slate-800 truncate">{user?.name}</p>
          <p className="text-[11px] text-slate-500 truncate">
            {isAdmin ? 'Admin Command' : user?.designation || 'Field Engineer'}
          </p>
        </div>
      </div>

      {/* Sign Out Button */}
      <div className="p-4 pt-1">
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 hover:text-red-600 bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 py-2.5 rounded-xl transition-colors shadow-xs"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f7fb] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-60 max-w-[80vw] h-full z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 bg-[#f4f7fb]/90 backdrop-blur-md border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 max-w-md">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              {onSearchChange ? (
                <div className="relative w-full min-w-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchValue}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-1.5 sm:py-2 text-xs sm:text-sm bg-white border border-slate-200/90 rounded-full shadow-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              ) : (
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">
                  SmartView Portal
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {headerAction}

              {/* Notification Bell + Dropdown */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    const next = !notifOpen;
                    setNotifOpen(next);
                    if (next) fetchNotifications();
                  }}
                  className="relative p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
                        <p className="text-[11px] text-slate-500">
                          {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
                        </p>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:text-sky-700"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                      {notifLoading && notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          Loading notifications...
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.map((n) => {
                          const isUnread = !readIds.includes(n.id);
                          const iconConfig =
                            n.isOverdueReminder
                              ? { icon: AlertCircle, cls: 'bg-amber-100 text-amber-700' }
                              : n.type === 'chat_message'
                              ? { icon: MessageSquare, cls: 'bg-[#0f294a]/10 text-[#0f294a]' }
                              : n.type === 'client_followup'
                              ? { icon: PhoneCall, cls: 'bg-sky-100 text-sky-600' }
                              : n.type === 'pending_alert'
                              ? { icon: AlertCircle, cls: 'bg-amber-100 text-amber-600' }
                              : { icon: Building2, cls: 'bg-teal-100 text-teal-600' };
                          const NIcon = iconConfig.icon;
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => handleNotifClick(n)}
                              className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-sky-50/40 transition-colors ${
                                isUnread ? 'bg-sky-50/20' : ''
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${iconConfig.cls}`}
                              >
                                <NIcon className="w-4 h-4" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-semibold text-slate-900 line-clamp-1">
                                    {n.title}
                                  </p>
                                  {isUnread && (
                                    <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0 mt-1" />
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                                  {n.message}
                                </p>
                                <p className="text-[10px] text-slate-400 mt-1">
                                  {formatNotifTime(n.time)}
                                </p>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-full pl-1.5 pr-3 py-1 shadow-xs">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#0f294a] to-[#1e3a8a] text-white text-xs font-bold flex items-center justify-center">
                  {initials}
                </div>
                <span className="hidden sm:inline text-xs font-semibold text-slate-700">
                  {user?.name?.split(' ')[0]}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Page Title Banner */}
        <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-2 flex items-center justify-between gap-4">
          <div className="border-l-4 border-[#1e3a8a] pl-3 sm:pl-3.5 min-w-0">
            {title && (
              <h1 className="text-lg sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                {title}
              </h1>
            )}
            {subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {headerIllustration}
        </div>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-5">
          {notifications.some((n) => n.type === 'chat_message' && n.isDirect && !readIds.includes(n.id)) &&
            activeNav !== 'chat' && (
              <div
                onClick={() => {
                  const firstDirect = notifications.find(
                    (n) => n.type === 'chat_message' && n.isDirect && !readIds.includes(n.id)
                  );
                  if (firstDirect) handleNotifClick(firstDirect);
                }}
                className="mb-4 cursor-pointer bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] text-white rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-md flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3 hover:opacity-95 transition-opacity"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">
                      {
                        notifications.find(
                          (n) => n.type === 'chat_message' && n.isDirect && !readIds.includes(n.id)
                        )?.title
                      }
                    </p>
                    <p className="text-[11px] text-blue-100 truncate">
                      {
                        notifications.find(
                          (n) => n.type === 'chat_message' && n.isDirect && !readIds.includes(n.id)
                        )?.message
                      }
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold bg-white/20 px-3 py-1 rounded-full shrink-0">
                  Open Chat →
                </span>
              </div>
            )}
          {children}
        </main>
      </div>
    </div>
  );
}
