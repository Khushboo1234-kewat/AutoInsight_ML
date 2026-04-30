import { useState } from 'react';
import { motion } from 'framer-motion';
import { Zap, Settings, TrendingUp, Clock, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import optimizationService from '../../services/optimizeService';

const METHODS = [
  { id: 'optuna', label: 'Optuna (Bayesian)', desc: 'Most powerful — automatically finds best region', color: '#7C3AED' },
  { id: 'grid',   label: 'Grid Search',        desc: 'Exhaustive — thorough but slower',           color: '#0EA5E9' },
  { id: 'random', label: 'Random Search',       desc: 'Fast random sampling — good balance',        color: '#10B981' },
];

const MODELS = [
  { id: 'random_forest',       label: 'Random Forest',        task: 'both' },
  { id: 'xgboost',             label: 'XGBoost',              task: 'both' },
  { id: 'gradient_boosting',   label: 'Gradient Boosting',    task: 'both' },
  { id: 'logistic_regression', label: 'Logistic Regression',  task: 'classification' },
  { id: 'svm',                 label: 'SVM',                  task: 'classification' },
  { id: 'ridge_regression',    label: 'Ridge Regression',     task: 'regression' },
  { id: 'lasso_regression',    label: 'Lasso Regression',     task: 'regression' },
];

export default function ModelOptimize() {
  const [filename, setFilename]       = useState('');
  const [targetCol, setTargetCol]     = useState('');
  const [modelType, setModelType]     = useState('random_forest');
  const [method, setMethod]           = useState('optuna');
  const [nTrials, setNTrials]         = useState(30);
  const [cvFolds, setCvFolds]         = useState(3);
  const [loading, setLoading]         = useState(false);
  const [result, setResult]           = useState(null);
  const [error, setError]             = useState('');

  const handleRun = async () => {
    if (!filename || !targetCol) { setError('Please fill in filename and target column.'); return; }
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await optimizationService.autoOptimize({
        filename, target_column: targetCol, model_type: modelType,
        method, n_trials: nTrials, cv_folds: cvFolds,
      });
      setResult(res);
    } catch (e) {
      setError(e?.response?.data?.detail || e.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-blue-50 p-6">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <motion.div initial={{ opacity:0, y:-20 }} animate={{ opacity:1, y:0 }}
          className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500
                            flex items-center justify-center shadow-lg">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-800">Auto Optimize Model</h1>
              <p className="text-slate-500">Find the best hyperparameters — automatically</p>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Config Panel */}
          <motion.div initial={{ opacity:0, x:-20 }} animate={{ opacity:1, x:0 }}
            className="lg:col-span-1 bg-white rounded-2xl shadow-xl border border-violet-100 p-6 space-y-5">
            <h2 className="text-lg font-semibold text-slate-700 flex items-center gap-2">
              <Settings className="w-5 h-5 text-violet-500" /> Configuration
            </h2>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Dataset Filename</label>
              <input value={filename} onChange={e => setFilename(e.target.value)}
                placeholder="e.g. insurance_data.csv"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm
                           focus:outline-none focus:ring-2 focus:ring-violet-400 bg-slate-50" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Target Column</label>
              <input value={targetCol} onChange={e => setTargetCol(e.target.value)}
                placeholder="e.g. charges"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm
                           focus:outline-none focus:ring-2 focus:ring-violet-400 bg-slate-50" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Model Type</label>
              <select value={modelType} onChange={e => setModelType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm
                           focus:outline-none focus:ring-2 focus:ring-violet-400 bg-slate-50">
                {MODELS.map(m => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-2">Optimization Method</label>
              <div className="space-y-2">
                {METHODS.map(m => (
                  <label key={m.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all
                                ${method === m.id ? 'border-violet-400 bg-violet-50' : 'border-slate-200 hover:border-violet-200'}`}>
                    <input type="radio" name="method" value={m.id}
                      checked={method === m.id} onChange={() => setMethod(m.id)}
                      className="mt-1 accent-violet-500" />
                    <div>
                      <div className="text-sm font-medium text-slate-700">{m.label}</div>
                      <div className="text-xs text-slate-400">{m.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {method === 'optuna' && (
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">
                  Trials: <span className="text-violet-600 font-bold">{nTrials}</span>
                </label>
                <input type="range" min={10} max={100} step={5}
                  value={nTrials} onChange={e => setNTrials(+e.target.value)}
                  className="w-full accent-violet-500" />
                <div className="flex justify-between text-xs text-slate-400"><span>10</span><span>100</span></div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">
                CV Folds: <span className="font-bold text-violet-600">{cvFolds}</span>
              </label>
              <input type="range" min={2} max={10}
                value={cvFolds} onChange={e => setCvFolds(+e.target.value)}
                className="w-full accent-violet-500" />
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <button onClick={handleRun} disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-500 to-blue-500
                         text-white font-semibold shadow-lg hover:shadow-xl transition-all
                         disabled:opacity-60 flex items-center justify-center gap-2">
              {loading ? <><Loader className="w-4 h-4 animate-spin" /> Optimizing…</> : <><Zap className="w-4 h-4" /> Run Optimization</>}
            </button>
          </motion.div>

          {/* Results Panel */}
          <motion.div initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }}
            className="lg:col-span-2 space-y-5">

            {loading && (
              <div className="bg-white rounded-2xl shadow-xl border border-violet-100 p-12 flex flex-col items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-violet-400 to-blue-500
                                flex items-center justify-center animate-pulse">
                  <Zap className="w-10 h-10 text-white" />
                </div>
                <div className="text-slate-600 font-medium">Searching for best hyperparameters…</div>
                <div className="text-slate-400 text-sm">
                  {method === 'optuna' ? `Running ${nTrials} Optuna trials` : `Running ${method} search`}
                </div>
              </div>
            )}

            {result && !loading && (
              <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} className="space-y-5">

                {/* Summary */}
                <div className="bg-gradient-to-br from-violet-500 to-blue-600 rounded-2xl p-6 text-white shadow-xl">
                  <div className="flex items-center gap-2 mb-4">
                    <CheckCircle className="w-6 h-6" />
                    <span className="text-xl font-bold">Optimization Complete!</span>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-white/20 rounded-xl p-3 text-center">
                      <div className="text-2xl font-bold">{result.cv_best_score}</div>
                      <div className="text-xs opacity-80">CV Best Score</div>
                    </div>
                    <div className="bg-white/20 rounded-xl p-3 text-center">
                      <div className="text-2xl font-bold">{result.optimization_time_s}s</div>
                      <div className="text-xs opacity-80">Time Taken</div>
                    </div>
                    <div className="bg-white/20 rounded-xl p-3 text-center">
                      <div className="text-2xl font-bold capitalize">{result.task_type}</div>
                      <div className="text-xs opacity-80">Task Type</div>
                    </div>
                  </div>
                </div>

                {/* Best Params */}
                <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6">
                  <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                    <Settings className="w-4 h-4 text-violet-500" /> Best Hyperparameters
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(result.best_params || {}).map(([k, v]) => (
                      <div key={k} className="bg-gradient-to-r from-violet-50 to-blue-50
                                              border border-violet-100 rounded-xl p-3">
                        <div className="text-xs text-slate-400 mb-1">{k}</div>
                        <div className="font-bold text-violet-700 text-lg">{String(v)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Test Metrics */}
                <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6">
                  <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-500" /> Test Set Performance
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(result.test_metrics || {}).map(([k, v]) => (
                      <div key={k} className="bg-gradient-to-r from-emerald-50 to-teal-50
                                              border border-emerald-100 rounded-xl p-4 text-center">
                        <div className="text-3xl font-bold text-emerald-600 mb-1">{v}</div>
                        <div className="text-xs text-slate-500 capitalize">{k.replace(/_/g, ' ')}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Trial History */}
                {result.trials?.length > 0 && (
                  <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6">
                    <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-500" /> Trial History (first 20)
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-slate-400 border-b border-slate-100">
                            <th className="pb-2">Trial</th>
                            <th className="pb-2">Score</th>
                            {result.trials[0]?.params && Object.keys(result.trials[0].params).slice(0,3).map(k => (
                              <th key={k} className="pb-2 truncate max-w-24">{k}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {result.trials.map((t, i) => (
                            <tr key={i}
                              className={`border-b border-slate-50 hover:bg-violet-50 transition-colors
                                         ${t.value === result.cv_best_score ? 'bg-violet-50 font-semibold' : ''}`}>
                              <td className="py-2 text-slate-500">#{t.trial}</td>
                              <td className="py-2 text-violet-600 font-mono">{t.value}</td>
                              {Object.values(t.params || {}).slice(0,3).map((v, j) => (
                                <td key={j} className="py-2 text-slate-500 font-mono text-xs">
                                  {typeof v === 'number' ? v.toFixed(3) : String(v)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Model Path */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-emerald-700">Model saved successfully</div>
                    <div className="text-xs text-emerald-600 font-mono">{result.model_path}</div>
                  </div>
                </div>

              </motion.div>
            )}

            {!result && !loading && (
              <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-16 text-center">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-violet-50 flex items-center justify-center">
                  <Zap className="w-10 h-10 text-violet-300" />
                </div>
                <div className="text-slate-400 text-lg font-medium mb-2">Ready to Optimize</div>
                <div className="text-slate-300 text-sm">Configure your options and click Run Optimization</div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
