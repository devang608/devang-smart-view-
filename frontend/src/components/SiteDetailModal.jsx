import { useEffect, useState } from 'react';
import { X, MapPin, Phone, User, Calendar, CheckCircle2, AlertTriangle, Wrench, Clock } from 'lucide-react';
import api from '../api/client';
import StatusBadge from './StatusBadge';

export default function SiteDetailModal({ siteId, users = [], onClose, onUpdated }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [assignedTo, setAssignedTo] = useState('');

  useEffect(() => {
    if (!siteId) return;
    setLoading(true);
    api
      .get(`/sites/${siteId}`)
      .then((res) => {
        setData(res.data);
        setStatus(res.data.site.status);
        setAssignedTo(res.data.site.assignedTo?._id || '');
      })
      .finally(() => setLoading(false));
  }, [siteId]);

  const handleSaveAdminChanges = async () => {
    setSaving(true);
    try {
      await api.patch(`/sites/${siteId}`, {
        status,
        assignedTo: assignedTo || null,
      });
      const refreshed = await api.get(`/sites/${siteId}`);
      setData(refreshed.data);
      onUpdated?.();
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {loading ? 'Loading Site Report...' : data?.site?.siteName}
            </h2>
            {!loading && data?.site && (
              <p className="text-xs text-slate-500 mt-0.5">
                {data.site.systemType} • Client: {data.site.clientName}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Fetching full site report...</div>
          ) : !data?.site ? (
            <div className="py-12 text-center text-sm text-red-500">Could not load site details.</div>
          ) : (
            <>
              {/* Site Summary Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2 text-slate-700">
                    <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <span>
                      {data.site.address}
                      {data.site.city ? `, ${data.site.city}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{data.site.clientPhone || 'No phone provided'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Next Follow-Up: {formatDate(data.site.nextFollowUpDate)}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">Current Status</span>
                    <StatusBadge status={data.site.status} />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>Completion Progress</span>
                      <span className="font-semibold">{data.site.progress}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          data.site.status === 'working'
                            ? 'bg-blue-600'
                            : data.site.status === 'upcoming'
                            ? 'bg-violet-600'
                            : data.site.status === 'pending'
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                        }`}
                        style={{ width: `${data.site.progress}%` }}
                      />
                    </div>
                  </div>
                  {data.site.notes && (
                    <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg p-2.5">
                      {data.site.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* Admin Quick Controls */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-end gap-4">
                <div className="flex-1 min-w-[160px]">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Update Site Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="working">Working Site</option>
                    <option value="upcoming">Upcoming Site</option>
                    <option value="completed">Completed Site</option>
                    <option value="pending">Pending Site</option>
                  </select>
                </div>

                <div className="flex-1 min-w-[180px]">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Assigned Field User
                  </label>
                  <select
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Unassigned</option>
                    {users
                      .filter((u) => u.role === 'user')
                      .map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.name} ({u.designation})
                        </option>
                      ))}
                  </select>
                </div>

                <button
                  onClick={handleSaveAdminChanges}
                  disabled={saving}
                  className="px-4 py-2 bg-gradient-to-r from-[#0f294a] to-[#1e3a8a] hover:opacity-95 disabled:opacity-60 text-white text-sm font-semibold rounded-xl shadow-sm transition-all"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

              {/* Follow-Up History Timeline */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  Follow-Up Reports Submitted by Users ({data.followUps.length})
                </h3>

                {data.followUps.length === 0 ? (
                  <div className="text-center py-8 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-sm text-slate-500">
                    No follow-up details have been submitted for this site yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.followUps.map((fu) => (
                      <div
                        key={fu._id}
                        className="border border-slate-200 rounded-xl p-4 bg-white shadow-sm space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md">
                              <User className="w-3.5 h-3.5 text-slate-500" />
                              {fu.submittedBy?.name || 'Unknown User'}
                            </span>
                            <span className="text-xs text-slate-500">
                              Visited: {formatDate(fu.visitDate)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-slate-600">
                              Progress: {fu.progressUpdate}%
                            </span>
                            <StatusBadge status={fu.siteStatusUpdate} />
                          </div>
                        </div>

                        <div className="text-sm text-slate-800">
                          <span className="font-medium text-slate-600">Work Done: </span>
                          {fu.workDone}
                        </div>

                        {fu.devicesInstalled && (
                          <div className="text-xs text-slate-700 flex items-start gap-1.5">
                            <Wrench className="w-3.5 h-3.5 text-blue-500 mt-0.5 shrink-0" />
                            <span>
                              <strong>Devices Installed:</strong> {fu.devicesInstalled}
                            </span>
                          </div>
                        )}

                        {fu.pendingItems && (
                          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
                            <span>
                              <strong>Pending Items:</strong> {fu.pendingItems}
                            </span>
                          </div>
                        )}

                        {fu.issuesFaced && (
                          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                            <strong>Issues Faced:</strong> {fu.issuesFaced}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500 border-t border-slate-100">
                          <span>
                            {fu.remarks ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 inline mr-1 text-emerald-500" />
                                Remarks: {fu.remarks}
                              </>
                            ) : (
                              'No extra remarks'
                            )}
                          </span>
                          <span>Next Follow-Up: {formatDate(fu.nextFollowUpDate)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
