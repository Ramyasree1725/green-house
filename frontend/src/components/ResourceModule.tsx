import React, { useEffect, useState } from 'react';
import { Plus, RefreshCw, Search, Trash2, Sparkles, ShoppingBag } from 'lucide-react';
import type { CrudModuleConfig } from '../types/greenloop';
import { api } from '../services/api';

interface ResourceModuleProps {
  config: CrudModuleConfig;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

const BADGE_STYLES: Record<string, string> = {
  recycled: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-emerald-100 text-emerald-800',
  resolved: 'bg-emerald-100 text-emerald-800',
  verified: 'bg-emerald-100 text-emerald-800',
  paid: 'bg-emerald-100 text-emerald-800',
  active: 'bg-emerald-100 text-emerald-800',
  optimized: 'bg-teal-100 text-teal-800',
  excellent: 'bg-emerald-100 text-emerald-800',
  good: 'bg-green-100 text-green-800',
  carbon_negative: 'bg-emerald-900 text-emerald-100',
  available: 'bg-emerald-100 text-emerald-800',
  processing: 'bg-amber-100 text-amber-800',
  in_progress: 'bg-amber-100 text-amber-800',
  dispatched: 'bg-sky-100 text-sky-800',
  pending: 'bg-slate-100 text-slate-700',
  scheduled: 'bg-sky-100 text-sky-800',
  open: 'bg-orange-100 text-orange-800',
  high: 'bg-orange-100 text-orange-800',
  critical: 'bg-rose-100 text-rose-800',
  hazardous: 'bg-rose-100 text-rose-800',
  moderate_alert: 'bg-amber-100 text-amber-800',
  suspended: 'bg-rose-100 text-rose-800',
};

export const ResourceModule: React.FC<ResourceModuleProps> = ({ config, onToast }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [formState, setFormState] = useState<Record<string, any>>({});

  const initDefaults = () => {
    const defaults: Record<string, any> = {};
    config.fields.forEach((f) => {
      defaults[f.name] = f.defaultValue ?? '';
    });
    setFormState(defaults);
  };

  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await api.crud.list(config.endpoint, { search, status: statusFilter });
      setRows(res.data || []);
    } catch (err: any) {
      onToast(err.message || 'Failed to load data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initDefaults();
    fetchRows();
  }, [config.id]);

  useEffect(() => {
    const timer = setTimeout(fetchRows, 250);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {};
      config.fields.forEach((f) => {
        payload[f.name] = f.type === 'number' ? Number(formState[f.name]) : formState[f.name];
      });
      await api.crud.create(config.endpoint, payload);
      onToast(`${config.title}: record saved`);
      setShowForm(false);
      initDefaults();
      fetchRows();
    } catch (err: any) {
      onToast(err.message || 'Validation failed', 'error');
    }
  };

  const handleStatusChange = async (id: string, nextStatus: string) => {
    try {
      await api.crud.update(config.endpoint, id, { status: nextStatus });
      onToast(`Updated status to ${nextStatus}`);
      fetchRows();
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const handleExtraAction = async (row: any) => {
    try {
      if (config.id === 'routes') {
        await api.actions.optimizeRoute(row.id);
        onToast(`AI optimized route "${row.name}"`);
      } else if (config.id === 'marketplace') {
        await api.actions.orderMarketplace(row.id, { quantityKg: Math.min(100, row.quantityKg), paymentMethod: 'UPI / Corporate' });
        onToast(`Purchased ${Math.min(100, row.quantityKg)}kg of ${row.material}`);
      }
      fetchRows();
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.crud.remove(config.endpoint, id);
      onToast('Record removed');
      fetchRows();
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-emerald-950">{config.title}</h2>
          <p className="text-sm text-slate-600">{config.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchRows}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          <button
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" /> {config.createLabel}
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-base font-semibold text-emerald-950">New {config.title} Entry</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {config.fields.map((field) => (
              <div key={field.name}>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {field.label}
                </label>
                {field.type === 'select' ? (
                  <select
                    value={formState[field.name] ?? ''}
                    onChange={(e) => setFormState({ ...formState, [field.name]: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    {field.options?.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type}
                    required={field.required}
                    placeholder={field.placeholder}
                    value={formState[field.name] ?? ''}
                    onChange={(e) => setFormState({ ...formState, [field.name]: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Submit Parameters
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${config.title.toLowerCase()}...`}
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
        {config.statusOptions && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {config.statusOptions.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-emerald-100 text-left text-sm">
            <thead className="bg-emerald-950 text-xs uppercase tracking-wider text-emerald-100">
              <tr>
                {config.columns.map((col) => (
                  <th key={col.key} className="px-4 py-3 font-semibold">{col.label}</th>
                ))}
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={config.columns.length + 1} className="px-4 py-8 text-center text-slate-500">
                    Loading records from backend...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={config.columns.length + 1} className="px-4 py-8 text-center text-slate-500">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="hover:bg-emerald-50/40">
                    {config.columns.map((col) => {
                      const val = row[col.key];
                      const badgeCls = BADGE_STYLES[String(val)] || 'bg-emerald-50 text-emerald-800';
                      return (
                        <td key={col.key} className="whitespace-nowrap px-4 py-3 text-slate-700">
                          {col.badge ? (
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeCls}`}>
                              {String(val)}
                            </span>
                          ) : (
                            <span>
                              {String(val ?? '-')}
                              {col.suffix || ''}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {config.statusOptions && (
                          <select
                            aria-label="Update status"
                            value={row.status || config.statusOptions[0]}
                            onChange={(e) => handleStatusChange(row.id, e.target.value)}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-700"
                          >
                            {config.statusOptions.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        )}
                        {config.extraActionLabel && (
                          <button
                            onClick={() => handleExtraAction(row)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-200"
                          >
                            {config.id === 'routes' ? <Sparkles className="h-3.5 w-3.5" /> : <ShoppingBag className="h-3.5 w-3.5" />}
                            {config.extraActionLabel}
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(row.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
