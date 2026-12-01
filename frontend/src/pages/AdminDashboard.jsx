import { useEffect, useState, useCallback } from 'react';
import {
  Building2,
  Hammer,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  Eye,
  Trash2,
  ClipboardList,
  Users,
  UserPlus,
  PhoneCall,
  CalendarDays,
  Sparkles,
  Rocket,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  X,
  MapPin,
  Phone,
  User,
  Briefcase,
  RotateCcw,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import SiteThumbnail from '../components/SiteThumbnail';
import SiteDetailModal from '../components/SiteDetailModal';
import AddSiteModal from '../components/AddSiteModal';
import ChatBoard from '../components/ChatBoard';
import ChatRemindersCard from '../components/ChatRemindersCard';

const STATUS_COLORS = {
  working: { bar: 'bg-blue-600' },
  upcoming: { bar: 'bg-violet-600' },
  pending: { bar: 'bg-amber-500' },
  completed: { bar: 'bg-emerald-600' },
};

const INTERACTION_BADGES = {
  call: { label: 'Phone Call', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  meeting: { label: 'Meeting', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  demo: { label: 'Live Demo', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  quotation: { label: 'Quotation', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
};

const STAGE_BADGES = {
  lead: { label: 'New Lead', cls: 'bg-slate-100 text-slate-700' },
  in_discussion: { label: 'In Discussion', cls: 'bg-blue-100 text-blue-700' },
  meeting_scheduled: { label: 'Meeting Scheduled', cls: 'bg-violet-100 text-violet-700' },
  quotation_sent: { label: 'Quotation Sent', cls: 'bg-amber-100 text-amber-800' },
  won: { label: 'Project Won', cls: 'bg-emerald-100 text-emerald-800' },
  lost: { label: 'Lost', cls: 'bg-red-100 text-red-700' },
};

const PAGE_SIZE = 5;

export default function AdminDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState({
    total: 0,
    working: 0,
    upcoming: 0,
    completed: 0,
    pending: 0,
    totalFollowUps: 0,
    recycleCount: 0,
  });
  const [clientSummary, setClientSummary] = useState({
    total: 0,
    calls: 0,
    meetings: 0,
    won: 0,
    pipelineValue: 0,
  });

  const [sites, setSites] = useState([]);
  const [deletedSites, setDeletedSites] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [clientFollowUps, setClientFollowUps] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [users, setUsers] = useState([]);

  const [activeView, setActiveView] = useState('sites'); // 'dashboard' | 'sites' | 'clients' | 'followups' | 'team'
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [clientTypeFilter, setClientTypeFilter] = useState('all');
  const [clientMeetingWithFilter, setClientMeetingWithFilter] = useState('all');
  const [clientStageFilter, setClientStageFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [convertingId, setConvertingId] = useState(null);

  const [selectedSiteId, setSelectedSiteId] = useState(null);
  const [selectedClientItem, setSelectedClientItem] = useState(null);
  const [selectedTeamMember, setSelectedTeamMember] = useState(null);
  const [showAddSite, setShowAddSite] = useState(false);

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    designation: 'Site Engineer',
    department: 'Technical Team',
    role: 'user',
  });
  const [userMsg, setUserMsg] = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, sitesRes, deletedRes, fuRes, usersRes, cSumRes, cListRes, chatRes] = await Promise.all([
        api.get('/sites/summary'),
        api.get('/sites', { params: { status: statusFilter, search: search || undefined } }),
        api.get('/sites', { params: { deleted: 'true', search: search || undefined } }),
        api.get('/followups'),
        api.get('/users'),
        api.get('/client-followups/summary'),
        api.get('/client-followups', {
          params: {
            interactionType: clientTypeFilter,
            meetingWith: clientMeetingWithFilter,
            stage: clientStageFilter,
            search: search || undefined,
          },
        }),
        api.get('/chat'),
      ]);
      setSummary(sumRes.data);
      setSites(sitesRes.data);
      setDeletedSites(deletedRes.data);
      setFollowUps(fuRes.data);
      setUsers(usersRes.data);
      setClientSummary(cSumRes.data);
      setClientFollowUps(cListRes.data);
      const msgs = chatRes.data || [];
      setChatMessages(msgs);
      const lastSeen = Number(localStorage.getItem(`chat_last_seen_${user?._id}`) || 0);
      const unread = msgs.filter(
        (m) => m.sender?._id !== user?._id && new Date(m.createdAt).getTime() > lastSeen
      ).length;
      setUnreadChatCount(activeView === 'chat' ? 0 : unread);
      setPage(1);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, clientTypeFilter, clientMeetingWithFilter, clientStageFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (activeView === 'chat' && user?._id) {
      localStorage.setItem(`chat_last_seen_${user._id}`, String(Date.now()));
      setUnreadChatCount(0);
    }
  }, [activeView, user?._id]);

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await api.get('/chat');
        const msgs = res.data || [];
        setChatMessages(msgs);
        if (activeView === 'chat') return;
        const lastSeen = Number(localStorage.getItem(`chat_last_seen_${user?._id}`) || 0);
        const unread = msgs.filter(
          (m) => m.sender?._id !== user?._id && new Date(m.createdAt).getTime() > lastSeen
        ).length;
        setUnreadChatCount(unread);
      } catch {
        // ignore background poll errors
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [activeView, user?._id]);

  const handleCompleteReminder = async (msgId) => {
    try {
      const res = await api.patch(`/chat/${msgId}/complete`);
      setChatMessages((prev) => prev.map((m) => (m._id === msgId ? res.data : m)));
    } catch {
      // ignore error
    }
  };

  const handleDeleteSite = async (id, name) => {
    if (!window.confirm(`Move "${name}" to Recycle Bin? You can restore it anytime.`)) return;
    await api.delete(`/sites/${id}`);
    fetchAll();
  };

  const handleRestoreSite = async (id) => {
    await api.post(`/sites/${id}/restore`);
    fetchAll();
  };

  const handlePermanentDeleteSite = async (id, name) => {
    if (!window.confirm(`Permanently delete "${name}"? This cannot be undone.`)) return;
    await api.delete(`/sites/${id}/permanent`);
    fetchAll();
  };

  const handleConvertToProject = async (item) => {
    if (
      !window.confirm(
        `Convert "${item.clientName}" (${item.projectRequirement}) into an active Home Automation Site?`
      )
    ) {
      return;
    }
    setConvertingId(item._id);
    try {
      await api.post(`/client-followups/${item._id}/convert`, {});
      await fetchAll();
    } finally {
      setConvertingId(null);
    }
  };

  const handleUpdateClientStage = async (id, stage) => {
    await api.patch(`/client-followups/${id}`, { stage });
    fetchAll();
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setUserMsg('');
    try {
      await api.post('/users', newUser);
      setNewUser({
        name: '',
        email: '',
        password: '',
        phone: '',
        designation: 'Site Engineer',
        department: 'Technical Team',
        role: 'user',
      });
      setUserMsg('Team member added successfully!');
      fetchAll();
    } catch (err) {
      setUserMsg(err.response?.data?.message || 'Failed to add user');
    }
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  const formatCurrency = (val) =>
    val ? `₹${Number(val).toLocaleString('en-IN')}` : '—';

  const totalPages = Math.max(1, Math.ceil(sites.length / PAGE_SIZE));
  const pagedSites = sites.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const startIdx = sites.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(page * PAGE_SIZE, sites.length);

  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'sites', label: 'Site Reports', icon: Building2, badge: summary.total },
    { key: 'clients', label: 'Calls & Meetings', icon: PhoneCall, badge: clientSummary.total },
    { key: 'followups', label: 'Site Work Feed', icon: ClipboardList, badge: followUps.length },
    {
      key: 'chat',
      label: 'Chat Board',
      icon: MessageSquare,
      badge: unreadChatCount > 0 ? unreadChatCount : undefined,
    },
    { key: 'team', label: 'Team Members', icon: Users, badge: users.length },
    { key: 'recycle', label: 'Recycle Bin', icon: Trash2, badge: summary.recycleCount || 0 },
  ];

  const kpiCards = [
    {
      key: 'all',
      title: 'All Sites',
      count: summary.total,
      icon: Building2,
      iconBg: 'bg-[#0f294a]/10 text-[#0f294a]',
      barColor: 'bg-[#0f294a]',
      dotColor: 'bg-[#0f294a]',
      ring: 'ring-[#1e3a8a] bg-slate-50/70',
    },
    {
      key: 'working',
      title: 'Working Sites',
      count: summary.working,
      icon: Hammer,
      iconBg: 'bg-[#0f294a]/10 text-[#0f294a]',
      barColor: 'bg-[#0f294a]',
      dotColor: 'bg-[#0f294a]',
      ring: 'ring-[#1e3a8a] bg-slate-50/70',
    },
    {
      key: 'upcoming',
      title: 'Upcoming Sites',
      count: summary.upcoming,
      icon: CalendarClock,
      iconBg: 'bg-[#0f294a]/10 text-[#0f294a]',
      barColor: 'bg-[#0f294a]',
      dotColor: 'bg-[#0f294a]',
      ring: 'ring-[#1e3a8a] bg-slate-50/70',
    },
    {
      key: 'pending',
      title: 'Pending Sites',
      count: summary.pending,
      icon: Clock,
      iconBg: 'bg-[#0f294a]/10 text-[#0f294a]',
      barColor: 'bg-[#0f294a]',
      dotColor: 'bg-[#0f294a]',
      ring: 'ring-[#1e3a8a] bg-slate-50/70',
    },
    {
      key: 'completed',
      title: 'Completed Sites',
      count: summary.completed,
      icon: CheckCircle2,
      iconBg: 'bg-[#0f294a]/10 text-[#0f294a]',
      barColor: 'bg-[#0f294a]',
      dotColor: 'bg-[#0f294a]',
      ring: 'ring-[#1e3a8a] bg-slate-50/70',
    },
  ];

  const viewTitles = {
    dashboard: {
      title: 'Executive Overview',
      subtitle: 'Live summary of all home automation sites, client calls, and team activity.',
    },
    sites: {
      title: 'Site Reports & Status',
      subtitle: 'Track progress of all sites and home automation projects.',
    },
    clients: {
      title: 'Calls & Meetings',
      subtitle: 'Track client calls, site meetings, demos, and convert won deals into live sites.',
    },
    followups: {
      title: 'Site Work Feed',
      subtitle: 'Live stream of all installation updates filled by field engineers.',
    },
    chat: {
      title: 'Team & Site Chat Board',
      subtitle: 'Communicate directly with all site users and share site photos.',
    },
    team: {
      title: 'Team Members',
      subtitle: 'Manage admin and field engineer accounts.',
    },
    recycle: {
      title: 'Recycle Bin',
      subtitle: 'Restore deleted projects back to Site Reports or permanently remove them.',
    },
  };

  return (
    <Layout
      title={viewTitles[activeView].title}
      subtitle={viewTitles[activeView].subtitle}
      navItems={navItems}
      activeNav={activeView}
      onNavChange={setActiveView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search site, client, city..."
      headerAction={
        <button
          onClick={() => setShowAddSite(true)}
          className="inline-flex items-center gap-1.5 bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] hover:opacity-95 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-full shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add New Site</span>
        </button>
      }
    >
      {activeView !== 'chat' && (
        <ChatRemindersCard
          chatMessages={chatMessages}
          currentUser={user}
          onOpenChat={() => setActiveView('chat')}
          onComplete={handleCompleteReminder}
        />
      )}

      {/* EXECUTIVE OVERVIEW OR SITE REPORTS */}
      {(activeView === 'sites' || activeView === 'dashboard') && (
        <div className="space-y-5">
          {/* 5 Color-Coded KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              const isSelected = statusFilter === card.key;
              return (
                <button
                  key={card.key}
                  onClick={() => setStatusFilter(card.key)}
                  className={`relative overflow-hidden text-left rounded-2xl transition-all duration-200 ${
                    isSelected
                      ? 'bg-gradient-to-br from-[#0f294a] to-[#1e3a8a] text-white shadow-lg shadow-blue-950/25 -translate-y-0.5'
                      : 'bg-white text-slate-900 shadow-xs hover:shadow-md hover:-translate-y-0.5'
                  }`}
                >
                  {!isSelected && <div className={`h-1 w-full ${card.barColor}`} />}
                  <div className="p-4 flex items-center gap-3.5">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isSelected ? 'bg-white/15 text-white' : card.iconBg
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isSelected ? 'bg-sky-300' : card.dotColor
                          }`}
                        />
                        <p
                          className={`text-xs font-semibold truncate ${
                            isSelected ? 'text-blue-100' : 'text-slate-600'
                          }`}
                        >
                          {card.title}
                        </p>
                      </div>
                      <p
                        className={`text-2xl font-bold leading-tight mt-0.5 ${
                          isSelected ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {card.count}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sites Table Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-100">
              {loading ? (
                <div className="py-12 text-center text-sm text-slate-500">Loading site reports...</div>
              ) : pagedSites.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No sites match the current filter.
                </div>
              ) : (
                pagedSites.map((site, idx) => (
                  <div
                    key={site._id}
                    onClick={() => setSelectedSiteId(site._id)}
                    className="p-4 space-y-3 active:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <SiteThumbnail seed={idx + (page - 1) * PAGE_SIZE} className="w-11 h-10 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 text-sm truncate">{site.siteName}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {site.clientName} {site.city ? `• ${site.city}` : ''}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={site.status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                        {site.systemType}
                      </span>
                      <span>
                        Assigned: <strong className="text-slate-800">{site.assignedTo?.name || 'Unassigned'}</strong>
                      </span>
                      <span className="text-slate-400">•</span>
                      <span>Next: {formatDate(site.nextFollowUpDate)}</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-[#0f294a] w-8">{site.progress}%</span>
                      <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] h-2 rounded-full"
                          style={{ width: `${site.progress}%` }}
                        />
                      </div>
                    </div>

                    {site.latestFollowUp && (
                      <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2 line-clamp-2">
                        <span className="font-semibold text-slate-800">
                          {site.latestFollowUp.submittedBy?.name}:
                        </span>{' '}
                        {site.latestFollowUp.workDone}
                      </p>
                    )}

                    <div
                      className="flex items-center justify-end gap-2 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => setSelectedSiteId(site._id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f294a] bg-[#0f294a]/5 hover:bg-[#0f294a] hover:text-white border border-[#0f294a]/20 px-3 py-1.5 rounded-full transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Details
                      </button>
                      <button
                        onClick={() => handleDeleteSite(site._id, site.siteName)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                        title="Delete Site"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold text-[#0f294a]/70 uppercase tracking-wider whitespace-nowrap">
                    <th className="py-3.5 px-5">Site &amp; Client</th>
                    <th className="py-3.5 px-4">Automation</th>
                    <th className="py-3.5 px-4">Assigned To</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Progress</th>
                    <th className="py-3.5 px-4">Latest Update</th>
                    <th className="py-3.5 px-4">Next Visit</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        Loading site reports...
                      </td>
                    </tr>
                  ) : pagedSites.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        No sites match the current filter.
                      </td>
                    </tr>
                  ) : (
                    pagedSites.map((site, idx) => (
                      <tr
                        key={site._id}
                        onClick={() => setSelectedSiteId(site._id)}
                        className="hover:bg-slate-50/90 transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <SiteThumbnail seed={idx + (page - 1) * PAGE_SIZE} className="w-11 h-10" />
                            <div className="min-w-0 max-w-[200px]">
                              <p className="font-semibold text-slate-900 text-sm truncate group-hover:text-[#0f294a] transition-colors">
                                {site.siteName}
                              </p>
                              <p className="text-xs text-slate-500 truncate mt-0.5">
                                {site.clientName} {site.city ? `• ${site.city}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-block text-xs font-medium text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                            {site.systemType}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {site.assignedTo ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                              <span className="w-2 h-2 rounded-full bg-[#0f294a]" />
                              {site.assignedTo.name}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusBadge status={site.status} />
                        </td>
                        <td className="py-3.5 px-4 min-w-[130px] whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs font-bold text-[#0f294a] w-8">
                              {site.progress}%
                            </span>
                            <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                              <div
                                className="bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] h-2 rounded-full transition-all"
                                style={{ width: `${site.progress}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-[210px]">
                          {site.latestFollowUp ? (
                            <div>
                              <p className="text-xs font-medium text-slate-700 truncate">
                                {site.latestFollowUp.workDone}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                by {site.latestFollowUp.submittedBy?.name}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">No follow-up yet</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-slate-600 whitespace-nowrap">
                          {formatDate(site.nextFollowUpDate)}
                        </td>
                        <td
                          className="py-3.5 px-5 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => setSelectedSiteId(site._id)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f294a] bg-[#0f294a]/5 hover:bg-[#0f294a] hover:text-white border border-[#0f294a]/20 px-3 py-1.5 rounded-full transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Details
                            </button>
                            <button
                              onClick={() => handleDeleteSite(site._id, site.siteName)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                              title="Delete Site"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-5 py-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/40 text-xs text-slate-500">
              <span>
                Showing {startIdx}–{endIdx} of {sites.length} sites
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-7 h-7 rounded-lg text-xs font-semibold transition-colors ${
                      p === page
                        ? 'bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: CLIENT CALLS, MEETINGS & GET PROJECT */}
      {activeView === 'clients' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setClientTypeFilter(clientTypeFilter === 'call' ? 'all' : 'call')}
              className={`relative overflow-hidden text-left rounded-2xl transition-all duration-200 ${
                clientTypeFilter === 'call'
                  ? 'bg-gradient-to-br from-[#0f294a] to-[#1e3a8a] text-white shadow-lg shadow-blue-950/25 -translate-y-0.5'
                  : 'bg-white text-slate-900 shadow-xs hover:shadow-md hover:-translate-y-0.5'
              }`}
            >
              {clientTypeFilter !== 'call' && <div className="h-1 w-full bg-[#0f294a]" />}
              <div className="p-4 flex items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    clientTypeFilter === 'call'
                      ? 'bg-white/15 text-white'
                      : 'bg-[#0f294a]/10 text-[#0f294a]'
                  }`}
                >
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        clientTypeFilter === 'call' ? 'bg-sky-300' : 'bg-[#0f294a]'
                      }`}
                    />
                    <p
                      className={`text-xs font-semibold truncate ${
                        clientTypeFilter === 'call' ? 'text-blue-100' : 'text-slate-600'
                      }`}
                    >
                      Client Calls
                    </p>
                  </div>
                  <p
                    className={`text-2xl font-bold leading-tight mt-0.5 ${
                      clientTypeFilter === 'call' ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {clientSummary.calls}
                  </p>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setClientTypeFilter(clientTypeFilter === 'meeting' ? 'all' : 'meeting')}
              className={`relative overflow-hidden text-left rounded-2xl transition-all duration-200 ${
                clientTypeFilter === 'meeting'
                  ? 'bg-gradient-to-br from-[#0f294a] to-[#1e3a8a] text-white shadow-lg shadow-blue-950/25 -translate-y-0.5'
                  : 'bg-white text-slate-900 shadow-xs hover:shadow-md hover:-translate-y-0.5'
              }`}
            >
              {clientTypeFilter !== 'meeting' && <div className="h-1 w-full bg-[#0f294a]" />}
              <div className="p-4 flex items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    clientTypeFilter === 'meeting'
                      ? 'bg-white/15 text-white'
                      : 'bg-[#0f294a]/10 text-[#0f294a]'
                  }`}
                >
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        clientTypeFilter === 'meeting' ? 'bg-sky-300' : 'bg-[#0f294a]'
                      }`}
                    />
                    <p
                      className={`text-xs font-semibold truncate ${
                        clientTypeFilter === 'meeting' ? 'text-blue-100' : 'text-slate-600'
                      }`}
                    >
                      Meetings &amp; Demos
                    </p>
                  </div>
                  <p
                    className={`text-2xl font-bold leading-tight mt-0.5 ${
                      clientTypeFilter === 'meeting' ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {clientSummary.meetings}
                  </p>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setClientStageFilter(clientStageFilter === 'won' ? 'all' : 'won')}
              className={`relative overflow-hidden text-left rounded-2xl transition-all duration-200 ${
                clientStageFilter === 'won'
                  ? 'bg-gradient-to-br from-[#0f294a] to-[#1e3a8a] text-white shadow-lg shadow-blue-950/25 -translate-y-0.5'
                  : 'bg-white text-slate-900 shadow-xs hover:shadow-md hover:-translate-y-0.5'
              }`}
            >
              {clientStageFilter !== 'won' && <div className="h-1 w-full bg-[#0f294a]" />}
              <div className="p-4 flex items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    clientStageFilter === 'won'
                      ? 'bg-white/15 text-white'
                      : 'bg-[#0f294a]/10 text-[#0f294a]'
                  }`}
                >
                  <Rocket className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        clientStageFilter === 'won' ? 'bg-sky-300' : 'bg-[#0f294a]'
                      }`}
                    />
                    <p
                      className={`text-xs font-semibold truncate ${
                        clientStageFilter === 'won' ? 'text-blue-100' : 'text-slate-600'
                      }`}
                    >
                      Projects Won
                    </p>
                  </div>
                  <p
                    className={`text-2xl font-bold leading-tight mt-0.5 ${
                      clientStageFilter === 'won' ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {clientSummary.won}
                  </p>
                </div>
              </div>
            </button>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3">
            <select
              value={clientTypeFilter}
              onChange={(e) => setClientTypeFilter(e.target.value)}
              className="text-xs font-semibold border border-slate-200 rounded-xl px-3.5 py-2 bg-slate-50"
            >
              <option value="all">All Interactions</option>
              <option value="call">Phone Calls</option>
              <option value="meeting">Meetings</option>
              <option value="demo">Live Demos</option>
              <option value="quotation">Quotations</option>
            </select>

            <select
              value={clientMeetingWithFilter}
              onChange={(e) => setClientMeetingWithFilter(e.target.value)}
              className="text-xs font-semibold border border-slate-200 rounded-xl px-3.5 py-2 bg-slate-50"
            >
              <option value="all">All Contacts (Client / Architect / Other)</option>
              <option value="Client">Client</option>
              <option value="Architect">Architect</option>
              <option value="Interior Designer">Interior Designer</option>
              <option value="Builder">Builder</option>
              <option value="Other">Other</option>
            </select>

            <select
              value={clientStageFilter}
              onChange={(e) => setClientStageFilter(e.target.value)}
              className="text-xs font-semibold border border-slate-200 rounded-xl px-3.5 py-2 bg-slate-50"
            >
              <option value="all">All Stages</option>
              <option value="lead">New Lead</option>
              <option value="in_discussion">In Discussion</option>
              <option value="meeting_scheduled">Meeting Scheduled</option>
              <option value="quotation_sent">Quotation Sent</option>
              <option value="won">Project Won</option>
              <option value="lost">Lost</option>
            </select>
          </div>

          <div className="space-y-3">
            {clientFollowUps.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-500">
                No client calls or meetings logged yet.
              </div>
            ) : (
              clientFollowUps.map((item) => {
                const iBadge = INTERACTION_BADGES[item.interactionType] || INTERACTION_BADGES.call;
                const sBadge = STAGE_BADGES[item.stage] || STAGE_BADGES.lead;
                return (
                  <div
                    key={item._id}
                    onClick={() => setSelectedClientItem(item)}
                    className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-sky-200 transition-all cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1">
                      <div
                        className="flex flex-wrap items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <h3 className="text-base font-bold text-slate-900">{item.clientName}</h3>
                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${iBadge.cls}`}>
                          {iBadge.label}
                        </span>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                          {item.meetingWith || 'Client'}
                          {item.architectOrOtherName ? `: ${item.architectOrOtherName}` : ''}
                        </span>
                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${sBadge.cls}`}>
                          {sBadge.label}
                        </span>
                        {item.estimatedValue > 0 && (
                          <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                            Est: {formatCurrency(item.estimatedValue)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500">
                        {item.clientPhone}
                        {item.city ? ` • ${item.city}` : ''} • Requirement:{' '}
                        <strong className="text-slate-700">{item.projectRequirement}</strong>
                      </p>

                      <p className="text-sm text-slate-800">{item.summary}</p>
                      {item.outcome && (
                        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 inline-block">
                          <strong>Outcome:</strong> {item.outcome}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
                      <div className="text-xs text-slate-500 lg:text-right">
                        <p className="font-semibold text-slate-800">
                          Logged by: {item.submittedBy?.name}
                        </p>
                        <p>
                          Date: {formatDate(item.followUpDate)} • Next:{' '}
                          {formatDate(item.nextFollowUpDate)}
                        </p>
                      </div>

                      <div
                        className="flex flex-wrap items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedClientItem(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f294a] bg-[#0f294a]/5 hover:bg-[#0f294a] hover:text-white border border-[#0f294a]/20 px-3 py-1.5 rounded-full transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* VIEW 3: SITE WORK FEED */}
      {activeView === 'followups' && (
        <div className="space-y-3">
          {followUps.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-500">
              No site work follow-up reports have been submitted by users yet.
            </div>
          ) : (
            followUps.map((fu) => (
              <div
                key={fu._id}
                onClick={() => fu.site?._id && setSelectedSiteId(fu.site._id)}
                className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-sky-200 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 text-base">
                      {fu.site?.siteName || 'Deleted Site'}
                    </span>
                    <StatusBadge status={fu.siteStatusUpdate} />
                    <span className="text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full">
                      Progress: {fu.progressUpdate}%
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">
                    <strong className="text-slate-900">Work Done:</strong> {fu.workDone}
                  </p>
                  {fu.devicesInstalled && (
                    <p className="text-xs text-slate-600">
                      <strong>Devices Installed:</strong> {fu.devicesInstalled}
                    </p>
                  )}
                  {fu.pendingItems && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 inline-block">
                      <strong>Pending:</strong> {fu.pendingItems}
                    </p>
                  )}
                </div>

                <div className="text-xs text-slate-500 sm:text-right space-y-1 shrink-0">
                  <p className="font-semibold text-slate-800">Filled by: {fu.submittedBy?.name}</p>
                  <p>Visit Date: {formatDate(fu.visitDate)}</p>
                  <p>Next Follow-Up: {formatDate(fu.nextFollowUpDate)}</p>
                  {fu.site?._id && (
                    <button
                      onClick={() => setSelectedSiteId(fu.site._id)}
                      className="mt-2 inline-flex items-center gap-1 text-sky-600 hover:underline font-semibold"
                    >
                      Open Site Report →
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* VIEW 4: TEAM MANAGEMENT */}
      {activeView === 'team' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-5">
            {['Management', 'Marketing Team', 'Technical Team'].map((dept) => {
              const deptMembers = users.filter((u) => (u.department || 'Technical Team') === dept);
              if (deptMembers.length === 0) return null;
              return (
                <div
                  key={dept}
                  className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden"
                >
                  <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">{dept}</h3>
                    <span className="text-xs font-semibold text-slate-500 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full">
                      {deptMembers.length} {deptMembers.length === 1 ? 'Member' : 'Members'}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {deptMembers.map((u) => (
                      <div
                        key={u._id}
                        onClick={() => setSelectedTeamMember(u)}
                        className="p-4 flex items-center justify-between gap-4 hover:bg-sky-50/40 cursor-pointer transition-colors"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">
                            {u.email} {u.phone ? `• ${u.phone}` : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <span
                            className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                              u.role === 'admin'
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-teal-50 text-teal-700 border border-teal-200'
                            }`}
                          >
                            {u.role === 'admin' ? 'Admin' : 'Employee'}
                          </span>
                          <p className="text-[11px] font-medium text-slate-500 mt-1">
                            {u.designation}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs p-5 h-fit">
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-sky-600" />
              Add Employee / Admin
            </h3>
            {userMsg && (
              <div className="mb-3 text-xs bg-sky-50 text-sky-800 border border-sky-200 rounded-xl px-3 py-2">
                {userMsg}
              </div>
            )}
            <form onSubmit={handleCreateUser} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:bg-white"
              />
              <input
                type="text"
                required
                placeholder="Email or User ID"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:bg-white"
              />
              <input
                type="password"
                required
                placeholder="Password (min 6 chars)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:bg-white"
              />
              <input
                type="text"
                placeholder="Phone"
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:bg-white"
              />
              <input
                type="text"
                placeholder="Designation (e.g. BDM, Technical Support)"
                value={newUser.designation}
                onChange={(e) => setNewUser({ ...newUser, designation: e.target.value })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 focus:bg-white"
              />
              <select
                value={newUser.department}
                onChange={(e) => setNewUser({ ...newUser, department: e.target.value })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
              >
                <option value="Marketing Team">Marketing Team</option>
                <option value="Technical Team">Technical Team</option>
                <option value="Management">Management</option>
              </select>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
              >
                <option value="user">Employee (Field User)</option>
                <option value="admin">Admin</option>
              </select>
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] hover:opacity-95 text-white text-sm font-semibold py-2.5 rounded-xl transition-all"
              >
                Add Member
              </button>
            </form>
          </div>
        </div>
      )}

      {/* VIEW 4.5: CHAT BOARD */}
      {activeView === 'chat' && (
        <ChatBoard
          sites={sites}
          onMessagesChange={() => {
            if (user?._id) {
              localStorage.setItem(`chat_last_seen_${user._id}`, String(Date.now()));
            }
            setUnreadChatCount(0);
          }}
        />
      )}

      {/* VIEW 5: RECYCLE BIN */}
      {activeView === 'recycle' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          {deletedSites.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#0f294a]/10 text-[#0f294a] flex items-center justify-center">
                <Trash2 className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800">Recycle Bin is Empty</p>
              <p className="text-xs text-slate-500">
                Deleted projects appear here so you can restore them anytime.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Recycle Bin Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {deletedSites.map((site, idx) => (
                  <div key={site._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <SiteThumbnail seed={idx} className="w-11 h-10 opacity-80 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 text-sm truncate">{site.siteName}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {site.clientName} {site.city ? `• ${site.city}` : ''}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={site.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                        {site.systemType}
                      </span>
                      <span>Deleted: {formatDate(site.deletedAt)}</span>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleRestoreSite(site._id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] px-3.5 py-1.5 rounded-full shadow-xs"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePermanentDeleteSite(site._id, site.siteName)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 px-3 py-1.5 rounded-full"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold text-[#0f294a]/70 uppercase tracking-wider whitespace-nowrap">
                    <th className="py-3.5 px-5">Site &amp; Client</th>
                    <th className="py-3.5 px-4">Automation</th>
                    <th className="py-3.5 px-4">Last Status</th>
                    <th className="py-3.5 px-4">Deleted On</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {deletedSites.map((site, idx) => (
                    <tr key={site._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <SiteThumbnail seed={idx} className="w-11 h-10 opacity-80" />
                          <div>
                            <p className="font-semibold text-slate-900">{site.siteName}</p>
                            <p className="text-xs text-slate-500">
                              {site.clientName} {site.city ? `• ${site.city}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {site.systemType}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={site.status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(site.deletedAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRestoreSite(site._id)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] hover:opacity-95 px-3.5 py-1.5 rounded-full shadow-xs transition-all"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePermanentDeleteSite(site._id, site.siteName)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-full transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete Forever
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      )}

      {selectedSiteId && (
        <SiteDetailModal
          siteId={selectedSiteId}
          users={users}
          onClose={() => setSelectedSiteId(null)}
          onUpdated={fetchAll}
        />
      )}

      {showAddSite && (
        <AddSiteModal
          isAdmin={true}
          users={users}
          onClose={() => setShowAddSite(false)}
          onCreated={fetchAll}
        />
      )}

      {/* CLIENT CALL / MEETING DETAIL MODAL */}
      {selectedClientItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedClientItem(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {selectedClientItem.clientName}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedClientItem.meetingWith || 'Client'}
                  {selectedClientItem.architectOrOtherName
                    ? ` (${selectedClientItem.architectOrOtherName})`
                    : ''}{' '}
                  • {selectedClientItem.projectRequirement}
                </p>
              </div>
              <button
                onClick={() => setSelectedClientItem(null)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <span>{selectedClientItem.clientPhone}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Briefcase className="w-4 h-4 text-slate-400" />
                  <span>
                    Meeting With: <strong>{selectedClientItem.meetingWith || 'Client'}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <span>
                    {selectedClientItem.address || selectedClientItem.city || 'No address added'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <User className="w-4 h-4 text-slate-400" />
                  <span>Logged by: {selectedClientItem.submittedBy?.name}</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">
                  Discussion Summary
                </p>
                <p className="text-sm text-slate-800 bg-white border border-slate-200 rounded-xl p-3">
                  {selectedClientItem.summary}
                </p>
              </div>

              {selectedClientItem.outcome && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">
                    Outcome / Next Step
                  </p>
                  <p className="text-xs text-slate-700 bg-sky-50 border border-sky-100 rounded-xl p-3">
                    {selectedClientItem.outcome}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
                <span>Est. Budget: {formatCurrency(selectedClientItem.estimatedValue)}</span>
                <span>
                  Date: {formatDate(selectedClientItem.followUpDate)} • Next:{' '}
                  {formatDate(selectedClientItem.nextFollowUpDate)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* TEAM MEMBER ACTIVITY MODAL */}
      {selectedTeamMember && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedTeamMember(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{selectedTeamMember.name}</h2>
                <p className="text-xs text-slate-500">
                  {selectedTeamMember.designation} •{' '}
                  {selectedTeamMember.department || 'Technical Team'}
                </p>
              </div>
              <button
                onClick={() => setSelectedTeamMember(null)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm max-h-[75vh] overflow-y-auto">
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-xs space-y-1.5">
                <p>
                  <strong>Email / ID:</strong> {selectedTeamMember.email}
                </p>
                <p>
                  <strong>Phone:</strong> {selectedTeamMember.phone || 'Not provided'}
                </p>
                <p>
                  <strong>Role:</strong>{' '}
                  <span className="capitalize">{selectedTeamMember.role}</span>
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">
                  Assigned Sites (
                  {sites.filter((s) => s.assignedTo?._id === selectedTeamMember._id).length})
                </h3>
                {sites.filter((s) => s.assignedTo?._id === selectedTeamMember._id).length === 0 ? (
                  <p className="text-xs text-slate-400">No sites assigned yet.</p>
                ) : (
                  <div className="space-y-2">
                    {sites
                      .filter((s) => s.assignedTo?._id === selectedTeamMember._id)
                      .map((s) => (
                        <div
                          key={s._id}
                          onClick={() => {
                            setSelectedTeamMember(null);
                            setSelectedSiteId(s._id);
                          }}
                          className="p-3 rounded-xl border border-slate-200 hover:bg-sky-50/40 cursor-pointer flex items-center justify-between"
                        >
                          <div>
                            <p className="font-semibold text-slate-900 text-xs">{s.siteName}</p>
                            <p className="text-[11px] text-slate-500">{s.clientName}</p>
                          </div>
                          <StatusBadge status={s.status} />
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
