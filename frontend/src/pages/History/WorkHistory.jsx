import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock, Database, Brain, Target, ChevronRight,
  Trash2, RefreshCw, TrendingUp, AlertCircle, CheckCircle
} from 'lucide-react';
import api from '../../config/axiosConfig';

const STATUS_COLOR = {
  completed: 'bg-green-100 text-green-700',
  training:  'bg-yellow-100 text-yellow-700',
  failed:    'bg-red-100 text-red-700',
  ready:     'bg-blue-100 text-blue-700',
};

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

export default function WorkHistory() {
  const navigate = useNavigate();
  const [models, setModels] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  const fetchAll = async () => {
    setLoading(true);
    setError(null);
    try {
      // Use the actual backend endpoints that exist
      const [modelsRes, historyRes] = await Promise.allSettled([
        api.get('/predict/models'),   // GET /api/predict/models → { models: [] }
        api.get('/history/'),         // GET /api/history/       → { history: [] }
      ]);

      const rawModels  = modelsRes.status  === 'fulfilled' ? (modelsRes.value.data?.models   || []) : [];
      const rawHistory = historyRes.status === 'fulfilled' ? (historyRes.value.data?.history  || []) : [];

      setModels(rawModels);
      setHistory(rawHistory);

      // If both failed, show error
      if (modelsRes.status === 'rejected' && historyRes.status === 'rejected') {
        setError('Failed to load history. Make sure the backend is running on port 8000.');
      }
    } catch (e) {
      setError('Failed to connect to backend. Make sure the server is running.');
    }
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const tabs = [
    { id: 'all',     label: 'All Activity',  count: models.length + history.length },
    { id: 'models',  label: 'Models',        count: models.length },
    { id: 'history', label: 'Training Logs', count: history.length },
  ];

  // Unified timeline items
  const modelItems   = models.map(m => ({ _type: 'model',   ...m, sortDate: m.timestamp || m.created_at }));
  const historyItems = history.map(h => ({ _type: 'history', ...h, sortDate: h.timestamp }));

  const timeline = [...modelItems, ...historyItems]
    .sort((a, b) => new Date(b.sortDate || 0) - new Date(a.sortDate || 0));

  const filtered = activeTab === 'all'     ? timeline
    : activeTab === 'models'  ? modelItems
    : historyItems;

  const stats = [
    { label: 'Models Saved',    value: models.length,           icon: Brain,    color: 'green',  route: '/prediction/single' },
    { label: 'Training Runs',   value: history.length,          icon: Clock,    color: 'blue',   route: '/model/training'    },
    { label: 'Avg Accuracy',
      value: (() => {
        const accs = history.filter(h => h.accuracy != null).map(h => h.accuracy);
        return accs.length ? `${(accs.reduce((a,b) => a+b,0) / accs.length * 100).toFixed(1)}%` : '—';
      })(),
      icon: TrendingUp, color: 'purple', route: '/analytics' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-pink-50">
      {/* Header */}
      <div className="bg-white border-b border-blue-200 px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Clock className="text-blue-500" size={24} /> Work History
            </h1>
            <p className="text-slate-500 text-sm mt-1">All your trained models and analysis runs</p>
          </div>
          <button
            onClick={fetchAll}
            className="flex items-center gap-2 px-4 py-2 text-sm text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <div className="p-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {stats.map(({ label, value, icon: Icon, color, route }) => (
            <div
              key={label}
              onClick={() => navigate(route)}
              className="bg-white rounded-xl border border-blue-100 p-4 flex items-center gap-4 cursor-pointer hover:shadow-md hover:border-blue-300 transition-all"
            >
              <div className={`p-3 rounded-xl bg-${color}-100`}>
                <Icon size={20} className={`text-${color}-600`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-800">{value}</p>
                <p className="text-sm text-slate-500">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4 border-b border-blue-100 pb-2">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === tab.id ? 'bg-blue-500 text-white' : 'text-slate-600 hover:bg-blue-50'
              }`}
            >
              {tab.label}
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-blue-400 border-t-transparent rounded-full animate-spin mr-3" />
            <p className="text-slate-500">Loading history...</p>
          </div>
        ) : error ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
              <AlertCircle size={18} />
              <div>
                <p className="font-semibold">{error}</p>
                <p className="text-sm mt-1 text-red-500">
                  Start the backend: <code className="bg-red-100 px-1 rounded">cd backend && python main.py</code>
                </p>
              </div>
            </div>
            {/* Show any locally cached data */}
            {(models.length > 0 || history.length > 0) && (
              <p className="text-sm text-slate-500">Showing partially loaded data below:</p>
            )}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Clock size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500 text-lg">No history yet</p>
            <p className="text-slate-400 text-sm mt-1">Upload a dataset and train a model to get started</p>
            <div className="flex gap-3 justify-center mt-4">
              <button
                onClick={() => navigate('/data/upload')}
                className="px-5 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
              >
                Upload Dataset
              </button>
              <button
                onClick={() => navigate('/model/training')}
                className="px-5 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm"
              >
                Train Model
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item, idx) => (
              <HistoryItem key={`${item._type}-${item.id ?? idx}`} item={item} navigate={navigate} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function HistoryItem({ item, navigate }) {
  const [expanded, setExpanded] = useState(false);

  if (item._type === 'model') {
    const acc = item.metrics?.accuracy
      ? `${(item.metrics.accuracy * 100).toFixed(1)}%`
      : item.metrics?.r2 ? `R²: ${Number(item.metrics.r2).toFixed(3)}` : null;

    return (
      <div className="bg-white rounded-xl border border-green-100 hover:border-green-300 hover:shadow-sm transition-all">
        <div className="flex items-center gap-4 p-4 cursor-pointer" onClick={() => setExpanded(!expanded)}>
          <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
            <Brain size={18} className="text-green-600" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-slate-800 truncate">
                {item.model_type?.replace(/_/g, ' ') || 'Model'}
              </p>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-green-100 text-green-700">
                saved
              </span>
              {item.exists === false && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-600">file missing</span>
              )}
            </div>
            <p className="text-sm text-slate-500">
              {item.task_type} • {item.filename}
              {acc && <span className="ml-2 text-green-600 font-medium">{acc}</span>}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <span className="text-xs text-slate-400">{timeAgo(item.timestamp)}</span>
            <button
              onClick={(e) => { e.stopPropagation(); navigate('/prediction/single'); }}
              className="text-xs px-3 py-1 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
            >
              Predict
            </button>
            <ChevronRight size={16} className={`text-slate-400 transition-transform ${expanded ? 'rotate-90' : ''}`} />
          </div>
        </div>

        {expanded && (
          <div className="px-4 pb-4 border-t border-green-50 pt-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                ['Model Type', item.model_type?.replace(/_/g, ' ')],
                ['Task',       item.task_type],
                ['Dataset',    item.filename],
                ['Trained',    item.timestamp ? new Date(item.timestamp).toLocaleDateString() : '—'],
              ].map(([k, v]) => (
                <div key={k} className="bg-green-50 rounded-lg p-3">
                  <p className="text-xs text-green-600 font-medium">{k}</p>
                  <p className="text-sm font-semibold text-slate-800 mt-1 truncate">{v || '—'}</p>
                </div>
              ))}
              {item.metrics && Object.entries(item.metrics)
                .filter(([, v]) => v != null)
                .map(([k, v]) => (
                  <div key={k} className="bg-blue-50 rounded-lg p-3">
                    <p className="text-xs text-blue-600 font-medium">{k.replace(/_/g, ' ')}</p>
                    <p className="text-sm font-semibold text-slate-800 mt-1">
                      {typeof v === 'number' ? (v > 1 ? v.toFixed(4) : `${(v*100).toFixed(1)}%`) : String(v)}
                    </p>
                  </div>
                ))
              }
            </div>
          </div>
        )}
      </div>
    );
  }

  if (item._type === 'history') {
    const acc = item.accuracy != null
      ? `${(item.accuracy * 100).toFixed(1)}%`
      : item.r2 != null ? `R²: ${Number(item.r2).toFixed(3)}`
      : item.silhouette != null ? `Sil: ${Number(item.silhouette).toFixed(3)}`
      : null;

    return (
      <div className="bg-white rounded-xl border border-blue-100 hover:border-blue-300 hover:shadow-sm transition-all">
        <div className="flex items-center gap-4 p-4 cursor-pointer" onClick={() => setExpanded(!expanded)}>
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
            <CheckCircle size={18} className="text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-semibold text-slate-800 truncate">
                {item.model_type?.replace(/_/g, ' ') || 'Training Run'}
              </p>
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">
                {item.model_category || 'training'}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              {item.filename}
              {item.target_column && ` • target: ${item.target_column}`}
              {acc && <span className="ml-2 text-green-600 font-medium">{acc}</span>}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <span className="text-xs text-slate-400">{timeAgo(item.timestamp)}</span>
            <button
              onClick={(e) => { e.stopPropagation(); navigate('/prediction/results', { state: { modelTrained: true, algorithm: item.model_type, taskType: item.model_category } }); }}
              className="text-xs px-3 py-1 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
            >
              View Results
            </button>
            <ChevronRight size={16} className={`text-slate-400 transition-transform ${expanded ? 'rotate-90' : ''}`} />
          </div>
        </div>

        {expanded && (
          <div className="px-4 pb-4 border-t border-blue-50 pt-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                ['Model',    item.model_type?.replace(/_/g, ' ')],
                ['Category', item.model_category],
                ['Dataset',  item.filename],
                ['Target',   item.target_column || '—'],
                ['Accuracy', item.accuracy != null ? `${(item.accuracy*100).toFixed(1)}%` : '—'],
                ['R²',       item.r2 != null ? Number(item.r2).toFixed(4) : '—'],
                ['MSE',      item.mse != null ? Number(item.mse).toFixed(4) : '—'],
                ['Silhouette', item.silhouette != null ? Number(item.silhouette).toFixed(4) : '—'],
              ].map(([k, v]) => v && v !== '—' ? (
                <div key={k} className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 font-medium">{k}</p>
                  <p className="text-sm font-semibold text-slate-800 mt-1">{v}</p>
                </div>
              ) : null)}
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}
