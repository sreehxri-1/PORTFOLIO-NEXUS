import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Save, X } from 'lucide-react';

function normalizeToFormValue(field, val) {
  if (field.type === 'array') {
    return Array.isArray(val) ? val.join(', ') : val || '';
  }
  if (field.type === 'lines') {
    return Array.isArray(val) ? val.join('\n') : val || '';
  }
  return val ?? field.defaultValue ?? '';
}

function parseFromFormValue(field, raw) {
  if (field.type === 'number') {
    return Number(raw) || 0;
  }
  if (field.type === 'array') {
    return String(raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (field.type === 'lines') {
    return String(raw || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (field.type === 'boolean') {
    return Boolean(raw);
  }
  return raw;
}

export default function CollectionManager({
  title,
  subtitle,
  table,
  items,
  fields,
  onSave,
  onDelete,
  renderSubtitle,
  headerBanner,
  renderRowAction,
}) {
  const [editingItem, setEditingItem] = useState(null);
  const [formState, setFormState] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const openNew = () => {
    const initial = {};
    fields.forEach((f) => {
      initial[f.key] = normalizeToFormValue(f, f.defaultValue);
    });
    setEditingItem({ isNew: true });
    setFormState(initial);
    setFeedback('');
  };

  const openEdit = (item) => {
    const initial = {};
    fields.forEach((f) => {
      initial[f.key] = normalizeToFormValue(f, item[f.key]);
    });
    setEditingItem(item);
    setFormState(initial);
    setFeedback('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const payload = editingItem.isNew ? {} : { id: editingItem.id };
      fields.forEach((f) => {
        payload[f.key] = parseFromFormValue(f, formState[f.key]);
      });
      await onSave(table, payload);
      setEditingItem(null);
      setFeedback('Saved successfully.');
    } catch (err) {
      setFeedback(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id) => {
    if (!window.confirm('Delete this item permanently?')) return;
    try {
      await onDelete(table, id);
    } catch (err) {
      setFeedback(`Delete failed: ${err.message}`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>{title}</h2>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {subtitle}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <Plus size={16} /> Add New
        </button>
      </div>

      {headerBanner}

      {feedback && (
        <div className="tag-pill" style={{ color: 'var(--accent-cyan)', width: 'fit-content' }}>
          {feedback}
        </div>
      )}

      {editingItem && (
        <form onSubmit={handleSubmit} className="glass-card" style={{ padding: '1.5rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>
              {editingItem.isNew ? `Create ${title}` : `Edit Entry`}
            </h3>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0.4rem' }}
              onClick={() => setEditingItem(null)}
            >
              <X size={16} />
            </button>
          </div>

          <div className="form-grid">
            {fields.map((field) => (
              <div key={field.key} className={`field ${field.full ? 'full' : ''}`}>
                <label htmlFor={`cms-${field.key}`}>{field.label}</label>
                {field.type === 'textarea' || field.type === 'lines' ? (
                  <textarea
                    id={`cms-${field.key}`}
                    className="textarea"
                    required={field.required}
                    placeholder={field.placeholder || ''}
                    value={formState[field.key] ?? ''}
                    onChange={(e) => setFormState({ ...formState, [field.key]: e.target.value })}
                  />
                ) : field.type === 'select' ? (
                  <select
                    id={`cms-${field.key}`}
                    className="select"
                    value={formState[field.key] ?? ''}
                    onChange={(e) => setFormState({ ...formState, [field.key]: e.target.value })}
                  >
                    {field.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'boolean' ? (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      id={`cms-${field.key}`}
                      type="checkbox"
                      checked={Boolean(formState[field.key])}
                      onChange={(e) => setFormState({ ...formState, [field.key]: e.target.checked })}
                    />
                    <span>{field.checkboxLabel || 'Enabled'}</span>
                  </label>
                ) : (
                  <input
                    id={`cms-${field.key}`}
                    className="input"
                    type={field.type === 'number' ? 'number' : 'text'}
                    min={field.min}
                    max={field.max}
                    required={field.required}
                    placeholder={field.placeholder || ''}
                    value={formState[field.key] ?? ''}
                    onChange={(e) => setFormState({ ...formState, [field.key]: e.target.value })}
                  />
                )}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setEditingItem(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {items.map((item) => (
          <div key={item.id} className="glass-card admin-list-item">
            <div>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.02rem' }}>
                {item.title || item.name || item.role || item.degree}
              </strong>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem', marginTop: '0.2rem' }}>
                {renderSubtitle ? renderSubtitle(item) : item.category || item.company || item.issuer}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {renderRowAction && renderRowAction(item)}
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '0.45rem 0.8rem', fontSize: '0.82rem' }}
                onClick={() => openEdit(item)}
              >
                <Pencil size={14} /> Edit
              </button>
              <button
                type="button"
                className="btn btn-danger"
                style={{ padding: '0.45rem 0.8rem', fontSize: '0.82rem' }}
                onClick={() => handleRemove(item.id)}
              >
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
