import { useEffect, useState, useRef, useCallback } from 'react';
import {
  Send,
  ImagePlus,
  X,
  Trash2,
  MessageSquare,
  Building2,
  ShieldCheck,
  AtSign,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ChatBoard({ onMessagesChange }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const [text, setText] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [sending, setSending] = useState(false);
  const [sendNotice, setSendNotice] = useState('');
  const [sendError, setSendError] = useState('');
  const [loading, setLoading] = useState(true);
  const [lightboxImage, setLightboxImage] = useState('');

  const fileInputRef = useRef(null);
  const bottomRef = useRef(null);

  const fetchMessages = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/chat', { params: { markRead: 'true' } });
      setMessages(res.data);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    api
      .get('/chat/members')
      .then((res) => setMembers(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchMessages();
    const timer = setInterval(() => fetchMessages(true), 5000);
    return () => clearInterval(timer);
  }, [fetchMessages]);

  useEffect(() => {
    onMessagesChange?.(messages.length);
  }, [messages.length, onMessagesChange]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        setImagePreview(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() && !imagePreview) return;
    setSendError('');
    setSending(true);
    try {
      const res = await api.post('/chat', {
        text,
        image: imagePreview,
        recipientId: selectedRecipientId || null,
      });
      setMessages((prev) => [...prev, res.data]);
      setText('');
      setImagePreview('');
      const tagged = members.find((m) => m._id === selectedRecipientId);
      setSendNotice(
        tagged
          ? `Sent! Notification reminder delivered to ${tagged.name}.`
          : 'Message sent & team notification updated.'
      );
      setTimeout(() => setSendNotice(''), 3500);
    } catch (err) {
      setSendError(err.response?.data?.message || 'Could not send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    await api.delete(`/chat/${id}`);
    setMessages((prev) => prev.filter((m) => m._id !== id));
  };

  const handleComplete = async (id) => {
    const res = await api.patch(`/chat/${id}/complete`);
    setMessages((prev) => prev.map((m) => (m._id === id ? res.data : m)));
  };

  const formatTime = (t) =>
    t
      ? new Date(t).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl shadow-xs flex flex-col h-[calc(100dvh-13.5rem)] sm:h-[calc(100vh-13.5rem)] min-h-[400px] sm:min-h-[520px] overflow-hidden">
      {/* Top Chat Header */}
      <div className="px-3.5 sm:px-5 py-3 sm:py-3.5 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0f294a] to-[#1e3a8a] text-white flex items-center justify-center shadow-xs shrink-0">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Team &amp; Site Chat Board</h2>
            <p className="text-[11px] text-slate-500">
              Direct communication between Admin &amp; all site users (text &amp; site photos)
            </p>
          </div>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3.5 sm:space-y-4 bg-[#f8fafd]">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400">Loading messages...</div>
        ) : messages.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#0f294a]/10 text-[#0f294a] flex items-center justify-center">
              <MessageSquare className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">No messages yet</p>
            <p className="text-xs text-slate-400">
              Start a conversation or share a site photo with your team below.
            </p>
          </div>
        ) : (
          messages.map((msg, msgIdx) => {
            const isMine = msg.sender?._id === user?._id;
            const isSenderAdmin = msg.sender?.role === 'admin';
            const canDelete = isMine || user?.role === 'admin';
            const hasRepliedAfter = messages
              .slice(msgIdx + 1)
              .some((later) => later.sender?._id === user?._id);
            const isTwoHoursOverdue =
              !isMine &&
              !msg.isCompleted &&
              !hasRepliedAfter &&
              Date.now() - new Date(msg.createdAt).getTime() >= 2 * 60 * 60 * 1000;

            return (
              <div
                key={msg._id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                {/* Sender & Meta */}
                <div className="flex items-center gap-2 mb-1 px-1">
                  <span className="text-[11px] font-bold text-slate-700">
                    {isMine ? 'You' : msg.sender?.name || 'Team Member'}
                  </span>
                  {isSenderAdmin ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold bg-[#0f294a]/10 text-[#0f294a] px-2 py-0.5 rounded-full">
                      <ShieldCheck className="w-3 h-3" />
                      Admin
                    </span>
                  ) : (
                    msg.sender?.designation && (
                      <span className="text-[10px] font-medium text-slate-500 bg-slate-200/70 px-2 py-0.5 rounded-full">
                        {msg.sender.designation}
                      </span>
                    )
                  )}
                  {msg.site && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1e3a8a] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                      <Building2 className="w-2.5 h-2.5" />
                      {msg.site.siteName}
                    </span>
                  )}
                  {msg.recipient && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#0f294a] bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-full">
                      <AtSign className="w-2.5 h-2.5" />
                      {msg.recipient.name}
                    </span>
                  )}
                  {msg.isCompleted && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      Completed
                    </span>
                  )}
                  {isTwoHoursOverdue && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                      <Clock className="w-2.5 h-2.5" />
                      2h+ Reply Reminder
                    </span>
                  )}
                </div>

                {/* Bubble */}
                <div
                  className={`group relative max-w-[82%] sm:max-w-[65%] rounded-2xl px-4 py-2.5 shadow-xs ${
                    isMine
                      ? 'bg-gradient-to-br from-[#0f294a] to-[#1e3a8a] text-white rounded-tr-sm'
                      : 'bg-white border border-slate-200/80 text-slate-800 rounded-tl-sm'
                  }`}
                >
                  {msg.image && (
                    <img
                      src={msg.image}
                      alt="Chat attachment"
                      onClick={() => setLightboxImage(msg.image)}
                      className="max-h-60 rounded-xl mb-2 cursor-pointer object-cover border border-black/10 hover:opacity-95 transition-opacity"
                    />
                  )}
                  {msg.text && (
                    <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                      {msg.text}
                    </p>
                  )}

                  <div
                    className={`flex items-center justify-end gap-1.5 mt-1 text-[10px] ${
                      isMine ? 'text-blue-200' : 'text-slate-400'
                    }`}
                  >
                    <span>{formatTime(msg.createdAt)}</span>
                    {isMine && (() => {
                      const readers = (msg.readBy || []).filter((r) => r._id !== user?._id);
                      const totalOthers = members.filter((m) => m._id !== user?._id).length;

                      const isAllSeen = msg.recipient
                        ? readers.some((r) => r._id === msg.recipient._id)
                        : totalOthers > 0 && readers.length >= totalOthers;

                      const isDeliveredOrPartial = !msg.recipient && readers.length > 0 && !isAllSeen;

                      const seenTitle = isAllSeen
                        ? msg.recipient
                          ? `Seen by ${msg.recipient.name}`
                          : 'Seen by all team members'
                        : isDeliveredOrPartial
                        ? `Seen by ${readers.length} of ${totalOthers} (${readers
                            .map((r) => r.name)
                            .join(', ')})`
                        : 'Sent (not seen yet)';

                      return (
                        <span
                          title={seenTitle}
                          className={`inline-flex items-center ${
                            isAllSeen ? 'text-sky-300' : 'text-blue-200/70'
                          }`}
                        >
                          {isAllSeen || isDeliveredOrPartial ? (
                            <CheckCheck className="w-3.5 h-3.5" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                        </span>
                      );
                    })()}
                    {!msg.isCompleted && (
                      <button
                        type="button"
                        onClick={() => handleComplete(msg._id)}
                        className={`inline-flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity ${
                          isMine ? 'hover:text-emerald-300' : 'hover:text-emerald-600'
                        }`}
                        title="Mark conversation complete (stops 2h reminder)"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(msg._id)}
                        className={`opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity ${
                          isMine ? 'hover:text-red-300' : 'hover:text-red-500'
                        }`}
                        title="Delete message"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                    {msg.isCompleted && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      Completed
                    </span>
                  )}
                  {isTwoHoursOverdue && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                      <Clock className="w-2.5 h-2.5" />
                      2h+ Reply Reminder
                    </span>
                  )}
                </div>
                  {msg.isCompleted && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      Completed
                    </span>
                  )}
                  {isTwoHoursOverdue && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                      <Clock className="w-2.5 h-2.5" />
                      2h+ Reply Reminder
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="p-4 border-t border-slate-200/80 bg-white space-y-2.5"
      >
        {sendError && (
          <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {sendError}
          </div>
        )}
        {sendNotice && (
          <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
            {sendNotice}
          </div>
        )}
        {imagePreview && (
          <div className="relative inline-block">
            <img
              src={imagePreview}
              alt="Preview"
              className="h-20 rounded-xl border border-slate-200 object-cover"
            />
            <button
              type="button"
              onClick={() => setImagePreview('')}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md hover:bg-red-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center gap-2">
          <select
            value={selectedRecipientId}
            onChange={(e) => setSelectedRecipientId(e.target.value)}
            className="w-full lg:w-52 text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 sm:py-2.5 bg-slate-50 text-[#0f294a] shrink-0"
          >
            <option value="">To: All Team</option>
            {members
              .filter((m) => m._id !== user?._id)
              .map((m) => (
                <option key={m._id} value={m._id}>
                  @{m.name} ({m.designation || m.role})
                </option>
              ))}
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            className="hidden"
          />

          <div className="flex items-center gap-2 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#0f294a] hover:text-white text-[#0f294a] transition-colors shrink-0"
              title="Attach site photo / image"
            >
              <ImagePlus className="w-5 h-5" />
            </button>

            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 min-w-0 text-sm border border-slate-200 rounded-xl px-3 py-2 sm:px-3.5 sm:py-2.5 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]"
            />

            <button
              type="submit"
              disabled={sending || (!text.trim() && !imagePreview)}
              className="inline-flex items-center gap-1.5 bg-[#0f294a] hover:bg-[#1e3a8a] disabled:bg-[#0f294a]/80 text-white text-xs sm:text-sm font-semibold px-3.5 sm:px-5 py-2.5 rounded-xl shadow-md shadow-blue-950/20 transition-all shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? 'Sending...' : 'Send'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Lightbox for Full-Size Image */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImage('')}
        >
          <button
            type="button"
            onClick={() => setLightboxImage('')}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Full size"
            className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
