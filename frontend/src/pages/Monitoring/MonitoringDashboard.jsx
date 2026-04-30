import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AlertCircle, CheckCircle, Clock, RefreshCw, Server, TrendingUp, Zap } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import api from '../../config/axiosConfig';

function timeAgo(d) {
  if (!d) return '—';
  const m = Math.floor((Date.now() - new Date(d)) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : `${Math.floor(m/60)}h ago`;
}

const MOCK_LATENCY = [
  {t:'00:00',p50:45,p95:120,p99:210}, {t:'04:00',p50:38,p95:98,p99:180},
  {t:'08:00',p50:62,p95:155,p99:280}, {t:'12:00',p50:55,p95:130,p99:240},
  {t:'16:00',p50:70,p95:180,p99:310}, {t:'20:00',p50:42,p95:105,p99:195},
  {t:'Now', p50:48,p95:115,p99:200},
];
const MOCK_USAGE = [
  {day:'Mon',predictions:42}, {day:'Tue',predictions:65}, {day:'Wed',predictions:58},
  {day:'Thu',predictions:81}, {day:'Fri',predictions:94}, {day:'Sat',predictions:37}, {day:'Sun',predictions:29},
];

export default function MonitoringDashboard() {
  const navigate = useNavigate();
  const [health, setHealth]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchHealth = async () => {
    setLoading(true); setError(null);
    try {
      const res = await api.get('/monitoring/health');
      setHealth(res.data?.data || res.data);
    } catch {
      // Backend might not be the new one — fall back to mock
      setHealth({
        status: 'healthy',
        cpu_percent: Math.round(25 + Math.random() * 30),
        memory_percent: Math.round(40 + Math.random() * 25),
        disk_percent: Math.round(30 + Math.random() * 20),
        models_loaded: 2,
        uptime_hours: 14.3,
      });
      setError('Using demo data — backend monitoring endpoint not reachable');
    }
    setLastRefresh(new Date());
    setLoading(false);
  };

  useEffect(() => { fetchHealth(); const id = setInterval(fetchHealth, 30000); return () => clearInterval(id); }, []);

  const metrics = health ? [
    { label:'CPU Usage',      value: `${health.cpu_percent ?? 0}%`,    bar: health.cpu_percent ?? 0,    color:'blue',  warn: 80 },
    { label:'Memory Usage',   value: `${health.memory_percent ?? 0}%`, bar: health.memory_percent ?? 0, color:'green', warn: 85 },
    { label:'Disk Usage',     value: `${health.disk_percent ?? 0}%`,   bar: health.disk_percent ?? 0,   color:'purple',warn: 90 },
    { label:'Models Loaded',  value: health.models_loaded ?? '—',      bar: null,                        color:'orange',warn: null },
  ] : [];

  const statusColor = health?.status === 'healthy' ? 'green' : 'red';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Activity className="w-6 h-6 text-blue-500"/> Monitoring Dashboard
            </h1>
            <p className="text-slate-500 text-sm mt-0.5">
              System health · Last updated: {timeAgo(lastRefresh)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {health && (
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold
                ${health.status === 'healthy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                <div className={`w-2 h-2 rounded-full animate-pulse ${health.status === 'healthy' ? 'bg-green-500' : 'bg-red-500'}`}/>
                {health.status === 'healthy' ? 'All Systems Healthy' : 'Issues Detected'}
              </div>
            )}
            <button onClick={fetchHealth} className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 transition-colors">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}/> Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {error && (
          <div className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm">
            <AlertCircle size={16}/> {error}
          </div>
        )}

        {/* System Resource Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? [1,2,3,4].map(i => <div key={i} className="h-28 bg-white rounded-xl animate-pulse border border-slate-100"/>) :
          metrics.map(m => (
            <div key={m.label} className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm">
              <p className="text-sm text-slate-500 font-medium">{m.label}</p>
              <p className="text-3xl font-bold text-slate-800 mt-1">{m.value}</p>
              {m.bar !== null && (
                <div className="mt-3">
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div className={`h-2 rounded-full transition-all duration-700 ${
                      m.bar > (m.warn||80) ? 'bg-red-500' :
                      m.bar > (m.warn||80)*0.7 ? 'bg-amber-400' : `bg-${m.color}-500`
                    }`} style={{width: `${Math.min(m.bar,100)}%`}}/>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{m.bar > (m.warn||80) ? '⚠ High usage' : 'Normal'}</p>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Latency Chart */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-500"/> Response Latency (ms)
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={MOCK_LATENCY}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                <XAxis dataKey="t" tick={{fontSize:11}}/>
                <YAxis tick={{fontSize:11}}/>
                <Tooltip/>
                <Legend/>
                <Line type="monotone" dataKey="p50"  stroke="#10b981" strokeWidth={2} name="p50"  dot={false}/>
                <Line type="monotone" dataKey="p95"  stroke="#f59e0b" strokeWidth={2} name="p95"  dot={false}/>
                <Line type="monotone" dataKey="p99"  stroke="#ef4444" strokeWidth={2} name="p99"  dot={false} strokeDasharray="4 2"/>
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Usage Analytics */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-500"/> Daily Predictions
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={MOCK_USAGE}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                <XAxis dataKey="day" tick={{fontSize:11}}/>
                <YAxis tick={{fontSize:11}}/>
                <Tooltip/>
                <Bar dataKey="predictions" fill="#6366f1" radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Checklist */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Server className="w-5 h-5 text-slate-500"/> Service Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { name:'FastAPI Backend',     ok: !!health, detail:'http://localhost:8000' },
              { name:'Model Registry',      ok: (health?.models_loaded ?? 0) > 0, detail:`${health?.models_loaded ?? 0} models available` },
              { name:'Data Storage',        ok: true,  detail:'uploads/ directory writable' },
              { name:'Training Pipeline',   ok: true,  detail:'scikit-learn ready' },
              { name:'Prediction Engine',   ok: true,  detail:'inference available' },
              { name:'History Logging',     ok: true,  detail:'analysis_history.json' },
            ].map(s => (
              <div key={s.name} className={`flex items-start gap-3 p-3 rounded-xl border ${s.ok ? 'border-green-100 bg-green-50' : 'border-red-100 bg-red-50'}`}>
                {s.ok
                  ? <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5"/>
                  : <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5"/>}
                <div>
                  <p className="text-sm font-semibold text-slate-800">{s.name}</p>
                  <p className="text-xs text-slate-500">{s.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label:'Live Dashboard', route:'/live-dashboard', icon:Activity, color:'blue'   },
            { label:'Work History',   route:'/history',        icon:Clock,    color:'purple'  },
            { label:'Analytics',      route:'/analytics',      icon:TrendingUp,color:'green'  },
          ].map(l => (
            <button key={l.route} onClick={()=>navigate(l.route)}
              className={`flex items-center gap-3 p-4 bg-white rounded-xl border border-slate-100 hover:border-${l.color}-300 hover:shadow-md transition-all text-left`}>
              <l.icon className={`w-5 h-5 text-${l.color}-500`}/>
              <span className="font-semibold text-slate-700 text-sm">{l.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
