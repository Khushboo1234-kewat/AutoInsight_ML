import {
    Activity, BarChart3, Brain, CheckCircle, Clock,
    Database, Play, Target, TrendingUp, Upload, Zap, AlertCircle
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../../config/axiosConfig';

function timeAgo(dateStr) {
    if (!dateStr) return '—';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
}

export default function Dashboard() {
    const navigate = useNavigate();
    const { user } = useSelector(state => state.auth);

    const [models, setModels]   = useState([]);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [backendOk, setBackendOk] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Both endpoints exist in the backend routers
                const [modelsRes, historyRes] = await Promise.allSettled([
                    api.get('/predict/models'),  // → /api/predict/models → { models:[] }
                    api.get('/history/'),        // → /api/history/       → { history:[] }
                ]);

                if (modelsRes.status === 'fulfilled') {
                    setModels(modelsRes.value.data?.models || []);
                }
                if (historyRes.status === 'fulfilled') {
                    setHistory(historyRes.value.data?.history || []);
                }
                if (modelsRes.status === 'rejected' && historyRes.status === 'rejected') {
                    setBackendOk(false);
                }
            } catch {
                setBackendOk(false);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    const avgAccuracy = (() => {
        const accs = history.filter(h => h.accuracy != null).map(h => h.accuracy);
        return accs.length
            ? `${(accs.reduce((a, b) => a + b, 0) / accs.length * 100).toFixed(1)}%`
            : null;
    })();

    const kpiData = [
        { label: 'Models Saved',   value: models.length,          icon: Brain,      color: 'blue',   route: '/history'           },
        { label: 'Training Runs',  value: history.length,         icon: Activity,   color: 'green',  route: '/model/training'    },
        { label: 'Predictions',    value: models.length,          icon: Target,     color: 'yellow', route: '/prediction/single' },
        { label: 'Avg Accuracy',   value: avgAccuracy || '—',     icon: TrendingUp, color: 'pink',   route: '/analytics'         },
    ];

    const quickActions = [
        { title: 'Upload Dataset',   description: 'Add new data for training',    icon: Upload,   route: '/data/upload',        color: 'blue'   },
        { title: 'Train Model',      description: 'Create new ML model',          icon: Play,     route: '/model/training',     color: 'green'  },
        { title: 'AutoML',           description: 'Auto-select best algorithm',   icon: Zap,      route: '/model/training',     color: 'purple' },
        { title: 'Make Prediction',  description: 'Single or batch predictions',  icon: Target,   route: '/prediction/single',  color: 'orange' },
        { title: 'View Analytics',   description: 'Detailed insights & charts',   icon: BarChart3,route: '/analytics',          color: 'pink'   },
        { title: 'Work History',     description: 'All runs & trained models',    icon: Clock,    route: '/history',            color: 'gray'   },
    ];

    const colorMap = {
        blue:   { bg: 'bg-blue-100',   text: 'text-blue-600',   border: 'border-blue-200',   hover: 'hover:bg-blue-50'   },
        green:  { bg: 'bg-green-100',  text: 'text-green-600',  border: 'border-green-200',  hover: 'hover:bg-green-50'  },
        yellow: { bg: 'bg-yellow-100', text: 'text-yellow-600', border: 'border-yellow-200', hover: 'hover:bg-yellow-50' },
        pink:   { bg: 'bg-pink-100',   text: 'text-pink-600',   border: 'border-pink-200',   hover: 'hover:bg-pink-50'   },
        purple: { bg: 'bg-purple-100', text: 'text-purple-600', border: 'border-purple-200', hover: 'hover:bg-purple-50' },
        orange: { bg: 'bg-orange-100', text: 'text-orange-600', border: 'border-orange-200', hover: 'hover:bg-orange-50' },
        gray:   { bg: 'bg-gray-100',   text: 'text-gray-600',   border: 'border-gray-200',   hover: 'hover:bg-gray-50'   },
    };

    // Build recent activity from real data
    const recentActivity = [
        ...models.slice(0, 3).map(m => ({
            id: m.id,
            action: 'Model saved',
            details: `${m.model_type?.replace(/_/g, ' ')} — ${m.task_type}${m.metrics?.accuracy ? ` • ${(m.metrics.accuracy * 100).toFixed(1)}% accuracy` : ''}`,
            time: timeAgo(m.timestamp),
            status: 'success',
        })),
        ...history.slice(0, 3).map(h => ({
            id: `h-${h.id}`,
            action: 'Training completed',
            details: `${h.model_type?.replace(/_/g, ' ')} on ${h.filename}${h.accuracy ? ` • ${(h.accuracy * 100).toFixed(1)}%` : ''}`,
            time: timeAgo(h.timestamp),
            status: 'success',
        })),
    ].slice(0, 6);

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-pink-50">
            {/* Header */}
            <div className="bg-white border-b border-blue-200 px-6 py-4 shadow-sm">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800">
                            Welcome back{user?.name ? `, ${user.name}` : ''}! 👋
                        </h1>
                        <p className="text-slate-600 mt-1">Here's what's happening with your ML projects</p>
                    </div>
                    <button
                        onClick={() => navigate('/data/upload')}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm shadow-md"
                    >
                        <Upload className="w-4 h-4" /> New Project
                    </button>
                </div>
            </div>

            <div className="p-6 space-y-6">
                {/* Backend offline warning */}
                {!backendOk && !loading && (
                    <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-700">
                        <AlertCircle size={18} />
                        <div>
                            <p className="font-semibold">Backend not reachable</p>
                            <p className="text-sm mt-0.5 text-amber-600">
                                Start it with: <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono text-xs">cd backend && python main.py</code>
                            </p>
                        </div>
                    </div>
                )}

                {/* KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {kpiData.map((kpi) => {
                        const Icon = kpi.icon;
                        const c = colorMap[kpi.color];
                        return (
                            <div
                                key={kpi.label}
                                onClick={() => navigate(kpi.route)}
                                className="bg-white rounded-xl border border-slate-100 p-5 flex items-center justify-between hover:shadow-lg hover:scale-[1.02] transition-all duration-200 cursor-pointer"
                            >
                                <div>
                                    <p className="text-sm text-slate-500 font-medium">{kpi.label}</p>
                                    <p className="text-3xl font-bold text-slate-800 mt-1">
                                        {loading ? <span className="text-slate-300 text-xl animate-pulse">...</span> : kpi.value}
                                    </p>
                                </div>
                                <div className={`p-3 ${c.bg} rounded-xl`}>
                                    <Icon className={`w-6 h-6 ${c.text}`} />
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Quick Actions */}
                    <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 p-6 shadow-sm">
                        <h2 className="font-bold text-slate-800 mb-4 text-lg">Quick Actions</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {quickActions.map((action) => {
                                const Icon = action.icon;
                                const c = colorMap[action.color];
                                return (
                                    <button
                                        key={action.route + action.title}
                                        onClick={() => navigate(action.route)}
                                        className={`p-4 bg-white border ${c.border} rounded-xl hover:shadow-md transition-all duration-200 text-left group ${c.hover}`}
                                    >
                                        <div className={`p-2 ${c.bg} rounded-lg w-fit mb-3 group-hover:scale-110 transition-transform`}>
                                            <Icon className={`w-5 h-5 ${c.text}`} />
                                        </div>
                                        <h3 className="font-semibold text-slate-800 text-sm">{action.title}</h3>
                                        <p className="text-xs text-slate-500 mt-1">{action.description}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Recent Models */}
                    <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="font-bold text-slate-800 text-lg">Saved Models</h2>
                            <button onClick={() => navigate('/history')} className="text-xs text-blue-500 hover:underline">View all</button>
                        </div>
                        {loading ? (
                            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />)}</div>
                        ) : models.length === 0 ? (
                            <div className="text-center py-8">
                                <Brain size={32} className="mx-auto text-slate-300 mb-2" />
                                <p className="text-sm text-slate-500">No models yet</p>
                                <button onClick={() => navigate('/model/training')} className="mt-2 text-xs text-blue-500 hover:underline">
                                    Train your first model
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {models.slice(0, 5).map((m, i) => {
                                    const acc = m.metrics?.accuracy
                                        ? `${(m.metrics.accuracy * 100).toFixed(1)}%`
                                        : m.metrics?.r2 ? `R²:${Number(m.metrics.r2).toFixed(2)}` : null;
                                    return (
                                        <div key={m.id ?? i} onClick={() => navigate('/history')}
                                            className="flex items-center justify-between p-3 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-green-100 rounded-lg">
                                                    <Brain className="w-4 h-4 text-green-600" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-slate-800 capitalize">
                                                        {m.model_type?.replace(/_/g, ' ') || 'Model'}
                                                    </p>
                                                    <p className="text-xs text-slate-400">{timeAgo(m.timestamp)}</p>
                                                </div>
                                            </div>
                                            {acc && <span className="text-sm font-semibold text-green-600">{acc}</span>}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Recent Activity */}
                    <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="font-bold text-slate-800 text-lg">Recent Activity</h2>
                            <button onClick={() => navigate('/history')} className="text-xs text-blue-500 hover:underline">View all</button>
                        </div>
                        {loading ? (
                            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-14 bg-slate-100 rounded-lg animate-pulse" />)}</div>
                        ) : recentActivity.length === 0 ? (
                            <div className="text-center py-8">
                                <Clock size={32} className="mx-auto text-slate-300 mb-2" />
                                <p className="text-sm text-slate-500">No activity yet</p>
                                <button onClick={() => navigate('/data/upload')} className="mt-2 text-xs text-blue-500 hover:underline">
                                    Upload a dataset to get started
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {recentActivity.map((a, i) => (
                                    <div key={i} className="flex items-start gap-3 p-3 hover:bg-blue-50 rounded-lg transition-colors">
                                        <div className="p-1.5 rounded-full bg-green-100 flex-shrink-0 mt-0.5">
                                            <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-slate-800">{a.action}</p>
                                            <p className="text-xs text-slate-500 truncate">{a.details}</p>
                                        </div>
                                        <span className="text-xs text-slate-400 flex-shrink-0">{a.time}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Pipeline Status */}
                    <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-sm">
                        <h2 className="font-bold text-slate-800 mb-4 text-lg">ML Pipeline</h2>
                        <div className="space-y-3">
                            {[
                                { step: '1. Upload Dataset',      route: '/data/upload',        done: history.length > 0, icon: Upload   },
                                { step: '2. Train Model',         route: '/model/training',     done: models.length > 0,  icon: Brain    },
                                { step: '3. View Results',        route: '/prediction/results', done: models.length > 0,  icon: BarChart3},
                                { step: '4. Make Prediction',     route: '/prediction/single',  done: false,              icon: Target   },
                                { step: '5. Analytics Dashboard', route: '/analytics',          done: false,              icon: TrendingUp},
                            ].map(({ step, route, done, icon: Icon }) => (
                                <button
                                    key={step}
                                    onClick={() => navigate(route)}
                                    className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50 transition-all text-left"
                                >
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${done ? 'bg-green-100' : 'bg-slate-100'}`}>
                                        <Icon size={16} className={done ? 'text-green-600' : 'text-slate-400'} />
                                    </div>
                                    <span className={`text-sm font-medium ${done ? 'text-green-700' : 'text-slate-600'}`}>{step}</span>
                                    {done && (
                                        <span className="ml-auto text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Done</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
