import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Brain, CheckCircle, ChevronRight, Database, Lightbulb, Star, Target, Zap } from 'lucide-react';
import api from '../../config/axiosConfig';

const TYPE_COLORS = {
  'Supervised': { bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8', dot: '#3b82f6' },
  'Unsupervised': { bg: '#f5f3ff', border: '#ddd6fe', text: '#6d28d9', dot: '#8b5cf6' },
};
const TASK_COLORS = {
  'Classification': '#10b981',
  'Regression': '#f59e0b',
  'Clustering': '#8b5cf6',
};

function AlgoCard({ algo, onClick, compact }) {
  const tc = TYPE_COLORS[algo.type] || TYPE_COLORS['Supervised'];
  const taskColor = TASK_COLORS[algo.task] || '#6b7280';
  return (
    <button onClick={() => onClick(algo)}
      className={`w-full text-left rounded-xl border p-4 transition-all hover:shadow-md hover:-translate-y-0.5 ${algo.recommended ? 'ring-2 ring-yellow-400 shadow-yellow-100 shadow-md' : ''}`}
      style={{ background: algo.recommended ? '#fffbeb' : tc.bg, borderColor: algo.recommended ? '#fbbf24' : tc.border }}>
      {algo.recommended && (
        <div className="flex items-center gap-1 mb-2">
          <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400"/>
          <span className="text-xs font-bold text-yellow-600">RECOMMENDED FOR YOUR DATA</span>
        </div>
      )}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-bold text-slate-800 text-sm">{algo.name}</p>
          {!compact && <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{algo.desc}</p>}
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: tc.bg, color: tc.text, border: `1px solid ${tc.border}` }}>{algo.type}</span>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-white" style={{ background: taskColor }}>{algo.task}</span>
        </div>
      </div>
      {algo.score !== undefined && (
        <div className="mt-2">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-slate-500">Fit Score</span>
            <span className="font-bold" style={{ color: algo.score >= 85 ? '#10b981' : algo.score >= 70 ? '#f59e0b' : '#ef4444' }}>{algo.score}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5">
            <div className="h-1.5 rounded-full transition-all" style={{ width: `${algo.score}%`, background: algo.score >= 85 ? '#10b981' : algo.score >= 70 ? '#f59e0b' : '#ef4444' }}/>
          </div>
          {algo.reasons?.length > 0 && (
            <ul className="mt-2 space-y-0.5">
              {algo.reasons.map((r,i) => <li key={i} className="text-xs text-slate-500 flex items-center gap-1"><span className="text-green-500">✓</span>{r}</li>)}
            </ul>
          )}
        </div>
      )}
    </button>
  );
}

function AlgoDetail({ algo, onTrain }) {
  if (!algo) return (
    <div className="flex flex-col items-center justify-center h-full text-slate-300 py-20">
      <Brain className="w-12 h-12 mb-3"/>
      <p className="text-sm">Click any algorithm to see details</p>
    </div>
  );
  const taskColor = TASK_COLORS[algo.task] || '#6b7280';
  return (
    <div className="p-6 space-y-5">
      {algo.recommended && <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-xl text-yellow-700 text-sm font-semibold"><Star className="w-4 h-4 fill-yellow-400"/>Best algorithm for your dataset</div>}
      <div>
        <h2 className="text-xl font-bold text-slate-800">{algo.name}</h2>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-white" style={{ background: taskColor }}>{algo.task}</span>
          <span className="text-xs text-slate-500">{algo.type} Learning</span>
        </div>
        <p className="text-sm text-slate-600 mt-3 leading-relaxed">{algo.desc}</p>
      </div>
      {algo.strengths?.length > 0 && (
        <div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Strengths</p>
          <div className="flex flex-wrap gap-2">
            {algo.strengths.map((s,i) => (
              <span key={i} className="flex items-center gap-1 text-xs px-2 py-1 bg-green-50 border border-green-200 text-green-700 rounded-lg font-medium">
                <CheckCircle className="w-3 h-3"/>{s}
              </span>
            ))}
          </div>
        </div>
      )}
      {algo.score !== undefined && (
        <div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Fit Score for Your Dataset</p>
          <div className="flex items-center gap-3">
            <div className="text-3xl font-bold" style={{ color: algo.score >= 85 ? '#10b981' : algo.score >= 70 ? '#f59e0b' : '#ef4444' }}>{algo.score}%</div>
            <div className="flex-1"><div className="w-full bg-slate-100 rounded-full h-3"><div className="h-3 rounded-full" style={{ width: `${algo.score}%`, background: algo.score >= 85 ? '#10b981' : '#f59e0b' }}/></div></div>
          </div>
        </div>
      )}
      <button onClick={() => onTrain(algo)}
        className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors">
        <Zap className="w-4 h-4"/> Train with {algo.name}
      </button>
    </div>
  );
}

export default function AlgorithmAdvisor() {
  const navigate = useNavigate();
  const { datasetAnalysis } = useSelector(s => s.data);

  const [datasets, setDatasets] = useState([]);
  const [selectedFile, setSelectedFile] = useState(datasetAnalysis?.filename || '');
  const [targetCol, setTargetCol] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeAlgo, setActiveAlgo] = useState(null);
  const [activeTab, setActiveTab] = useState('classification');
  const [error, setError] = useState(null);
  const [loadedDatasets, setLoadedDatasets] = useState(false);

  const fetchDatasets = async () => {
    if (loadedDatasets) return;
    setLoadedDatasets(true);
    try {
      const res = await api.get('/data/list');
      setDatasets(res.data?.files || res.data || []);
    } catch { setDatasets([]); }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setLoading(true); setError(null); setResult(null); setActiveAlgo(null);
    try {
      const res = await api.post('/algo-recommend/', { filename: selectedFile, target_column: targetCol });
      setResult(res.data);
      setActiveTab(res.data.has_target ? 'classification' : 'unsupervised');
    } catch (e) {
      setError(e.response?.data?.detail || e.message || 'Failed to analyze');
    }
    setLoading(false);
  };

  const handleTrain = (algo) => {
    navigate('/model/training', { state: { preselectedModel: algo.id, filename: selectedFile, targetColumn: targetCol } });
  };

  const TABS = result ? [
    { id: 'classification', label: 'Classification', count: result.supervised_classification.length, color: '#10b981' },
    { id: 'regression', label: 'Regression', count: result.supervised_regression.length, color: '#f59e0b' },
    { id: 'unsupervised', label: 'Clustering', count: result.unsupervised.length, color: '#8b5cf6' },
  ] : [];

  const currentList = result
    ? activeTab === 'classification' ? result.supervised_classification
    : activeTab === 'regression' ? result.supervised_regression
    : result.unsupervised
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
            <Brain className="w-5 h-5 text-white"/>
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Algorithm Advisor</h1>
            <p className="text-slate-500 text-sm">Upload a dataset to get AI-powered algorithm recommendations</p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {/* Dataset selector */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-blue-500"/>
            <h2 className="font-bold text-slate-800">Select Dataset</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input type="text" placeholder="Filename (e.g. iris.csv)"
              value={selectedFile} onFocus={fetchDatasets}
              onChange={e => setSelectedFile(e.target.value)}
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              list="dataset-list"/>
            <datalist id="dataset-list">{datasets.map(d => <option key={d} value={d}/>)}</datalist>
            <input type="text" placeholder="Target column (leave blank for unsupervised)"
              value={targetCol} onChange={e => setTargetCol(e.target.value)}
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"/>
            <button onClick={handleAnalyze} disabled={!selectedFile || loading}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors">
              <Lightbulb className="w-4 h-4"/>{loading ? 'Analyzing...' : 'Get Recommendations'}
            </button>
          </div>
          {error && <p className="text-sm text-red-500 mt-2">⚠ {error}</p>}
        </div>

        {/* Dataset profile */}
        {result?.profile && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-3">
              <Target className="w-4 h-4 text-purple-500"/>
              <h2 className="font-bold text-slate-800">Dataset Profile</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {[
                { label: 'Rows', value: result.profile.rows.toLocaleString(), color: '#6366f1' },
                { label: 'Columns', value: result.profile.cols, color: '#10b981' },
                { label: 'Numeric Features', value: result.profile.numeric_features, color: '#f59e0b' },
                { label: 'Categorical', value: result.profile.categorical_features, color: '#8b5cf6' },
                { label: 'Missing %', value: `${result.profile.missing_pct}%`, color: result.profile.missing_pct > 10 ? '#ef4444' : '#10b981' },
              ].map(m => (
                <div key={m.label} className="text-center p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-xl font-bold" style={{ color: m.color }}>{m.value}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{m.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Algorithm lists */}
        {result && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left: list */}
            <div className="lg:col-span-2 space-y-3">
              {/* Tabs */}
              <div className="flex gap-2">
                {TABS.map(t => (
                  <button key={t.id} onClick={() => setActiveTab(t.id)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${activeTab === t.id ? 'text-white shadow-md' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                    style={{ background: activeTab === t.id ? t.color : undefined }}>
                    {t.label}
                    <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: activeTab === t.id ? 'rgba(255,255,255,0.3)' : '#f1f5f9', color: activeTab === t.id ? 'white' : '#64748b' }}>
                      {t.count}
                    </span>
                  </button>
                ))}
              </div>
              <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                {currentList.map(algo => (
                  <AlgoCard key={algo.id} algo={algo} onClick={setActiveAlgo} compact={false}/>
                ))}
              </div>
            </div>

            {/* Right: detail panel */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm min-h-[400px]">
              <AlgoDetail algo={activeAlgo} onTrain={handleTrain}/>
            </div>
          </div>
        )}

        {/* Quick navigation */}
        {!result && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Upload Dataset', route: '/data/upload', icon: Database, color: '#6366f1' },
              { label: 'Train Model', route: '/model/training', icon: Brain, color: '#10b981' },
              { label: 'Live Dashboard', route: '/live-dashboard', icon: Zap, color: '#f59e0b' },
              { label: 'Analytics', route: '/analytics', icon: Target, color: '#8b5cf6' },
            ].map(l => (
              <button key={l.route} onClick={() => navigate(l.route)}
                className="flex items-center gap-3 p-4 bg-white rounded-xl border border-slate-100 hover:shadow-md transition-all text-left">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: l.color + '20' }}>
                  <l.icon className="w-5 h-5" style={{ color: l.color }}/>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">{l.label}</p>
                  <p className="text-xs text-slate-400 flex items-center gap-0.5">Go <ChevronRight className="w-3 h-3"/></p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
