import { useState } from 'react';

const RESOURCE_FIELDS = {
  services: [
    { key: 'label', label: 'Service Title', required: true },
    { key: 'desc', label: 'Short Description', required: true },
    { key: 'specValue', label: 'Specialty Tag', required: false },
  ],
  courses: [
    { key: 'label', label: 'Course Title', required: true },
    { key: 'duration', label: 'Duration (e.g. 3 Months)', required: true },
    { key: 'summary', label: 'Summary', required: true },
  ],
  articles: [
    { key: 'title', label: 'Article Title', required: true },
    { key: 'category', label: 'Category', required: true },
    { key: 'date', label: 'Date (e.g. 14 December 2026)', required: true },
    { key: 'excerpt', label: 'Excerpt', required: true },
  ],
  events: [
    { key: 'title', label: 'Event Title', required: true },
    { key: 'status', label: 'Status (upcoming | ongoing | completed)', required: true },
    { key: 'format', label: 'Format (Workshop | Webinar)', required: true },
    { key: 'startDate', label: 'Start Date (YYYY-MM-DD)', required: true },
    { key: 'location', label: 'Location', required: true },
    { key: 'summary', label: 'Summary', required: true },
  ],
  team: [
    { key: 'name', label: 'Full Name', required: true },
    { key: 'role', label: 'Role', required: true },
    { key: 'skills', label: 'Skills (comma separated)', required: true },
  ],
};

export default function AdminCrudPanel({ resource, items, onCreate, onDelete }) {
  const fields = RESOURCE_FIELDS[resource] || [];
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreate(form);
      setForm({});
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs"
      >
        <h3 className="font-display text-base font-bold capitalize text-[#0F172A]">
          Add {resource} item
        </h3>
        <div className="mt-4 space-y-3.5">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="font-display block text-xs font-bold text-[#334155]">
                {f.label}
              </label>
              <input
                type="text"
                required={f.required}
                value={form[f.key] || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#22409A] focus:ring-2 focus:ring-[#BFDBFE]"
              />
            </div>
          ))}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-5 w-full cursor-pointer rounded-xl bg-[#22409A] px-4 py-2.5 font-display text-sm font-bold text-white transition hover:bg-[#2563EB] disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Item'}
        </button>
      </form>

      <div className="space-y-3">
        {(items || []).map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
          >
            <div>
              <h4 className="font-display text-base font-bold text-[#0F172A]">
                {item.title || item.label || item.name}
              </h4>
              <p className="mt-1 text-xs text-[#64748B]">
                {item.desc || item.summary || item.excerpt || item.role}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              className="shrink-0 cursor-pointer rounded-lg bg-[#FEE2E2] px-3 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-[#FECACA]"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
