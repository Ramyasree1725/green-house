import React, { useEffect, useState } from 'react';
import {
  Activity, Award, Bell, Bot, CheckCircle2, Cpu, Leaf, ShieldCheck, Sparkles, Trash2, Users,
} from 'lucide-react';
import { api, setAuthToken } from '../services/api';
import { MODULE_NAMES, ROLES_META } from '../config/modules';
import type { AuthSession, ModuleId, RoleId } from '../types/greenloop';

interface ToastFn {
  (msg: string, type?: 'success' | 'error'): void;
}

// 1. Authentication Module
export const AuthModule: React.FC<{
  session: AuthSession | null;
  onAuthenticated: (s: AuthSession) => void;
  onToast: ToastFn;
}> = ({ session, onAuthenticated, onToast }) => {
  const [mode, setMode] = useState<'login' | 'register' | 'otp'>('login');
  const [email, setEmail] = useState('superadmin@greenloop.eco');
  const [password, setPassword] = useState('greenloop123');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91-9876543210');
  const [role, setRole] = useState<RoleId>('citizen');
  const [zone, setZone] = useState('Zone A - Central');
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.auth.login(email, password);
      setAuthToken(res.data.token);
      onAuthenticated(res.data);
      onToast(`Signed in as ${res.data.user.name} (${res.data.roleLabel})`);
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.auth.register({ name, email, phone, role, zone });
      setAuthToken(res.data.token);
      onAuthenticated(res.data);
      onToast(`Registered ${res.data.user.name}`);
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const requestOtp = async () => {
    try {
      const res = await api.auth.requestOtp(email);
      setDevOtpHint(res.data.devOtp);
      onToast(`OTP generated: ${res.data.devOtp}`);
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.auth.verifyOtp(email, otp);
      setAuthToken(res.data.token);
      onAuthenticated(res.data);
      onToast('OTP Verified! Session active.');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex gap-2">
          {(['login', 'register', 'otp'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize ${
                mode === m ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              {m === 'otp' ? 'OTP Login' : m}
            </button>
          ))}
        </div>

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Email</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" required />
            </div>
            <button type="submit" className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
              Sign In to GreenLoop
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3">
            <input placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" required />
            <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" required />
            <input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" required />
            <select value={role} onChange={(e) => setRole(e.target.value as RoleId)} className="w-full rounded-xl border px-3 py-2 text-sm">
              {ROLES_META.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
            <input placeholder="Zone" value={zone} onChange={(e) => setZone(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" required />
            <button type="submit" className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
              Create Account
            </button>
          </form>
        )}

        {mode === 'otp' && (
          <form onSubmit={verifyOtp} className="space-y-4">
            <div className="flex gap-2">
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Account email" className="flex-1 rounded-xl border px-3 py-2 text-sm" />
              <button type="button" onClick={requestOtp} className="rounded-xl bg-emerald-900 px-4 py-2 text-sm font-semibold text-white">
                Send OTP
              </button>
            </div>
            {devOtpHint && <p className="rounded-xl bg-emerald-50 p-2.5 text-xs font-medium text-emerald-800">Local Dev OTP: <strong>{devOtpHint}</strong></p>}
            <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter 6-digit OTP" className="w-full rounded-xl border px-3 py-2 text-sm" required />
            <button type="submit" className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white">
              Verify & Sign In
            </button>
          </form>
        )}
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-emerald-800 p-6 text-white shadow-sm">
        <h3 className="text-lg font-bold">7-Role Instant Switcher</h3>
        <p className="mt-1 text-xs text-emerald-200">Test RBAC permissions and backend JWT parameter passing across all 7 GreenLoop personas.</p>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ROLES_META.map((r) => (
            <button
              key={r.id}
              onClick={async () => {
                const res = await api.auth.switchRole(r.id);
                setAuthToken(res.data.token);
                onAuthenticated(res.data);
                onToast(`Switched role to ${r.label}`);
              }}
              className={`rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                session?.user.role === r.id
                  ? 'border-emerald-300 bg-emerald-500/30 font-bold'
                  : 'border-emerald-700/70 bg-emerald-900/40 hover:bg-emerald-800/70'
              }`}
            >
              <div>{r.label}</div>
              <div className="text-[11px] text-emerald-300">{r.email}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// 3. Dashboard Module
export const DashboardModule: React.FC<{ onNavigate: (id: ModuleId) => void }> = ({ onNavigate }) => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.dashboard.getOverview().then((r) => setData(r.data)).catch(() => {});
  }, []);

  if (!data) return <div className="p-8 text-center text-slate-500">Loading environmental telemetry...</div>;

  const { kpis, categoryBreakdown, recentNotifications, activeRoutes } = data;
  const maxWeight = Math.max(1, ...categoryBreakdown.map((c: any) => c.weightKg));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Waste Tracked', value: `${kpis.totalWasteKg} kg`, sub: `${kpis.diversionRatePct}% landfill diversion` },
          { label: 'CO2e Saved', value: `${kpis.totalCo2SavedKg} kg`, sub: 'Verified recycling offsets' },
          { label: 'Smart Bins Online', value: `${kpis.activeBins}`, sub: `${kpis.overflowBins} overflow alert(s)` },
          { label: 'City Average AQI', value: `${kpis.avgAqi}`, sub: `${kpis.openComplaints} open tickets` },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{card.label}</div>
            <div className="mt-2 text-3xl font-extrabold text-emerald-950">{card.value}</div>
            <div className="mt-1 text-xs text-slate-500">{card.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm lg:col-span-2">
          <h3 className="text-base font-bold text-emerald-950">Waste Stream Breakdown (kg)</h3>
          <div className="mt-4 space-y-3">
            {categoryBreakdown.map((item: any) => (
              <div key={item.category}>
                <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
                  <span>{item.category}</span>
                  <span>{item.weightKg} kg</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-emerald-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-500"
                    style={{ width: `${Math.max(4, (item.weightKg / maxWeight) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-emerald-950">Live Alerts</h3>
            <button onClick={() => onNavigate('notifications')} className="text-xs font-semibold text-emerald-600">View all</button>
          </div>
          <div className="mt-3 space-y-2.5">
            {recentNotifications.map((n: any) => (
              <div key={n.id} className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                <div className="text-xs font-bold text-emerald-950">{n.title}</div>
                <div className="mt-0.5 text-xs text-slate-600">{n.message}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-emerald-950 p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Active EV Collection Corridors</h3>
            <p className="text-xs text-emerald-300">Live route efficiency & fuel savings</p>
          </div>
          <button onClick={() => onNavigate('routes')} className="rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-emerald-950">
            Manage Routes
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {activeRoutes.map((r: any) => (
            <div key={r.id} className="rounded-xl border border-emerald-800 bg-emerald-900/60 p-3.5">
              <div className="text-sm font-bold">{r.name}</div>
              <div className="mt-1 text-xs text-emerald-200">{r.driver} • {r.vehicleId}</div>
              <div className="mt-2 flex justify-between text-xs font-semibold text-emerald-300">
                <span>{r.distanceKm} km</span>
                <span>{r.efficiencyScore}% efficiency</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// 9. AI Waste Classification
export const ClassificationModule: React.FC<{ onToast: ToastFn }> = ({ onToast }) => {
  const [itemName, setItemName] = useState('Clear PET Beverage Bottle');
  const [description, setDescription] = useState('Transparent plastic bottle 1L');
  const [weightKg, setWeightKg] = useState(2.5);
  const [history, setHistory] = useState<any[]>([]);

  const load = () => api.actions.listClassifications().then((r) => setHistory(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleClassify = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.actions.classifyWaste({ itemName, description, weightKg: Number(weightKg) });
      onToast(`AI Classified as ${res.data.detectedCategory} (+${res.data.estimatedPoints} pts)`);
      load();
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form onSubmit={handleClassify} className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-emerald-900">
          <Cpu className="h-5 w-5 text-emerald-600" />
          <h3 className="text-lg font-bold">AI Waste Classifier</h3>
        </div>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Item Name</label>
            <input value={itemName} onChange={(e) => setItemName(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Material Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border px-3 py-2 text-sm" rows={3} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Estimated Weight (kg)</label>
            <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full rounded-xl border px-3 py-2 text-sm" required />
          </div>
          <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
            <Sparkles className="h-4 w-4" /> Classify with FastAPI AI
          </button>
        </div>
      </form>

      <div className="space-y-3 lg:col-span-2">
        {history.map((item) => (
          <div key={item.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
            <div>
              <div className="text-sm font-bold text-emerald-950">{item.itemName}</div>
              <div className="mt-1 text-xs text-slate-600">
                Category: <strong>{item.detectedCategory}</strong> • Bin: <strong>{item.recommendedBin}</strong>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">{item.confidence}% conf</span>
              <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">{item.co2SavedKg} kg CO2</span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">+{item.estimatedPoints} pts</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// 10. Smart Bin Management
export const BinsModule: React.FC<{ onToast: ToastFn }> = ({ onToast }) => {
  const [bins, setBins] = useState<any[]>([]);
  const load = () => api.crud.list('/bins').then((r) => setBins(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const pingBin = async (id: string, fillLevel: number) => {
    try {
      await api.actions.sendBinTelemetry(id, { fillLevel });
      onToast(`Updated ${id} telemetry to ${fillLevel}%`);
      load();
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {bins.map((b) => (
        <div key={b.id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-bold text-emerald-700">{b.id} • {b.zone}</div>
              <h3 className="text-lg font-bold text-emerald-950">{b.location}</h3>
              <p className="text-xs text-slate-500">{b.wasteType} • Temp {b.temperatureC}°C • Battery {b.batteryPct}%</p>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
              b.fillLevel >= 85 ? 'bg-rose-100 text-rose-800' : b.fillLevel >= 70 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
            }`}>
              {b.fillLevel}% Full
            </span>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${b.fillLevel >= 85 ? 'bg-rose-500' : b.fillLevel >= 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
              style={{ width: `${b.fillLevel}%` }}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => pingBin(b.id, 15)} className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100">Empty Bin (15%)</button>
            <button onClick={() => pingBin(b.id, 92)} className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100">Simulate Overflow (92%)</button>
          </div>
        </div>
      ))}
    </div>
  );
};

// 14. Rewards Module
export const RewardsModule: React.FC<{ onToast: ToastFn }> = ({ onToast }) => {
  const [data, setData] = useState<any>(null);
  const load = () => api.actions.getRewards().then((r) => setData(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  if (!data) return <div className="p-8 text-center text-slate-500">Loading rewards...</div>;

  const redeem = async (rewardId: string) => {
    try {
      await api.actions.redeemReward(rewardId);
      onToast('Reward redeemed! Check transaction ledger.');
      load();
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-emerald-900 to-teal-800 p-6 text-white">
        <div>
          <div className="text-xs uppercase tracking-wider text-emerald-200">Available Green Points</div>
          <div className="mt-1 text-4xl font-extrabold">{data.userPoints} pts</div>
        </div>
        <Award className="h-12 w-12 text-emerald-300" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {data.catalog.map((item: any) => (
          <div key={item.id} className="flex flex-col justify-between rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
            <div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">{item.category}</span>
              <h4 className="mt-2 font-bold text-emerald-950">{item.title}</h4>
              <p className="mt-1 text-xs text-slate-500">{item.stock} left in stock</p>
            </div>
            <button
              onClick={() => redeem(item.id)}
              className="mt-4 w-full rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Redeem • {item.pointsCost} pts
            </button>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-emerald-100 bg-white p-5">
          <h3 className="mb-3 font-bold text-emerald-950">Eco Leaderboard</h3>
          <div className="space-y-2">
            {data.leaderboard.map((u: any, idx: number) => (
              <div key={u.id} className="flex items-center justify-between rounded-xl bg-emerald-50/50 px-3 py-2 text-sm">
                <span><strong>#{idx + 1}</strong> {u.name}</span>
                <span className="font-bold text-emerald-700">{u.greenPoints} pts</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-white p-5">
          <h3 className="mb-3 font-bold text-emerald-950">Recent Point Transactions</h3>
          <div className="space-y-2">
            {data.transactions.slice(0, 6).map((t: any) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs">
                <span>{t.description}</span>
                <span className={`font-bold ${t.points >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {t.points >= 0 ? `+${t.points}` : t.points} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// 19. Notifications Module
export const NotificationsModule: React.FC<{ onToast: ToastFn }> = ({ onToast }) => {
  const [items, setItems] = useState<any[]>([]);
  const load = () => api.actions.listNotifications().then((r) => setItems(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-3">
      {items.map((n) => (
        <div key={n.id} className={`flex items-center justify-between rounded-2xl border p-4 ${n.read ? 'bg-white border-slate-100' : 'bg-emerald-50 border-emerald-200'}`}>
          <div className="flex items-start gap-3">
            <Bell className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div>
              <div className="font-bold text-emerald-950">{n.title}</div>
              <div className="text-sm text-slate-600">{n.message}</div>
            </div>
          </div>
          {!n.read && (
            <button
              onClick={async () => {
                await api.actions.markNotificationRead(n.id);
                onToast('Notification marked read');
                load();
              }}
              className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Mark Read
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

// 20. Analytics Module
export const AnalyticsModule: React.FC = () => {
  const [zone, setZone] = useState('all');
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.actions.getAnalytics(zone).then((r) => setData(r.data)).catch(() => {});
  }, [zone]);

  if (!data) return <div className="p-8 text-center text-slate-500">Computing analytics...</div>;

  const maxVal = Math.max(1, ...data.monthlySeries.map((m: any) => m.co2SavedKg));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-emerald-950">Environmental Analytics</h2>
          <p className="text-sm text-slate-600">Zone-filtered recycling recovery and CO2 avoidance trends.</p>
        </div>
        <select value={zone} onChange={(e) => setZone(e.target.value)} className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm">
          <option value="all">All Zones</option>
          <option value="Zone A - Central">Zone A - Central</option>
          <option value="Zone B - North">Zone B - North</option>
          <option value="Zone C - Tech Corridor">Zone C - Tech Corridor</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-emerald-100"><div className="text-xs text-slate-500">Waste Collected</div><div className="text-2xl font-bold text-emerald-950">{data.summary.totalWasteKg} kg</div></div>
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-emerald-100"><div className="text-xs text-slate-500">Recycled</div><div className="text-2xl font-bold text-emerald-700">{data.summary.recycledKg} kg</div></div>
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-emerald-100"><div className="text-xs text-slate-500">Recovery Rate</div><div className="text-2xl font-bold text-teal-700">{data.summary.recoveryRatePct}%</div></div>
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-emerald-100"><div className="text-xs text-slate-500">Revenue</div><div className="text-2xl font-bold text-emerald-950">₹{data.summary.totalRevenueInr}</div></div>
      </div>

      <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
        <h3 className="mb-4 font-bold text-emerald-950">6-Month Collection vs Recycling & CO2 Saved</h3>
        <div className="grid grid-cols-6 items-end gap-3 h-52 pt-4">
          {data.monthlySeries.map((m: any) => (
            <div key={m.month} className="flex flex-col items-center gap-2 h-full justify-end">
              <div className="flex items-end gap-1 h-40 w-full justify-center">
                <div className="w-4 rounded-t bg-emerald-200" style={{ height: `${(m.collectedKg / maxVal) * 100}%` }} title={`Collected: ${m.collectedKg}kg`} />
                <div className="w-4 rounded-t bg-emerald-600" style={{ height: `${(m.recycledKg / maxVal) * 100}%` }} title={`Recycled: ${m.recycledKg}kg`} />
              </div>
              <span className="text-xs font-semibold text-slate-600">{m.month}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// 21. AI Assistant Module
export const AiAssistantModule: React.FC = () => {
  const [messages, setMessages] = useState<{ sender: 'user' | 'ai'; text: string }[]>([
    { sender: 'ai', text: 'Hello! I am GreenLoop AI. Ask me about overflowing bins, AQI pollution alerts, plastic recycling, or route optimization.' },
  ]);
  const [input, setInput] = useState('');

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const prompt = input.trim();
    setMessages((prev) => [...prev, { sender: 'user', text: prompt }]);
    setInput('');
    try {
      const res = await api.actions.chatAssistant(prompt);
      setMessages((prev) => [...prev, { sender: 'ai', text: res.data.reply }]);
    } catch {
      setMessages((prev) => [...prev, { sender: 'ai', text: 'Unable to reach AI endpoint right now.' }]);
    }
  };

  return (
    <div className="flex h-[540px] flex-col rounded-2xl border border-emerald-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-emerald-100 bg-emerald-950 px-5 py-3.5 text-white rounded-t-2xl">
        <Bot className="h-5 w-5 text-emerald-300" />
        <span className="font-bold">GreenLoop Environmental AI Assistant</span>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-5">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xl rounded-2xl px-4 py-2.5 text-sm ${
              m.sender === 'user' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-950'
            }`}>
              {m.text}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-emerald-100 p-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask e.g. 'Which bins are overflowing?' or 'How is AQI in Zone B?'"
          className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        />
        <button type="submit" className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700">Send</button>
      </form>
    </div>
  );
};

// 23. Education Center
export const EducationModule: React.FC<{ onToast: ToastFn }> = ({ onToast }) => {
  const [modules, setModules] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const load = () => api.actions.listEducation().then((r) => setModules(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const submitQuiz = async (id: string) => {
    const selectedIndex = answers[id] ?? 0;
    try {
      const res = await api.actions.completeEducation(id, selectedIndex);
      if (res.data.passed) {
        onToast(`Quiz passed! Awarded ${res.data.pointsAwarded} Green Points.`);
        load();
      } else {
        onToast(res.data.message, 'error');
      }
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      {modules.map((m) => (
        <div key={m.id} className="flex flex-col justify-between rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{m.category} • +{m.pointsReward} pts</span>
            <h3 className="mt-2 text-base font-bold text-emerald-950">{m.title}</h3>
            <p className="mt-2 text-xs font-semibold text-slate-700">{m.quizQuestion}</p>
            <div className="mt-2 space-y-1.5">
              {m.options.map((opt: string, idx: number) => (
                <label key={opt} className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="radio"
                    name={`q-${m.id}`}
                    checked={(answers[m.id] ?? 0) === idx}
                    onChange={() => setAnswers({ ...answers, [m.id]: idx })}
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>
          <button
            onClick={() => submitQuiz(m.id)}
            className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" /> Submit Quiz
          </button>
        </div>
      ))}
    </div>
  );
};

// 24. Community Campaigns
export const CommunityModule: React.FC<{ onToast: ToastFn }> = ({ onToast }) => {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const load = () => api.crud.list('/community').then((r) => setCampaigns(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {campaigns.map((c) => (
        <div key={c.id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{c.zone}</span>
            <span className="text-xs font-medium text-slate-500">{c.date}</span>
          </div>
          <h3 className="mt-2 text-lg font-bold text-emerald-950">{c.title}</h3>
          <p className="mt-1 text-xs text-slate-600">Organizer: {c.organizer} • Target: {c.targetKg} kg</p>
          <div className="mt-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
              <Users className="h-4 w-4" /> {c.participants} volunteers
            </span>
            <button
              onClick={async () => {
                await api.actions.rsvpCampaign(c.id);
                onToast(`Joined "${c.title}" (+30 Green Points)!`);
                load();
              }}
              className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Join Drive
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

// 25. Super Admin Panel
export const SuperAdminModule: React.FC<{ onToast: ToastFn }> = ({ onToast }) => {
  const [data, setData] = useState<any>(null);
  const load = () => api.actions.getSuperAdmin().then((r) => setData(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  if (!data) return <div className="p-8 text-center text-slate-500">Loading Super Admin telemetry...</div>;

  const { config, auditLogs, systemHealth } = data;

  const saveConfig = async (patch: Record<string, unknown>) => {
    try {
      await api.actions.updatePlatformConfig(patch);
      onToast('Platform configuration updated');
      load();
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-emerald-950 p-5 text-white">
          <div className="flex items-center gap-2 text-xs text-emerald-300"><Activity className="h-4 w-4" /> System Health</div>
          <div className="mt-2 text-xl font-bold capitalize">{systemHealth.apiStatus}</div>
          <div className="text-xs text-emerald-200">{systemHealth.storageMode} • Uptime {systemHealth.uptimeSeconds}s</div>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-white p-5">
          <div className="text-xs font-semibold text-slate-500">Bin Overflow Alert Threshold</div>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-2xl font-bold text-emerald-950">{config.binAlertThresholdPct}%</span>
            <button onClick={() => saveConfig({ binAlertThresholdPct: config.binAlertThresholdPct === 85 ? 80 : 85 })} className="rounded-xl bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">Toggle 80/85%</button>
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-white p-5">
          <div className="text-xs font-semibold text-slate-500">AI Auto-Dispatch</div>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-2xl font-bold text-emerald-700">{config.aiAutoDispatch ? 'Enabled' : 'Paused'}</span>
            <button onClick={() => saveConfig({ aiAutoDispatch: !config.aiAutoDispatch })} className="rounded-xl bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">Toggle</button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-100 bg-white p-5">
        <div className="mb-3 flex items-center gap-2 font-bold text-emerald-950">
          <ShieldCheck className="h-5 w-5 text-emerald-600" /> Real-Time Platform Audit Trail
        </div>
        <div className="max-h-72 space-y-2 overflow-y-auto">
          {auditLogs.map((log: any) => (
            <div key={log.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
              <span><strong>{log.actor}</strong> — {log.action}</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">{MODULE_NAMES[log.module as ModuleId]?.name || log.module}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
