import { API_BASE } from '../../utils/api';

export default function AdminSubmissionsPanel({
  type,
  items,
  onUpdateStatus,
  onDelete,
}) {
  if (!items || items.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#64748B]">
        No {type === 'admissions' ? 'admission applications' : 'contact messages'} yet.
      </div>
    );
  }

  if (type === 'admissions') {
    return (
      <div className="space-y-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:flex-row sm:items-center"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-bold text-[#0F172A]">{item.name}</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                    item.status === 'approved'
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : item.status === 'rejected'
                        ? 'bg-[#FEE2E2] text-[#991B1B]'
                        : 'bg-[#FEF9C3] text-[#854D0E]'
                  }`}
                >
                  {item.status}
                </span>
              </div>
              <p className="text-xs text-[#475569]">
                {item.phone} {item.email ? `· ${item.email}` : ''} · {item.shift} · {item.mode}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(item.courses || []).map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#22409A]"
                  >
                    {c}
                  </span>
                ))}
              </div>
              {item.receiptPath && (
                <a
                  href={`${API_BASE}${item.receiptPath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block pt-1 text-xs font-semibold text-[#22409A] underline"
                >
                  View Uploaded Receipt ({item.receiptFormat || 'File'})
                </a>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdateStatus(item.id, 'approved')}
                className="cursor-pointer rounded-lg bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#15803D]"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(item.id, 'rejected')}
                className="cursor-pointer rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] hover:border-[#DC2626] hover:text-[#DC2626]"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="cursor-pointer rounded-lg bg-[#FEE2E2] px-3 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-[#FECACA]"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:flex-row sm:items-start"
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base font-bold text-[#0F172A]">{item.name}</h3>
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#22409A]">
                {item.service || 'General'}
              </span>
              <span className="text-[11px] font-semibold uppercase text-[#64748B]">
                {item.status}
              </span>
            </div>
            <p className="text-xs text-[#475569]">
              {item.email} {item.phone ? `· ${item.phone}` : ''}
            </p>
            <p className="pt-1 text-sm leading-relaxed text-[#1E293B]">{item.message}</p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {item.status === 'unread' && (
              <button
                type="button"
                onClick={() => onUpdateStatus(item.id, 'read')}
                className="cursor-pointer rounded-lg bg-[#22409A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2563EB]"
              >
                Mark Read
              </button>
            )}
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              className="cursor-pointer rounded-lg bg-[#FEE2E2] px-3 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-[#FECACA]"
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
