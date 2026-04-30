import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    Activity, AlertCircle, BarChart2, BarChart3, Box,
    CheckCircle2, ChevronRight, Cpu, Database, Download,
    Eye, Filter, GitBranch, HardDrive, Layers, LayoutDashboard,
    Loader2, MemoryStick, Play, RefreshCw, Server, Sparkles,
    TrendingUp, Trophy, Upload, Wifi, WifiOff, Zap
} from 'lucide-react';
import {
    Area, AreaChart, CartesianGrid, Cell, Legend, Pie, PieChart,
    RadarChart, PolarGrid, PolarAngleAxis, Radar,
    ResponsiveContainer, Tooltip, XAxis, YAxis,
    BarChart, Bar, ScatterChart, Scatter
} from 'recharts';
import { useLocation } from 'react-router-dom';

import api from '../../config/axiosConfig';

// ── colour tokens ────────────────────────────────────────────────────────────
const COLORS = ['#6366f1', '#06b6d4', '#f59e0b', '#10b981', '#f43f5e', '#8b5cf6'];
const GRADIENT_STOPS = [
    ['#6366f1', '#818cf8'],
    ['#06b6d4', '#67e8f9'],
    ['#f59e0b', '#fcd34d'],
    ['#10b981', '#6ee7b7'],
    ['#f43f5e', '#fb7185'],
];

// ── shared tooltip ───────────────────────────────────────────────────────────
const DarkTip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 10, padding: '10px 14px' }}>
            {label && <p style={{ color: '#94a3b8', fontSize: 11, marginBottom: 4 }}>{label}</p>}
            {payload.map((p, i) => (
                <p key={i} style={{ color: p.color || '#f1f5f9', fontSize: 12, fontWeight: 600, margin: '2px 0' }}>
                    {p.name}: {typeof p.value === 'number' ? p.value.toFixed(3) : p.value}
                </p>
            ))}
        </div>
    );
};

// ── live CPU/RAM sparkline data ───────────────────────────────────────────────
function useLiveSparkline(value, maxPoints = 30) {
    const [series, setSeries] = useState(() => Array(maxPoints).fill({ t: 0, v: 0 }));
    useEffect(() => {
        if (value == null) return;
        setSeries(prev => [...prev.slice(1), { t: Date.now(), v: value }]);
    }, [value]);
    return series;
}

// ─────────────────────────────────────────────────────────────────────────────
// TAB CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────
const TABS = [
    { id: 'live', label: 'Live Monitor', icon: Activity },
    { id: 'clean', label: 'Clean Data Insights', icon: Database },
    { id: 'model', label: 'Model Perfect Fit', icon: Trophy },
];

// ─────────────────────────────────────────────────────────────────────────────
export default function LiveDashboard() {
    const [activeTab, setActiveTab] = useState('live');
    const [stats, setStats] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [error, setError] = useState(null);

    const fetchStats = useCallback(async () => {
        try {
            const res = await api.get('/live-dash/stats');
            setStats(res.data);
            setIsConnected(true);
            setError(null);
        } catch (e) {
            setIsConnected(false);
            setError(e.response?.data?.detail || e.message);
        }
    }, []);

    useEffect(() => {
        fetchStats();
        const id = setInterval(fetchStats, 4000);
        return () => clearInterval(id);
    }, [fetchStats]);

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
            fontFamily: "'Inter', system-ui, sans-serif",
            color: '#f1f5f9',
        }}>
            {/* ── Header ── */}
            <div style={{
                background: 'rgba(15,23,42,0.9)',
                backdropFilter: 'blur(20px)',
                borderBottom: '1px solid rgba(99,102,241,0.3)',
                padding: '20px 32px',
                position: 'sticky', top: 64, zIndex: 30,
            }}>
                <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div style={{
                            width: 44, height: 44, borderRadius: 12,
                            background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 0 20px rgba(99,102,241,0.5)',
                        }}>
                            <LayoutDashboard size={22} color="white" />
                        </div>
                        <div>
                            <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, background: 'linear-gradient(90deg,#818cf8,#67e8f9)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                                Live Intelligence Dashboard
                            </h1>
                            <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Real-time ML monitoring & analytics</p>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {/* connection badge */}
                        <div style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            padding: '6px 14px', borderRadius: 999,
                            background: isConnected ? 'rgba(16,185,129,0.15)' : 'rgba(244,63,94,0.15)',
                            border: `1px solid ${isConnected ? 'rgba(16,185,129,0.4)' : 'rgba(244,63,94,0.4)'}`,
                            fontSize: 12, fontWeight: 600,
                            color: isConnected ? '#34d399' : '#f87171',
                        }}>
                            {isConnected
                                ? <><Wifi size={13} /> Live</>
                                : <><WifiOff size={13} /> Offline</>}
                        </div>

                        {stats && (
                            <div style={{ display: 'flex', gap: 24, marginLeft: 8 }}>
                                <StatPill label="CPU" value={`${stats.system.cpu_percent}%`} color="#6366f1" />
                                <StatPill label="RAM" value={`${stats.system.memory_percent}%`} color="#06b6d4" />
                                <StatPill label="Files" value={stats.project.datasets_available} color="#f59e0b" />
                            </div>
                        )}
                    </div>
                </div>

                {/* ── Tabs ── */}
                <div style={{ maxWidth: 1400, margin: '16px auto 0', display: 'flex', gap: 4 }}>
                    {TABS.map(tab => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 8,
                                    padding: '8px 20px', borderRadius: 10, border: 'none', cursor: 'pointer',
                                    fontSize: 13, fontWeight: 600, transition: 'all 0.2s',
                                    background: active ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'rgba(255,255,255,0.05)',
                                    color: active ? 'white' : '#94a3b8',
                                    boxShadow: active ? '0 4px 15px rgba(99,102,241,0.4)' : 'none',
                                }}
                            >
                                <Icon size={15} />
                                {tab.label}
                                {tab.id === 'live' && isConnected && (
                                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#34d399', animation: 'pulse 2s infinite' }} />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── Body ── */}
            <div style={{ maxWidth: 1400, margin: '0 auto', padding: '32px 32px 64px' }}>
                {activeTab === 'live' && <LiveMonitorTab stats={stats} isConnected={isConnected} error={error} />}
                {activeTab === 'clean' && <CleanDataTab datasets={stats?.project?.datasets || []} />}
                {activeTab === 'model' && <ModelFitTab datasets={stats?.project?.datasets || []} />}
            </div>

            <style>{`
                @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
                @keyframes spin { to { transform: rotate(360deg); } }
                @keyframes fadeIn { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:none} }
                .live-card { animation: fadeIn 0.4s ease both; }
            `}</style>
        </div>
    );
}

// ── small stat pill ──────────────────────────────────────────────────────────
function StatPill({ label, value, color }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1 }}>{label}</span>
            <span style={{ fontSize: 15, fontWeight: 700, color }}>{value}</span>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// TAB 1 – Live Monitor
// ─────────────────────────────────────────────────────────────────────────────
// Demo data shown when backend is offline
const DEMO_STATS = {
    system: { cpu_percent: 34.2, memory_percent: 58.7, memory_used_gb: 9.4, disk_percent: 42, disk_percent_free: 58 },
    project: { datasets_available: 0, datasets: [] },
};

function LiveMonitorTab({ stats, isConnected, error }) {
    // Use real data if connected, otherwise fall back to demo so the page is never blank
    const display = stats || DEMO_STATS;
    const isDemoMode = !stats;

    const cpuSeries = useLiveSparkline(display?.system?.cpu_percent);
    const ramSeries = useLiveSparkline(display?.system?.memory_percent);

    const diskData = [
        { name: 'Used', value: display.system.disk_percent },
        { name: 'Free', value: 100 - display.system.disk_percent },
    ];

    return (
        <div style={{ display: 'grid', gap: 24 }}>
            {/* Offline banner */}
            {isDemoMode && (
                <div style={{
                    padding: '10px 16px', borderRadius: 12,
                    background: 'rgba(245,158,11,0.15)',
                    border: '1px solid rgba(245,158,11,0.35)',
                    display: 'flex', alignItems: 'center', gap: 10,
                    fontSize: 13, color: '#fbbf24',
                }}>
                    <WifiOff size={15}/>
                    <span>
                        <strong>Backend offline</strong> — showing demo data.
                        Start it with: <code style={{background:'rgba(255,255,255,0.1)', padding:'1px 6px', borderRadius:4, fontFamily:'monospace', fontSize:11}}>cd backend && python main.py</code>
                    </span>
                </div>
            )}

            {/* KPI row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 16 }}>
                {[
                    { label: 'CPU Usage', value: `${display.system.cpu_percent}%`, sub: isDemoMode ? 'Demo data' : 'Real-time', icon: Cpu, grad: ['#6366f1', '#818cf8'] },
                    { label: 'Memory', value: `${display.system.memory_percent}%`, sub: `${display?.system?.memory_used_gb ?? '—'} GB used`, icon: MemoryStick, grad: ['#06b6d4', '#67e8f9'] },
                    { label: 'Disk', value: `${display.system.disk_percent}%`, sub: 'Storage utilisation', icon: HardDrive, grad: ['#f59e0b', '#fcd34d'] },
                    { label: 'Datasets', value: display?.project?.datasets_available ?? 0, sub: 'Uploaded files', icon: Database, grad: ['#10b981', '#6ee7b7'] },
                ].map((kpi, i) => {
                    const Icon = kpi.icon;
                    return (
                        <div key={i} className="live-card" style={{
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            borderRadius: 16, padding: '20px 24px',
                            display: 'flex', flexDirection: 'column', gap: 12,
                            animationDelay: `${i * 0.07}s`,
                        }}>
                            <div style={{
                                width: 40, height: 40, borderRadius: 10,
                                background: `linear-gradient(135deg, ${kpi.grad[0]}, ${kpi.grad[1]})`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                boxShadow: `0 4px 12px ${kpi.grad[0]}44`,
                            }}>
                                <Icon size={18} color="white" />
                            </div>
                            <div>
                                <div style={{ fontSize: 26, fontWeight: 800, color: kpi.grad[0] }}>{kpi.value}</div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: '#cbd5e1' }}>{kpi.label}</div>
                                <div style={{ fontSize: 11, color: '#64748b' }}>{kpi.sub}</div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Sparklines row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <GlassCard title="CPU History" icon={<Cpu size={16} color="#818cf8" />} delay={0}>
                    <ResponsiveContainer width="100%" height={180}>
                        <AreaChart data={cpuSeries} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
                            <defs>
                                <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.6} />
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                            <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                            <Tooltip content={<DarkTip />} />
                            <Area type="monotone" dataKey="v" stroke="#6366f1" fill="url(#cpuGrad)" strokeWidth={2} dot={false} name="CPU %" />
                        </AreaChart>
                    </ResponsiveContainer>
                </GlassCard>

                <GlassCard title="RAM History" icon={<MemoryStick size={16} color="#67e8f9" />} delay={0.1}>
                    <ResponsiveContainer width="100%" height={180}>
                        <AreaChart data={ramSeries} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
                            <defs>
                                <linearGradient id="ramGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.6} />
                                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                            <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                            <Tooltip content={<DarkTip />} />
                            <Area type="monotone" dataKey="v" stroke="#06b6d4" fill="url(#ramGrad)" strokeWidth={2} dot={false} name="RAM %" />
                        </AreaChart>
                    </ResponsiveContainer>
                </GlassCard>
            </div>

            {/* Disk pie + Dataset list */}
            <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20 }}>
                <GlassCard title="Disk Usage" icon={<HardDrive size={16} color="#fcd34d" />} delay={0.2}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 8 }}>
                        <PieChart width={200} height={160}>
                            <Pie data={diskData} cx={100} cy={80} innerRadius={45} outerRadius={75} dataKey="value" startAngle={90} endAngle={-270}>
                                {diskData.map((_, i) => (
                                    <Cell key={i} fill={i === 0 ? '#f59e0b' : 'rgba(255,255,255,0.08)'} />
                                ))}
                            </Pie>
                        </PieChart>
                        <div style={{ textAlign: 'center', marginTop: -12 }}>
                            <div style={{ fontSize: 26, fontWeight: 800, color: '#f59e0b' }}>{display?.system?.disk_percent ?? 0}%</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>Storage Used</div>
                        </div>
                    </div>
                </GlassCard>

                <GlassCard title="Available Datasets" icon={<Database size={16} color="#6ee7b7" />} delay={0.3}>
                    {display?.project?.datasets?.length ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 8 }}>
                            {display.project.datasets.map((f, i) => (
                                <div key={i} style={{
                                    padding: '6px 14px', borderRadius: 8,
                                    background: `${COLORS[i % COLORS.length]}22`,
                                    border: `1px solid ${COLORS[i % COLORS.length]}44`,
                                    fontSize: 12, fontWeight: 600,
                                    color: COLORS[i % COLORS.length],
                                    display: 'flex', alignItems: 'center', gap: 6,
                                }}>
                                    <Database size={11} /> {f}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ color: '#64748b', fontSize: 13, paddingTop: 8, textAlign: 'center' }}>
                            No datasets uploaded yet — go to <strong>Upload Data</strong> to get started.
                        </div>
                    )}
                </GlassCard>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// TAB 2 – Clean Data Insights
// ─────────────────────────────────────────────────────────────────────────────
function CleanDataTab({ datasets }) {
    const [selected, setSelected] = useState('');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState(null);
    const [activeCol, setActiveCol] = useState(null);
    const [activeChart, setActiveChart] = useState('histogram');

    const handleLoad = async () => {
        if (!selected) return;
        setLoading(true); setErr(null); setData(null); setActiveCol(null);
        try {
            const res = await api.get(`/live-dash/clean-data-viz?filename=${encodeURIComponent(selected)}`);
            const json = res.data;
            setData(json);
            const firstCol = Object.keys(json.histograms || {})[0];
            setActiveCol(firstCol || null);
        } catch (e) {
            setErr(e.response?.data?.detail || e.message);
        } finally {
            setLoading(false);
        }
    };

    const histData = data && activeCol
        ? (data.histograms[activeCol]?.bins || []).map((b, i) => ({
            bin: b.toFixed(2), count: data.histograms[activeCol].counts[i]
        }))
        : [];

    const boxData = data && activeCol && data.boxplots[activeCol]
        ? [
            { metric: 'Min', value: data.boxplots[activeCol].min },
            { metric: 'Q1', value: data.boxplots[activeCol].q1 },
            { metric: 'Median', value: data.boxplots[activeCol].median },
            { metric: 'Q3', value: data.boxplots[activeCol].q3 },
            { metric: 'Max', value: data.boxplots[activeCol].max },
        ]
        : [];

    const scatterData = data?.scatter?.points?.slice(0, 200) || [];

    const chartTypes = [
        { id: 'histogram', label: 'Distribution (Histogram)', icon: BarChart2 },
        { id: 'boxplot', label: 'Box-Plot Stats', icon: Box },
        { id: 'scatter', label: 'Scatter Plot', icon: GitBranch },
    ];

    return (
        <div style={{ display: 'grid', gap: 24 }}>
            {/* Dataset selector */}
            <GlassCard title="Select Dataset" icon={<Database size={16} color="#67e8f9" />}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', paddingTop: 8, flexWrap: 'wrap' }}>
                    <select
                        value={selected}
                        onChange={e => setSelected(e.target.value)}
                        style={{
                            flex: 1, minWidth: 220, padding: '10px 14px', borderRadius: 10,
                            background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)',
                            color: '#f1f5f9', fontSize: 13, outline: 'none',
                        }}
                    >
                        <option value="">— choose a file —</option>
                        {datasets.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <ActionBtn onClick={handleLoad} disabled={!selected || loading} icon={loading ? Loader2 : Eye} spin={loading}>
                        {loading ? 'Analysing…' : 'Visualise Clean Data'}
                    </ActionBtn>
                </div>
                {err && <div style={{ marginTop: 10, color: '#f87171', fontSize: 12 }}>⚠ {err}</div>}
            </GlassCard>

            {data && (
                <>
                    {/* Cleaning Report badges */}
                    <GlassCard title="Cleaning Report" icon={<CheckCircle2 size={16} color="#34d399" />} delay={0.05}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, paddingTop: 8 }}>
                            {[
                                { label: 'Rows Before', value: data.cleaning_report.rows_before, col: '#6366f1' },
                                { label: 'Rows After', value: data.cleaning_report.rows_after, col: '#10b981' },
                                { label: 'Duplicates Removed', value: data.cleaning_report.duplicates_removed, col: '#f59e0b' },
                                { label: 'Nulls Filled', value: data.cleaning_report.nulls_filled, col: '#06b6d4' },
                                { label: 'Numeric Cols', value: data.cleaning_report.numeric_columns.length, col: '#8b5cf6' },
                                { label: 'Categorical Cols', value: data.cleaning_report.categorical_columns.length, col: '#f43f5e' },
                            ].map((b, i) => (
                                <div key={i} style={{
                                    padding: '10px 20px', borderRadius: 12,
                                    background: `${b.col}18`, border: `1px solid ${b.col}44`,
                                    minWidth: 130, textAlign: 'center',
                                }}>
                                    <div style={{ fontSize: 22, fontWeight: 800, color: b.col }}>{b.value}</div>
                                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{b.label}</div>
                                </div>
                            ))}
                        </div>
                    </GlassCard>

                    {/* Column + chart type selector */}
                    <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 20, alignItems: 'start' }}>
                        {/* Column selector */}
                        <GlassCard title="Columns" icon={<Filter size={16} color="#818cf8" />} delay={0.1}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 8, maxHeight: 380, overflowY: 'auto' }}>
                                {Object.keys(data.histograms).map((col, i) => (
                                    <button
                                        key={col}
                                        onClick={() => setActiveCol(col)}
                                        style={{
                                            textAlign: 'left', padding: '8px 12px', borderRadius: 8,
                                            border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                                            background: activeCol === col
                                                ? `${COLORS[i % COLORS.length]}33`
                                                : 'rgba(255,255,255,0.04)',
                                            color: activeCol === col ? COLORS[i % COLORS.length] : '#94a3b8',
                                            transition: 'all 0.15s',
                                            borderLeft: activeCol === col ? `3px solid ${COLORS[i % COLORS.length]}` : '3px solid transparent',
                                        }}
                                    >
                                        {col}
                                        {data.boxplots[col]?.outlier_count > 0 && (
                                            <span style={{ marginLeft: 6, fontSize: 10, color: '#f59e0b' }}>
                                                {data.boxplots[col].outlier_count} outliers
                                            </span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </GlassCard>

                        {/* Chart panel */}
                        <GlassCard
                            title={activeCol ? `"${activeCol}" — ${chartTypes.find(c => c.id === activeChart)?.label}` : 'Select a column'}
                            icon={<BarChart3 size={16} color="#fcd34d" />}
                            delay={0.15}
                            extra={
                                <div style={{ display: 'flex', gap: 6 }}>
                                    {chartTypes.map(ct => {
                                        const Ic = ct.icon;
                                        return (
                                            <button key={ct.id} onClick={() => setActiveChart(ct.id)}
                                                style={{
                                                    padding: '4px 10px', borderRadius: 7, border: 'none', cursor: 'pointer',
                                                    fontSize: 11, fontWeight: 600,
                                                    background: activeChart === ct.id ? 'linear-gradient(135deg,#6366f1,#4f46e5)' : 'rgba(255,255,255,0.07)',
                                                    color: activeChart === ct.id ? 'white' : '#64748b',
                                                }}>
                                                {ct.id === 'histogram' ? 'Histogram' : ct.id === 'boxplot' ? 'Box-Plot' : 'Scatter'}
                                            </button>
                                        );
                                    })}
                                </div>
                            }
                        >
                            {activeCol ? (
                                <div style={{ paddingTop: 12, height: 320 }}>
                                    {activeChart === 'histogram' && (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={histData} margin={{ left: -10 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                                                <XAxis dataKey="bin" tick={{ fill: '#64748b', fontSize: 10 }} />
                                                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                                                <Tooltip content={<DarkTip />} />
                                                <Bar dataKey="count" name="Count" radius={[4, 4, 0, 0]}>
                                                    {histData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                    {activeChart === 'boxplot' && (
                                        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                                            <ResponsiveContainer width="100%" height="75%">
                                                <BarChart data={boxData} margin={{ left: -10 }}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                                                    <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                                    <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                                                    <Tooltip content={<DarkTip />} />
                                                    <Bar dataKey="value" name="Value" radius={[4, 4, 0, 0]}>
                                                        {boxData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                            {data.boxplots[activeCol] && (
                                                <div style={{ marginTop: 8, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                                    {[
                                                        { l: 'Mean', v: data.histograms[activeCol]?.mean?.toFixed(3) },
                                                        { l: 'Std', v: data.histograms[activeCol]?.std?.toFixed(3) },
                                                        { l: 'Outliers', v: data.boxplots[activeCol].outlier_count },
                                                    ].map((s, i) => (
                                                        <div key={i} style={{ padding: '4px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.07)', fontSize: 11 }}>
                                                            <span style={{ color: '#64748b' }}>{s.l}: </span>
                                                            <span style={{ fontWeight: 700, color: '#f1f5f9' }}>{s.v}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    {activeChart === 'scatter' && (
                                        <div style={{ height: '100%' }}>
                                            {scatterData.length > 0 ? (
                                                <>
                                                    <p style={{ fontSize: 11, color: '#64748b', margin: '0 0 8px' }}>
                                                        {data.scatter.x_col} vs {data.scatter.y_col} ({scatterData.length} points)
                                                    </p>
                                                    <ResponsiveContainer width="100%" height="90%">
                                                        <ScatterChart margin={{ left: -10 }}>
                                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                                                            <XAxis type="number" dataKey="x" name={data.scatter.x_col} tick={{ fill: '#64748b', fontSize: 10 }} />
                                                            <YAxis type="number" dataKey="y" name={data.scatter.y_col} tick={{ fill: '#64748b', fontSize: 10 }} />
                                                            <Tooltip content={<DarkTip />} cursor={{ strokeDasharray: '3 3' }} />
                                                            <Scatter data={scatterData} fill="#6366f1" opacity={0.7} />
                                                        </ScatterChart>
                                                    </ResponsiveContainer>
                                                </>
                                            ) : (
                                                <div style={{ textAlign: 'center', color: '#64748b', paddingTop: 60 }}>
                                                    Need ≥ 2 numeric columns for scatter plot
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', color: '#475569', paddingTop: 60 }}>← Select a column from the list</div>
                            )}
                        </GlassCard>
                    </div>
                </>
            )}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// TAB 3 – Model Perfect Fit
// ─────────────────────────────────────────────────────────────────────────────
function ModelFitTab({ datasets }) {
    const [file, setFile] = useState('');
    const [target, setTarget] = useState('');
    const [columns, setColumns] = useState([]);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState(null);
    const [loadingCols, setLoadingCols] = useState(false);

    const location = useLocation();
    
    // Fetch columns when file changes
    useEffect(() => {
        const passedFile = location.state?.filename;
        if (passedFile && !file) {
            setFile(passedFile);
        }
    }, [location.state, file]);

    useEffect(() => {
        if (!file) { setColumns([]); setTarget(''); return; }
        setLoadingCols(true);
        api.post(`/data/preview?filename=${encodeURIComponent(file)}`)
            .then(res => { 
                const d = res.data;
                setColumns(d.columns || []); 
                setTarget(d.columns?.[d.columns.length - 1] || ''); 
            })
            .catch(() => setColumns([]))
            .finally(() => setLoadingCols(false));
    }, [file]);

    const handleRun = async () => {
        if (!file || !target) return;
        setLoading(true); setErr(null); setData(null);
        try {
            const res = await api.post('/live-dash/model-comparison', { 
                filename: file, 
                target_column: target 
            });
            setData(res.data);
        } catch (e) {
            setErr(e.response?.data?.detail || e.message);
        } finally {
            setLoading(false);
        }
    };

    const isClassification = data?.task_type === 'classification';
    const primaryMetric = isClassification ? 'f1_score' : 'r2_score';
    const successResults = data?.results?.filter(r => r.status === 'success') || [];

    // Normalise scores 0-100 for radar
    const radarData = (() => {
        if (!successResults.length) return [];
        const metrics = isClassification
            ? ['accuracy', 'f1_score', 'precision', 'recall']
            : ['r2_score'];

        return metrics.map(m => {
            const row = { metric: m.replace('_', ' ').toUpperCase() };
            successResults.forEach(r => {
                row[r.model] = Math.max(0, Math.round((r[m] ?? 0) * 100));
            });
            return row;
        });
    })();

    // Bar comparison data
    const barData = successResults.map(r => ({
        model: r.model.replace(' ', '\n'),
        score: Math.round((r[primaryMetric] ?? 0) * 100),
        isPerfect: r.is_perfect_fit,
    }));

    return (
        <div style={{ display: 'grid', gap: 24 }}>
            {/* Controls */}
            <GlassCard title="Configure Model Comparison" icon={<Layers size={16} color="#a78bfa" />}>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingTop: 8 }}>
                    <select value={file} onChange={e => setFile(e.target.value)}
                        style={{ flex: 1, minWidth: 200, padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)', color: '#f1f5f9', fontSize: 13 }}>
                        <option value="">— select dataset —</option>
                        {datasets.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <select value={target} onChange={e => setTarget(e.target.value)}
                        disabled={!columns.length}
                        style={{ flex: 1, minWidth: 180, padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)', color: columns.length ? '#f1f5f9' : '#64748b', fontSize: 13 }}>
                        <option value="">— target column —</option>
                        {columns.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <ActionBtn onClick={handleRun} disabled={!file || !target || loading} icon={loading ? Loader2 : Zap} spin={loading}>
                        {loading ? 'Running models…' : 'Find Perfect Fit'}
                    </ActionBtn>
                </div>
                {loadingCols && <div style={{ fontSize: 11, color: '#64748b', marginTop: 8 }}>Loading columns…</div>}
                {err && <div style={{ marginTop: 10, color: '#f87171', fontSize: 12 }}>⚠ {err}</div>}
                {loading && (
                    <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, color: '#94a3b8', fontSize: 12 }}>
                        <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                        Training {isClassification ? '5' : '4'} models in parallel — please wait…
                    </div>
                )}
            </GlassCard>

            {data && (
                <>
                    {/* Perfect-Fit highlight */}
                    {(() => {
                        const best = data.results.find(r => r.is_perfect_fit);
                        if (!best) return null;
                        return (
                            <div className="live-card" style={{
                                background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(6,182,212,0.1))',
                                border: '1px solid rgba(99,102,241,0.5)',
                                borderRadius: 20, padding: '24px 32px',
                                display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap',
                            }}>
                                <div style={{
                                    width: 60, height: 60, borderRadius: 16,
                                    background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    boxShadow: '0 0 24px rgba(245,158,11,0.5)',
                                    flexShrink: 0,
                                }}>
                                    <Trophy size={28} color="white" />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: 12, color: '#f59e0b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2 }}>
                                        ✦ Perfect Fit Detected
                                    </div>
                                    <div style={{ fontSize: 28, fontWeight: 900, color: 'white', marginTop: 4 }}>
                                        {best.model}
                                    </div>
                                    <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 2 }}>
                                        Best {data.task_type} model for your dataset · {data.dataset_rows.toLocaleString()} rows · target: <strong style={{ color: '#67e8f9' }}>{data.target_column}</strong>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: 20 }}>
                                    {(isClassification ? [
                                        { l: 'Accuracy', v: best.accuracy },
                                        { l: 'F1 Score', v: best.f1_score },
                                        { l: 'Precision', v: best.precision },
                                        { l: 'Recall', v: best.recall },
                                    ] : [
                                        { l: 'R² Score', v: best.r2_score },
                                        { l: 'RMSE', v: best.rmse },
                                    ]).map((s, i) => (
                                        <div key={i} style={{ textAlign: 'center' }}>
                                            <div style={{ fontSize: 22, fontWeight: 800, color: COLORS[i] }}>
                                                {(s.v * (isClassification ? 100 : 1)).toFixed(isClassification ? 1 : 4)}
                                                {isClassification ? '%' : ''}
                                            </div>
                                            <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase' }}>{s.l}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })()}

                    {/* Comparison Visualizations */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24 }}>
                        {/* Radar Comparison */}
                        <GlassCard title="Multi-Metric Performance Radar" icon={<GitBranch size={16} color="#c084fc" />}>
                            <div style={{ height: 320, paddingTop: 12 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                                        <PolarGrid stroke="rgba(255,255,255,0.08)" />
                                        <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                                        {successResults.map((r, i) => (
                                            <Radar
                                                key={r.model}
                                                name={r.model}
                                                dataKey={r.model}
                                                stroke={COLORS[i % COLORS.length]}
                                                fill={COLORS[i % COLORS.length]}
                                                fillOpacity={0.3}
                                            />
                                        ))}
                                        <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />
                                        <Tooltip content={<DarkTip />} />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </div>
                        </GlassCard>

                        {/* Score bar chart */}
                        <GlassCard title={`Model Scores — ${isClassification ? 'F1' : 'R²'} (0–100)`} icon={<BarChart3 size={16} color="#fcd34d" />} delay={0.1}>
                            <div style={{ paddingTop: 12, height: 320 }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={barData} margin={{ left: -10 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                                        <XAxis dataKey="model" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                        <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                                        <Tooltip content={<DarkTip />} />
                                        <Bar dataKey="score" name="Score %" radius={[6, 6, 0, 0]}>
                                            {barData.map((entry, i) => (
                                                <Cell
                                                    key={i}
                                                    fill={entry.isPerfect ? '#f59e0b' : COLORS[i % COLORS.length]}
                                                    opacity={entry.isPerfect ? 1 : 0.7}
                                                />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </GlassCard>
                    </div>

                    {/* Full results table */}
                    <GlassCard title="Execution Summary & Detailed Metrics" icon={<TrendingUp size={16} color="#6ee7b7" />} delay={0.2}>
                        <div style={{ overflowX: 'auto', paddingTop: 8 }}>
                            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 6px', fontSize: 13 }}>
                                <thead>
                                    <tr style={{ color: '#64748b', fontSize: 11, textTransform: 'uppercase' }}>
                                        <th style={{ textAlign: 'left', paddingBottom: 8 }}>Model</th>
                                        {isClassification
                                            ? ['Accuracy', 'F1', 'Precision', 'Recall', 'Train Time'].map(h => <th key={h} style={{ textAlign: 'right', paddingBottom: 8 }}>{h}</th>)
                                            : ['R²', 'RMSE', 'MSE', 'Train Time'].map(h => <th key={h} style={{ textAlign: 'right', paddingBottom: 8 }}>{h}</th>)
                                        }
                                        <th style={{ paddingBottom: 8 }}></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.results.map((r, i) => (
                                        <tr key={i} style={{
                                            background: r.is_perfect_fit ? 'rgba(245,158,11,0.12)' : 'rgba(255,255,255,0.03)',
                                            borderRadius: 10,
                                        }}>
                                            <td style={{ padding: '10px 12px', borderRadius: '10px 0 0 10px', fontWeight: 700, color: r.is_perfect_fit ? '#fcd34d' : '#cbd5e1' }}>
                                                {r.is_perfect_fit && '🏆 '}{r.model}
                                            </td>
                                            {r.status === 'failed' ? (
                                                <td colSpan={5} style={{ padding: '10px 12px', color: '#f87171', fontSize: 12 }}>
                                                    Failed: {r.error}
                                                </td>
                                            ) : isClassification ? (
                                                <>
                                                    {[r.accuracy, r.f1_score, r.precision, r.recall].map((v, j) => (
                                                        <td key={j} style={{ padding: '10px 12px', textAlign: 'right', color: COLORS[j % COLORS.length], fontWeight: 700 }}>
                                                            {(v * 100).toFixed(1)}%
                                                        </td>
                                                    ))}
                                                    <td style={{ padding: '10px 12px', textAlign: 'right', color: '#64748b', borderRadius: '0 10px 10px 0' }}>{r.train_time_s}s</td>
                                                </>
                                            ) : (
                                                <>
                                                    {[r.r2_score, r.rmse, r.mse].map((v, j) => (
                                                        <td key={j} style={{ padding: '10px 12px', textAlign: 'right', color: COLORS[j % COLORS.length], fontWeight: 700 }}>
                                                            {v?.toFixed(4)}
                                                        </td>
                                                    ))}
                                                    <td style={{ padding: '10px 12px', textAlign: 'right', color: '#64748b', borderRadius: '0 10px 10px 0' }}>{r.train_time_s}s</td>
                                                </>
                                            )}
                                            <td style={{ padding: '0 12px', borderRadius: '0 10px 10px 0' }}>
                                                {r.is_perfect_fit && (
                                                    <span style={{
                                                        padding: '2px 10px', borderRadius: 999, fontSize: 10, fontWeight: 700,
                                                        background: 'rgba(245,158,11,0.3)', color: '#fcd34d',
                                                        border: '1px solid rgba(245,158,11,0.5)',
                                                    }}>Best Fit</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </GlassCard>
                </>
            )}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared UI primitives
// ─────────────────────────────────────────────────────────────────────────────
function GlassCard({ title, icon, children, delay = 0, extra }) {
    return (
        <div className="live-card" style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 18,
            padding: '20px 24px',
            animationDelay: `${delay}s`,
        }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {icon}
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#cbd5e1' }}>{title}</span>
                </div>
                {extra}
            </div>
            {children}
        </div>
    );
}

function ActionBtn({ onClick, disabled, icon: Icon, spin, children }) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 22px', borderRadius: 10, border: 'none', cursor: disabled ? 'not-allowed' : 'pointer',
                background: disabled ? 'rgba(255,255,255,0.07)' : 'linear-gradient(135deg, #6366f1, #4f46e5)',
                color: disabled ? '#64748b' : 'white',
                fontSize: 13, fontWeight: 700,
                boxShadow: disabled ? 'none' : '0 4px 15px rgba(99,102,241,0.4)',
                transition: 'all 0.2s',
                whiteSpace: 'nowrap',
            }}
        >
            <Icon size={15} style={spin ? { animation: 'spin 1s linear infinite' } : {}} />
            {children}
        </button>
    );
}
