import React, { useEffect, useState } from 'react';
import { Leaf, Menu, Radio, Shield, X } from 'lucide-react';
import { api, createRealtimeSocket, MODULE_ORDER, setAuthToken } from './services/api';
import { CRUD_MODULES, MODULE_NAMES, ROLES_META } from './config/modules';
import type { AuthSession, ModuleId, RoleId } from './types/greenloop';
import { ResourceModule } from './components/ResourceModule';
import {
  AiAssistantModule,
  AnalyticsModule,
  AuthModule,
  BinsModule,
  ClassificationModule,
  CommunityModule,
  DashboardModule,
  EducationModule,
  NotificationsModule,
  RewardsModule,
  SuperAdminModule,
} from './components/SpecializedModules';

export function App() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const boot = async () => {
      try {
        const res = await api.auth.switchRole('super_admin');
        setAuthToken(res.data.token);
        setSession(res.data);
      } catch {
        // Backend offline or unavailable
      }
    };
    boot();

    const socket = createRealtimeSocket();
    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));
    socket.on('notification:new', (alert: any) => {
      showToast(`Live Alert: ${alert.title}`);
    });
    return () => {
      socket.disconnect();
    };
  }, []);

  const allowedModules = session?.permissions || MODULE_ORDER;
  const visibleModules = MODULE_ORDER.filter((m) => allowedModules.includes(m));

  const renderModule = () => {
    if (activeModule === 'auth') {
      return <AuthModule session={session} onAuthenticated={setSession} onToast={showToast} />;
    }
    if (activeModule === 'dashboard') return <DashboardModule onNavigate={setActiveModule} />;
    if (activeModule === 'classification') return <ClassificationModule onToast={showToast} />;
    if (activeModule === 'bins') return <BinsModule onToast={showToast} />;
    if (activeModule === 'rewards') return <RewardsModule onToast={showToast} />;
    if (activeModule === 'notifications') return <NotificationsModule onToast={showToast} />;
    if (activeModule === 'analytics') return <AnalyticsModule />;
    if (activeModule === 'ai-assistant') return <AiAssistantModule />;
    if (activeModule === 'education') return <EducationModule onToast={showToast} />;
    if (activeModule === 'community') return <CommunityModule onToast={showToast} />;
    if (activeModule === 'super-admin') return <SuperAdminModule onToast={showToast} />;

    const crudCfg = CRUD_MODULES[activeModule];
    if (crudCfg) {
      return <ResourceModule key={crudCfg.id} config={crudCfg} onToast={showToast} />;
    }
    return null;
  };

  return (
    <div className="flex min-h-screen bg-emerald-50/40">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 transform bg-emerald-950 text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-emerald-900 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-emerald-950">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight">GreenLoop</div>
              <div className="text-[11px] text-emerald-300">25-Module Eco OS</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="h-[calc(100vh-72px)] overflow-y-auto px-3 py-4 space-y-1">
          {visibleModules.map((modId) => {
            const meta = MODULE_NAMES[modId];
            const active = activeModule === modId;
            return (
              <button
                key={modId}
                onClick={() => {
                  setActiveModule(modId);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                  active
                    ? 'bg-emerald-500 font-bold text-emerald-950'
                    : 'text-emerald-100/90 hover:bg-emerald-900/70'
                }`}
              >
                <span>{meta.num}. {meta.name}</span>
                <span className={`text-[10px] ${active ? 'text-emerald-950/80' : 'text-emerald-400'}`}>
                  {meta.group}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 bg-white/95 px-5 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="rounded-xl border border-emerald-200 p-2 lg:hidden">
              <Menu className="h-5 w-5 text-emerald-900" />
            </button>
            <div>
              <h1 className="text-base font-bold text-emerald-950">
                {MODULE_NAMES[activeModule].num}. {MODULE_NAMES[activeModule].name}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className={`inline-flex items-center gap-1 ${socketConnected ? 'text-emerald-600' : 'text-amber-600'}`}>
                  <Radio className="h-3 w-3" /> {socketConnected ? 'Socket.IO Live' : 'Connecting...'}
                </span>
                <span>•</span>
                <span>{session ? `${session.user.name} (${session.roleLabel})` : 'Guest'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-600" />
            <select
              aria-label="Switch Role"
              value={session?.user.role || 'super_admin'}
              onChange={async (e) => {
                const res = await api.auth.switchRole(e.target.value as RoleId);
                setAuthToken(res.data.token);
                setSession(res.data);
                if (!res.data.permissions.includes(activeModule)) setActiveModule('dashboard');
                showToast(`Switched to ${res.data.roleLabel}`);
              }}
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900"
            >
              {ROLES_META.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-7">{renderModule()}</main>
      </div>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-700'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

export default App;
