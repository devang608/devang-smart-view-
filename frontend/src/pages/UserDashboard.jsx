import { useEffect, useState, useCallback } from 'react';
import {
  Send,
  Plus,
  CheckCircle2,
  MapPin,
  Wrench,
  PhoneCall,
  CalendarDays,
  RotateCcw,
  ClipboardEdit,
  Monitor,
  CheckSquare,
  AlertTriangle,
  MessageSquare,
  BarChart2,
  ArrowRight,
  Calendar,
  X,
  Trash2,
  Pencil,
  Save,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import SiteThumbnail from '../components/SiteThumbnail';
import AddSiteModal from '../components/AddSiteModal';
import ChatBoard from '../components/ChatBoard';
import ChatRemindersCard from '../components/ChatRemindersCard';

const SYSTEM_TYPES = [
  'Full Smart Home',
  'Lighting Automation',
  'HVAC & Climate',
  'Security & CCTV',
  'Audio & Home Theater',
  'Curtains & Blinds',
  'Networking & Intercom',
];

function ProgressRing({ value = 0 }) {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;

  return (
    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
        <circle cx="22" cy="22" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="4" />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="#1e3a8a"
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-[10px] font-bold text-slate-800">{value}%</span>
    </div>
  );
}

export default function UserDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('site-form'); // 'site-form' | 'client-form'
  const [sites, setSites] = useState([]);
  const [deletedSites, setDeletedSites] = useState([]);
  const [myFollowUps, setMyFollowUps] = useState([]);
  const [myClientFollowUps, setMyClientFollowUps] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [showAddSite, setShowAddSite] = useState(false);
  const [editingSite, setEditingSite] = useState(false);
  const [siteEditForm, setSiteEditForm] = useState({
    siteName: '',
    clientName: '',
    clientPhone: '',
    city: '',
    address: '',
    systemType: 'Full Smart Home',
  });
  const [savingSiteEdit, setSavingSiteEdit] = useState(false);
  const [selectedMySiteReport, setSelectedMySiteReport] = useState(null);
  const [selectedMyClientReport, setSelectedMyClientReport] = useState(null);
  const [search, setSearch] = useState('');

  const [siteForm, setSiteForm] = useState({
    siteId: '',
    visitDate: new Date().toISOString().split('T')[0],
    siteStatusUpdate: 'working',
    progressUpdate: 50,
    workDone: '',
    devicesInstalled: '',
    pendingItems: '',
    issuesFaced: '',
    nextFollowUpDate: '',
    remarks: '',
  });

  const [clientForm, setClientForm] = useState({
    clientName: '',
    clientPhone: '',
    clientEmail: '',
    city: '',
    address: '',
    projectRequirement: 'Full Smart Home',
    interactionType: 'call',
    meetingWith: 'Client',
    architectOrOtherName: '',
    stage: 'lead',
    estimatedValue: '',
    followUpDate: new Date().toISOString().split('T')[0],
    nextFollowUpDate: '',
    summary: '',
    outcome: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const applySiteToForm = (chosen) => {
    if (!chosen) return;
    const latest = chosen.latestFollowUp;
    setEditingSite(false);
    setSiteEditForm({
      siteName: chosen.siteName || '',
      clientName: chosen.clientName || '',
      clientPhone: chosen.clientPhone || '',
      city: chosen.city || '',
      address: chosen.address || '',
      systemType: chosen.systemType || 'Full Smart Home',
    });
    setSiteForm({
      siteId: chosen._id,
      visitDate: new Date().toISOString().split('T')[0],
      siteStatusUpdate: chosen.status || 'working',
      progressUpdate: chosen.progress ?? 0,
      workDone: latest?.workDone || '',
      devicesInstalled: latest?.devicesInstalled || '',
      pendingItems: latest?.pendingItems || '',
      issuesFaced: latest?.issuesFaced || '',
      nextFollowUpDate: chosen.nextFollowUpDate
        ? new Date(chosen.nextFollowUpDate).toISOString().split('T')[0]
        : '',
      remarks: latest?.remarks || '',
    });
  };

  const loadData = useCallback(async () => {
    const [sitesRes, deletedRes, fuRes, cFuRes, chatRes] = await Promise.all([
      api.get('/sites'),
      api.get('/sites', { params: { deleted: 'true' } }),
      api.get('/followups'),
      api.get('/client-followups'),
      api.get('/chat'),
    ]);
    setSites(sitesRes.data);
    setDeletedSites(deletedRes.data);
    setMyFollowUps(fuRes.data);
    setMyClientFollowUps(cFuRes.data);
    const msgs = chatRes.data || [];
    setChatMessages(msgs);
    const lastSeen = Number(localStorage.getItem(`chat_last_seen_${user?._id}`) || 0);
    const unread = msgs.filter(
      (m) => m.sender?._id !== user?._id && new Date(m.createdAt).getTime() > lastSeen
    ).length;
    setUnreadChatCount(activeTab === 'chat' ? 0 : unread);
    const activeSites = sitesRes.data.filter((s) => s.status !== 'completed');
    if (activeSites.length > 0 && !siteForm.siteId) {
      const preferred =
        activeSites.find((s) => s.status === 'working') || activeSites[0];
      applySiteToForm(preferred);
    }
  }, [siteForm.siteId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (activeTab === 'chat' && user?._id) {
      localStorage.setItem(`chat_last_seen_${user._id}`, String(Date.now()));
      setUnreadChatCount(0);
    }
  }, [activeTab, user?._id]);

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await api.get('/chat');
        const msgs = res.data || [];
        setChatMessages(msgs);
        if (activeTab === 'chat') return;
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
  }, [activeTab, user?._id]);

  const handleSiteSelect = (siteId) => {
    const chosen = sites.find((s) => s._id === siteId);
    if (chosen) {
      applySiteToForm(chosen);
    } else {
      setSiteForm((prev) => ({ ...prev, siteId: '' }));
    }
  };

  const resetSiteForm = () => {
    setSiteForm((prev) => ({
      ...prev,
      workDone: '',
      devicesInstalled: '',
      pendingItems: '',
      issuesFaced: '',
      remarks: '',
      nextFollowUpDate: '',
    }));
  };

  const handleSiteSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    setSubmitting(true);
    try {
      await api.post('/followups', siteForm);
      setSuccessMsg('Site follow-up report submitted! Synced to Admin Dashboard.');
      resetSiteForm();
      loadData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to submit follow-up');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClientSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    setSubmitting(true);
    try {
      await api.post('/client-followups', clientForm);
      setSuccessMsg('Client call/meeting logged! Admin can now review and convert it to a project.');
      setClientForm((prev) => ({
        ...prev,
        clientName: '',
        clientPhone: '',
        clientEmail: '',
        city: '',
        address: '',
        architectOrOtherName: '',
        estimatedValue: '',
        summary: '',
        outcome: '',
      }));
      loadData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to log client follow-up');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSelectedSite = async () => {
    if (!selectedSite) return;
    if (!window.confirm(`Move "${selectedSite.siteName}" to Recycle Bin? You can restore it anytime.`)) {
      return;
    }
    await api.delete(`/sites/${selectedSite._id}`);
    setSiteForm((prev) => ({ ...prev, siteId: '' }));
    setSuccessMsg(`"${selectedSite.siteName}" moved to Recycle Bin.`);
    loadData();
  };

  const handleRestoreSite = async (id, name) => {
    await api.post(`/sites/${id}/restore`);
    setSuccessMsg(`"${name}" restored back to active sites.`);
    loadData();
  };

  const handleSaveSiteEdit = async () => {
    if (!selectedSite || !siteEditForm.siteName.trim() || !siteEditForm.clientName.trim()) return;
    setSavingSiteEdit(true);
    setErrorMsg('');
    try {
      await api.patch(`/sites/${selectedSite._id}`, siteEditForm);
      setEditingSite(false);
      setSuccessMsg(`Updated details for "${siteEditForm.siteName}".`);
      await loadData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update site details');
    } finally {
      setSavingSiteEdit(false);
    }
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  const handleCompleteReminder = async (msgId) => {
    try {
      const res = await api.patch(`/chat/${msgId}/complete`);
      setChatMessages((prev) => prev.map((m) => (m._id === msgId ? res.data : m)));
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to mark reminder complete');
    }
  };

  const selectedSite = sites.find((s) => s._id === siteForm.siteId);

  const filteredFollowUps = myFollowUps.filter(
    (fu) =>
      !search ||
      fu.site?.siteName?.toLowerCase().includes(search.toLowerCase()) ||
      fu.workDone?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredClients = myClientFollowUps.filter(
    (c) =>
      !search ||
      c.clientName?.toLowerCase().includes(search.toLowerCase()) ||
      c.summary?.toLowerCase().includes(search.toLowerCase())
  );

  const navItems = [
    { key: 'site-form', label: 'Site Work Follow-Up', icon: Wrench, badge: myFollowUps.length },
    { key: 'client-form', label: 'Calls & Meetings', icon: PhoneCall, badge: myClientFollowUps.length },
    {
      key: 'chat',
      label: 'Chat Board',
      icon: MessageSquare,
      badge: unreadChatCount > 0 ? unreadChatCount : undefined,
    },
    {
      key: 'recycle',
      label: 'Recycle Bin',
      icon: Trash2,
      badge: deletedSites.length > 0 ? deletedSites.length : undefined,
    },
  ];

  return (
    <Layout
      title={
        activeTab === 'site-form'
          ? 'Site Work Follow-Up'
          : activeTab === 'client-form'
          ? 'Client Calls & Meetings'
          : activeTab === 'chat'
          ? 'Team & Site Chat Board'
          : 'Recycle Bin'
      }
      subtitle={
        activeTab === 'chat'
          ? 'Communicate directly with Admin and team members, and share site photos.'
          : activeTab === 'recycle'
          ? 'Restore deleted projects back to active sites.'
          : 'Update your daily site work details and track progress.'
      }
      navItems={navItems}
      activeNav={activeTab}
      onNavChange={(tab) => {
        setActiveTab(tab);
        setSuccessMsg('');
        setErrorMsg('');
      }}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search your reports or clients..."
    >
      {successMsg && (
        <div className="mb-5 flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="mb-5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-3">
          {errorMsg}
        </div>
      )}

      {activeTab !== 'chat' && (
        <ChatRemindersCard
          chatMessages={chatMessages}
          currentUser={user}
          onOpenChat={() => setActiveTab('chat')}
          onComplete={handleCompleteReminder}
        />
      )}

      {/* TAB 1: SITE WORK FOLLOW-UP */}
      {activeTab === 'site-form' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: FORM CARD */}
          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl shadow-xs p-6">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0f294a] to-[#1e3a8a] text-white flex items-center justify-center shadow-sm">
                  <ClipboardEdit className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Fill Site Follow-Up Details</h2>
                  <p className="text-xs text-slate-500">
                    Select site and add today&apos;s work updates.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddSite(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f294a] bg-white hover:bg-[#0f294a] hover:text-white border border-[#0f294a]/30 px-4 py-2 rounded-full whitespace-nowrap shrink-0 transition-all shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                New Site
              </button>
            </div>

            <form onSubmit={handleSiteSubmit} className="space-y-4">
              {/* Site Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Site <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={siteForm.siteId}
                  onChange={(e) => handleSiteSelect(e.target.value)}
                  className="w-full text-sm font-medium text-slate-800 border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="">-- Choose a Home Automation Site --</option>
                  {sites
                    .filter((s) => s.status !== 'completed')
                    .map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.siteName} ({s.clientName}) — {s.status.toUpperCase()}
                      </option>
                    ))}
                </select>

                {selectedSite && (
                  <div className="mt-2 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#1e3a8a] shrink-0" />
                        <span>
                          {selectedSite.address}
                          {selectedSite.city ? `, ${selectedSite.city}` : ''}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="font-semibold text-[#0f294a]">{selectedSite.systemType}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(() => {
                          const totalUpdates = Math.max(
                            selectedSite.updateCount || 0,
                            selectedSite.followUpCount || 0
                          );
                          return (
                            <span className="text-[11px] font-semibold text-[#0f294a] bg-[#0f294a]/10 px-2.5 py-0.5 rounded-full">
                              Updated {totalUpdates} {totalUpdates === 1 ? 'time' : 'times'}
                            </span>
                          );
                        })()}
                        {selectedSite.latestFollowUp && (
                          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                            Loaded existing fill-ups
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingSite((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f294a] bg-white hover:bg-[#0f294a] hover:text-white border border-[#0f294a]/25 px-2.5 py-0.5 rounded-full transition-colors"
                        >
                          <Pencil className="w-3 h-3" />
                          {editingSite ? 'Close Edit' : 'Edit Site'}
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteSelectedSite}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-2.5 py-0.5 rounded-full transition-colors"
                          title="Move site to Recycle Bin"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete Site
                        </button>
                      </div>
                    </div>

                    {editingSite && (
                      <div className="bg-slate-50 border border-[#0f294a]/20 rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-[#0f294a]">Edit Site Details</p>
                          <button
                            type="button"
                            onClick={handleSaveSiteEdit}
                            disabled={savingSiteEdit}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] hover:opacity-95 disabled:opacity-60 px-3.5 py-1.5 rounded-full shadow-xs"
                          >
                            <Save className="w-3.5 h-3.5" />
                            {savingSiteEdit ? 'Saving...' : 'Save Site'}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={siteEditForm.siteName}
                            onChange={(e) =>
                              setSiteEditForm({ ...siteEditForm, siteName: e.target.value })
                            }
                            placeholder="Site Name"
                            className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                          />
                          <input
                            type="text"
                            value={siteEditForm.clientName}
                            onChange={(e) =>
                              setSiteEditForm({ ...siteEditForm, clientName: e.target.value })
                            }
                            placeholder="Client Name"
                            className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                          />
                          <input
                            type="text"
                            value={siteEditForm.clientPhone}
                            onChange={(e) =>
                              setSiteEditForm({ ...siteEditForm, clientPhone: e.target.value })
                            }
                            placeholder="Client Phone"
                            className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                          />
                          <input
                            type="text"
                            value={siteEditForm.city}
                            onChange={(e) =>
                              setSiteEditForm({ ...siteEditForm, city: e.target.value })
                            }
                            placeholder="City"
                            className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                          />
                          <input
                            type="text"
                            value={siteEditForm.address}
                            onChange={(e) =>
                              setSiteEditForm({ ...siteEditForm, address: e.target.value })
                            }
                            placeholder="Address"
                            className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                          />
                          <select
                            value={siteEditForm.systemType}
                            onChange={(e) =>
                              setSiteEditForm({ ...siteEditForm, systemType: e.target.value })
                            }
                            className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
                          >
                            {SYSTEM_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Date, Status, Next Follow-Up */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Visit Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={siteForm.visitDate}
                    onChange={(e) => setSiteForm({ ...siteForm, visitDate: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Site Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={siteForm.siteStatusUpdate}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        siteStatusUpdate: e.target.value,
                        progressUpdate: e.target.value === 'completed' ? 100 : siteForm.progressUpdate,
                      })
                    }
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70 focus:bg-white"
                  >
                    <option value="working">Working Site</option>
                    <option value="upcoming">Upcoming Site</option>
                    <option value="pending">Pending Site</option>
                    <option value="completed">Completed Site</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Next Follow-Up
                  </label>
                  <input
                    type="date"
                    value={siteForm.nextFollowUpDate}
                    onChange={(e) => setSiteForm({ ...siteForm, nextFollowUpDate: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70 focus:bg-white"
                  />
                </div>
              </div>

              {/* Site Work Progress */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>Site Work Progress</span>
                  <span className="bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-0.5 rounded-full font-bold">
                    {siteForm.progressUpdate}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={siteForm.progressUpdate}
                  onChange={(e) => setSiteForm({ ...siteForm, progressUpdate: Number(e.target.value) })}
                  className="w-full accent-[#1e3a8a] cursor-pointer"
                />
              </div>

              {/* Work Done Today */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Work Done Today <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={siteForm.workDone}
                  onChange={(e) => setSiteForm({ ...siteForm, workDone: e.target.value })}
                  placeholder="Describe wiring, switch installation, hub pairing, testing, etc..."
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {/* 2x2 Icon Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Devices Installed
                  </label>
                  <div className="relative">
                    <Monitor className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={siteForm.devicesInstalled}
                      onChange={(e) => setSiteForm({ ...siteForm, devicesInstalled: e.target.value })}
                      placeholder="e.g. 12x Touch Switches"
                      className="w-full text-sm border border-slate-200 rounded-xl pl-9 pr-3 py-2 bg-slate-50/70 focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pending Items
                  </label>
                  <div className="relative">
                    <CheckSquare className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={siteForm.pendingItems}
                      onChange={(e) => setSiteForm({ ...siteForm, pendingItems: e.target.value })}
                      placeholder="e.g. Curtain motors, Wi-Fi AP"
                      className="w-full text-sm border border-slate-200 rounded-xl pl-9 pr-3 py-2 bg-slate-50/70 focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Issues Faced
                  </label>
                  <div className="relative">
                    <AlertTriangle className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={siteForm.issuesFaced}
                      onChange={(e) => setSiteForm({ ...siteForm, issuesFaced: e.target.value })}
                      placeholder="Any site blockers"
                      className="w-full text-sm border border-slate-200 rounded-xl pl-9 pr-3 py-2 bg-slate-50/70 focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks</label>
                  <div className="relative">
                    <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={siteForm.remarks}
                      onChange={(e) => setSiteForm({ ...siteForm, remarks: e.target.value })}
                      placeholder="Client feedback or notes"
                      className="w-full text-sm border border-slate-200 rounded-xl pl-9 pr-3 py-2 bg-slate-50/70 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Footer Buttons: Reset + Submit Report */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetSiteForm}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>

                <button
                  type="submit"
                  disabled={submitting || !siteForm.siteId}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] hover:opacity-95 disabled:opacity-60 text-white font-semibold text-sm px-6 py-2.5 rounded-full shadow-md shadow-blue-950/20 transition-all"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Submitting...' : 'Submit Report'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

          {/* RIGHT: MY SITE REPORTS + MOTIVATIONAL CARD */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-xs p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
                    <BarChart2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      My Site Reports ({filteredFollowUps.length})
                    </h2>
                    <p className="text-[11px] text-slate-500">Your submitted site work history</p>
                  </div>
                </div>
              </div>

              {filteredFollowUps.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                  No site reports submitted yet.
                </div>
              ) : (
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {filteredFollowUps.map((fu, idx) => (
                    <div
                      key={fu._id}
                      onClick={() => setSelectedMySiteReport(fu)}
                      className="border border-slate-200/80 rounded-2xl p-3.5 bg-slate-50/50 hover:bg-sky-50/40 hover:border-sky-200 transition-all cursor-pointer space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <SiteThumbnail seed={idx} className="w-14 h-12" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-[10px] font-bold text-[#0f294a] bg-[#0f294a]/10 px-2 py-0.5 rounded-full shrink-0">
                                Update #{filteredFollowUps.length - idx}
                              </span>
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {fu.site?.siteName}
                              </p>
                            </div>
                            <StatusBadge status={fu.siteStatusUpdate} />
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-2 mt-1">{fu.workDone}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>Visit: {formatDate(fu.visitDate)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400 font-medium">Progress</span>
                          <ProgressRing value={fu.progressUpdate} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Keep Up the Great Work Card */}
            <div className="relative overflow-hidden bg-white border border-slate-200/80 rounded-3xl shadow-xs p-6 text-center">
              <div className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full bg-gradient-to-br from-sky-400/15 to-teal-400/25 pointer-events-none" />
              <div className="w-11 h-11 mx-auto rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Keep Up the Great Work!</h3>
              <p className="text-xs text-slate-500 mt-1">
                Your daily updates keep the Admin Dashboard and project timelines on track.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CLIENT CALLS, MEETINGS & PROJECT LEADS */}
      {activeTab === 'client-form' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-3xl shadow-xs p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0f294a] to-[#1e3a8a] text-white flex items-center justify-center shadow-sm">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Log Client Call / Meeting / Demo
                </h2>
                <p className="text-xs text-slate-500">
                  Record client conversations so Admin can track and convert them into projects.
                </p>
              </div>
            </div>

            <form onSubmit={handleClientSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={clientForm.clientName}
                    onChange={(e) => setClientForm({ ...clientForm, clientName: e.target.value })}
                    placeholder="e.g. Mr. Aarav Joshi"
                    className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50/70 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client Phone <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={clientForm.clientPhone}
                    onChange={(e) => setClientForm({ ...clientForm, clientPhone: e.target.value })}
                    placeholder="+91 98..."
                    className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50/70 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Interaction Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={clientForm.interactionType}
                    onChange={(e) => setClientForm({ ...clientForm, interactionType: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70"
                  >
                    <option value="call">Phone Call</option>
                    <option value="meeting">Meeting (Client / Architect / Other)</option>
                    <option value="demo">Live Demo</option>
                    <option value="quotation">Quotation Follow-Up</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Meeting With <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={clientForm.meetingWith}
                    onChange={(e) => setClientForm({ ...clientForm, meetingWith: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70"
                  >
                    <option value="Client">Client</option>
                    <option value="Architect">Architect</option>
                    <option value="Interior Designer">Interior Designer</option>
                    <option value="Builder">Builder</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deal Stage <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={clientForm.stage}
                    onChange={(e) => setClientForm({ ...clientForm, stage: e.target.value })}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70"
                  >
                    <option value="lead">New Lead</option>
                    <option value="in_discussion">In Discussion</option>
                    <option value="meeting_scheduled">Meeting Scheduled</option>
                    <option value="quotation_sent">Quotation Sent</option>
                    <option value="won">Project Won</option>
                    <option value="lost">Lost</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={clientForm.city}
                    onChange={(e) => setClientForm({ ...clientForm, city: e.target.value })}
                    placeholder="e.g. Ahmedabad"
                    className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 bg-slate-50/70 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Architect / Other Contact Name
                  </label>
                  <input
                    type="text"
                    value={clientForm.architectOrOtherName}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, architectOrOtherName: e.target.value })
                    }
                    placeholder="e.g. Ar. Rohan Shah (if Architect / Other)"
                    className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 bg-slate-50/70 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Requirement
                  </label>
                  <select
                    value={clientForm.projectRequirement}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, projectRequirement: e.target.value })
                    }
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70"
                  >
                    {SYSTEM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Est. Budget (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={clientForm.estimatedValue}
                    onChange={(e) => setClientForm({ ...clientForm, estimatedValue: e.target.value })}
                    placeholder="e.g. 500000"
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Next Follow-Up
                  </label>
                  <input
                    type="date"
                    value={clientForm.nextFollowUpDate}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, nextFollowUpDate: e.target.value })
                    }
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Call / Meeting Discussion Summary <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={clientForm.summary}
                  onChange={(e) => setClientForm({ ...clientForm, summary: e.target.value })}
                  placeholder="What did the client ask for? Which rooms/systems were discussed?"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50/70 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Outcome / Next Step
                </label>
                <input
                  type="text"
                  value={clientForm.outcome}
                  onChange={(e) => setClientForm({ ...clientForm, outcome: e.target.value })}
                  placeholder="e.g. Send BOQ tomorrow, Showroom demo booked"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 bg-slate-50/70 focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] hover:opacity-95 disabled:opacity-60 text-white font-semibold text-sm py-3 rounded-full shadow-md shadow-blue-950/20 transition-all"
              >
                <CalendarDays className="w-4 h-4" />
                {submitting ? 'Saving...' : 'Save Client Follow-Up'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-3xl shadow-xs p-5">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-1">
              <PhoneCall className="w-4 h-4 text-sky-600" />
              My Logged Calls & Meetings ({filteredClients.length})
            </h2>
            <p className="text-xs text-slate-500 mb-4">Your client follow-up log</p>
            {filteredClients.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                No client calls or meetings logged yet.
              </div>
            ) : (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {filteredClients.map((c) => (
                  <div
                    key={c._id}
                    onClick={() => setSelectedMyClientReport(c)}
                    className="border border-slate-200/80 rounded-2xl p-3.5 bg-slate-50/60 hover:bg-sky-50/40 hover:border-sky-200 transition-all cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">{c.clientName}</p>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                          {c.meetingWith || 'Client'}
                        </span>
                        <span className="text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                          {c.interactionType}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600">{c.summary}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span className="capitalize">Stage: {c.stage.replace('_', ' ')}</span>
                      <span>Next: {formatDate(c.nextFollowUpDate)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CHAT BOARD */}
      {activeTab === 'chat' && (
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

      {/* TAB 4: RECYCLE BIN */}
      {activeTab === 'recycle' && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          {deletedSites.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#0f294a]/10 text-[#0f294a] flex items-center justify-center">
                <Trash2 className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800">Recycle Bin is Empty</p>
              <p className="text-xs text-slate-500">
                Deleted sites appear here so you can restore them anytime.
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
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        {site.systemType} • Deleted {formatDate(site.deletedAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRestoreSite(site._id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] px-3.5 py-1.5 rounded-full shadow-xs"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore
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
                    <th className="py-3.5 px-5 text-right">Action</th>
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
                        <button
                          type="button"
                          onClick={() => handleRestoreSite(site._id, site.siteName)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] hover:opacity-95 px-3.5 py-1.5 rounded-full shadow-xs transition-all"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Restore Project
                        </button>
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

      {showAddSite && (
        <AddSiteModal
          isAdmin={false}
          onClose={() => setShowAddSite(false)}
          onCreated={(created) => {
            loadData();
            setSiteForm((prev) => ({
              ...prev,
              siteId: created._id,
              siteStatusUpdate: created.status,
              progressUpdate: created.progress,
            }));
          }}
        />
      )}

      {/* MY SITE REPORT DETAIL MODAL */}
      {selectedMySiteReport && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedMySiteReport(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedMySiteReport.site?.siteName}
                </h2>
                <p className="text-xs text-slate-500">
                  Visit: {formatDate(selectedMySiteReport.visitDate)} • Progress:{' '}
                  {selectedMySiteReport.progressUpdate}%
                </p>
              </div>
              <button
                onClick={() => setSelectedMySiteReport(null)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Status Update</span>
                <StatusBadge status={selectedMySiteReport.siteStatusUpdate} />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">Work Done</p>
                <p className="text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  {selectedMySiteReport.workDone}
                </p>
              </div>
              {selectedMySiteReport.devicesInstalled && (
                <p className="text-xs text-slate-700">
                  <strong>Devices Installed:</strong> {selectedMySiteReport.devicesInstalled}
                </p>
              )}
              {selectedMySiteReport.pendingItems && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                  <strong>Pending:</strong> {selectedMySiteReport.pendingItems}
                </p>
              )}
              {selectedMySiteReport.issuesFaced && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
                  <strong>Issues:</strong> {selectedMySiteReport.issuesFaced}
                </p>
              )}
              {selectedMySiteReport.remarks && (
                <p className="text-xs text-slate-600">
                  <strong>Remarks:</strong> {selectedMySiteReport.remarks}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MY CLIENT CALL / MEETING DETAIL MODAL */}
      {selectedMyClientReport && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedMyClientReport(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedMyClientReport.clientName}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedMyClientReport.meetingWith || 'Client'}
                  {selectedMyClientReport.architectOrOtherName
                    ? ` (${selectedMyClientReport.architectOrOtherName})`
                    : ''}{' '}
                  • {selectedMyClientReport.clientPhone}
                </p>
              </div>
              <button
                onClick={() => setSelectedMyClientReport(null)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <p className="text-xs text-slate-600">
                <strong>Requirement:</strong> {selectedMyClientReport.projectRequirement} •{' '}
                <strong className="capitalize">
                  Stage: {selectedMyClientReport.stage.replace('_', ' ')}
                </strong>
              </p>
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">Discussion Summary</p>
                <p className="text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  {selectedMyClientReport.summary}
                </p>
              </div>
              {selectedMyClientReport.outcome && (
                <p className="text-xs text-sky-800 bg-sky-50 border border-sky-100 rounded-xl p-2.5">
                  <strong>Outcome:</strong> {selectedMyClientReport.outcome}
                </p>
              )}
              <p className="text-xs text-slate-500">
                Date: {formatDate(selectedMyClientReport.followUpDate)} • Next Follow-Up:{' '}
                {formatDate(selectedMyClientReport.nextFollowUpDate)}
              </p>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
