import { Clock, MessageSquare, ArrowRight, CheckCircle2 } from 'lucide-react';

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

function formatElapsedHours(createdAt) {
  const mins = Math.max(120, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m ago` : `${hrs}h ago`;
}

export default function ChatRemindersCard({
  chatMessages = [],
  currentUser,
  onOpenChat,
  onComplete,
}) {
  const twoHourReminders = chatMessages.filter((msg, idx) => {
    if (msg.sender?._id === currentUser?._id || msg.isCompleted) return false;
    const hasRepliedAfter = chatMessages
      .slice(idx + 1)
      .some((later) => later.sender?._id === currentUser?._id);
    if (hasRepliedAfter) return false;
    return Date.now() - new Date(msg.createdAt).getTime() >= TWO_HOURS_MS;
  });

  if (twoHourReminders.length === 0) return null;

  return (
    <div className="mb-6 bg-amber-50/90 border border-amber-200 rounded-3xl p-4 sm:p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-amber-950 flex items-center gap-2">
              2h+ Reply Reminders
              <span className="text-[11px] font-bold bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-full">
                {twoHourReminders.length}
              </span>
            </h3>
            <p className="text-xs text-amber-800/90">
              These messages have been waiting 2+ hours for your reply.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenChat}
          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#0f294a] hover:bg-[#1e3a8a] text-white px-4 py-2 rounded-full transition-colors shadow-xs"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Open Chat Board
        </button>
      </div>

      <div className="space-y-2.5">
        {twoHourReminders.map((msg) => (
          <div
            key={msg._id}
            className="bg-white border border-amber-200/80 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-xs font-bold text-slate-900">
                  {msg.sender?.name || 'Team Member'}
                </span>
                {msg.sender?.role === 'admin' ? (
                  <span className="text-[10px] font-semibold bg-[#0f294a]/10 text-[#0f294a] px-2 py-0.5 rounded-full">
                    Admin
                  </span>
                ) : (
                  msg.sender?.designation && (
                    <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                      {msg.sender.designation}
                    </span>
                  )
                )}
                {msg.site?.siteName && (
                  <span className="text-[10px] font-semibold text-[#1e3a8a] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                    {msg.site.siteName}
                  </span>
                )}
                <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                  {formatElapsedHours(msg.createdAt)}
                </span>
              </div>
              <p className="text-xs text-slate-700 line-clamp-2">
                {msg.text || 'Sent a site photo attachment'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f294a] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-full transition-colors"
              >
                Reply
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onComplete(msg._id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-full transition-colors"
                title="Mark complete (stops 2h reminder)"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Complete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
