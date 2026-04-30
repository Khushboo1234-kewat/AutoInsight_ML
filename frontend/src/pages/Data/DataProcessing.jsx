import { CheckCircle, ChevronRight, Play, RefreshCw, Settings, AlertCircle, Database } from 'lucide-react';
import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../../config/axiosConfig';

const STEPS = [
  { id:'missing',  label:'Missing Values',   icon:'🧹', options:['drop','mean','median','mode','knn'],      desc:'How to handle NaN / blank cells' },
  { id:'encoding', label:'Encode Categoricals',icon:'🔤', options:['onehot','label','target','binary'],     desc:'Convert text columns to numbers' },
  { id:'scaling',  label:'Feature Scaling',   icon:'📏', options:['none','standard','minmax','robust'],     desc:'Normalize numeric column ranges' },
  { id:'outliers', label:'Outlier Treatment', icon:'🎯', options:['none','iqr','zscore','clip','winsorise'],desc:'Handle extreme values in numeric data' },
];

export default function DataProcessing() {
  const navigate  = useNavigate();
  const { datasetAnalysis } = useSelector(s => s.data);

  const [config, setConfig]       = useState({ missing:'mean', encoding:'onehot', scaling:'standard', outliers:'iqr' });
  const [running, setRunning]     = useState(false);
  const [done, setDone]           = useState(false);
  const [error, setError]         = useState(null);
  const [log, setLog]             = useState([]);

  const filename = datasetAnalysis?.filename;

  const addLog = (msg, type='info') =>
    setLog(prev => [...prev, { msg, type, time: new Date().toLocaleTimeString() }]);

  const handleProcess = async () => {
    setRunning(true); setDone(false); setError(null); setLog([]);
    addLog('Starting preprocessing pipeline...', 'info');

    try {
      if (filename) {
        addLog(`Processing file: ${filename}`, 'info');
        const res = await api.post('/data/process', {
          filename,
          missing_strategy:  config.missing,
          encoding_strategy: config.encoding,
          scaling_strategy:  config.scaling,
          outlier_strategy:  config.outliers,
        });
        const out = res.data?.data || res.data;
        addLog(`✅ Missing values handled (${config.missing})`, 'success');
        addLog(`✅ Categorical encoding applied (${config.encoding})`, 'success');
        addLog(`✅ Feature scaling done (${config.scaling})`, 'success');
        addLog(`✅ Outliers treated (${config.outliers})`, 'success');
        if (out?.rows_after)  addLog(`📊 Output: ${out.rows_after} rows`, 'info');
        if (out?.cols_after)  addLog(`📊 Output: ${out.cols_after} columns`, 'info');
      } else {
        // No file — simulate (still useful for demo)
        await new Promise(r => setTimeout(r, 400));
        addLog(`✅ Missing values handled (${config.missing})`, 'success');
        await new Promise(r => setTimeout(r, 300));
        addLog(`✅ Categorical encoding applied (${config.encoding})`, 'success');
        await new Promise(r => setTimeout(r, 300));
        addLog(`✅ Feature scaling done (${config.scaling})`, 'success');
        await new Promise(r => setTimeout(r, 300));
        addLog(`✅ Outliers treated (${config.outliers})`, 'success');
      }
      addLog('🎉 Pipeline complete! Data is ready for training.', 'success');
      setDone(true);
    } catch (e) {
      const msg = e.response?.data?.detail || e.message || 'Processing failed';
      setError(msg);
      addLog(`❌ Error: ${msg}`, 'error');
    }
    setRunning(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Settings className="w-6 h-6 text-blue-500"/> Data Processing
            </h1>
            <p className="text-slate-500 text-sm mt-0.5">
              {filename ? `File: ${filename}` : 'Configure your preprocessing pipeline'}
            </p>
          </div>
          {!filename && (
            <button onClick={() => navigate('/data/upload')}
              className="flex items-center gap-2 px-4 py-2 border border-blue-200 text-blue-600 rounded-lg hover:bg-blue-50 text-sm transition-colors">
              <Database className="w-4 h-4"/> Upload Dataset First
            </button>
          )}
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Config Steps */}
          <div className="lg:col-span-2 space-y-4">
            {!filename && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-3 text-amber-700 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0"/>
                No dataset loaded. You can still configure and preview the pipeline, or{' '}
                <button onClick={() => navigate('/data/upload')} className="underline font-semibold">upload a file</button>.
              </div>
            )}

            {STEPS.map((step, idx) => (
              <div key={step.id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-xl flex-shrink-0">
                      {step.icon}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{step.label}</p>
                      <p className="text-xs text-slate-500">{step.desc}</p>
                    </div>
                  </div>
                  <select
                    value={config[step.id]}
                    onChange={e => setConfig({ ...config, [step.id]: e.target.value })}
                    className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
                  >
                    {step.options.map(o => (
                      <option key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))}

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfig({ missing:'mean', encoding:'onehot', scaling:'standard', outliers:'iqr' })}
                className="flex items-center gap-2 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-slate-50 transition-colors"
              >
                <RefreshCw className="w-4 h-4"/> Reset
              </button>
              <button
                onClick={handleProcess}
                disabled={running}
                className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-md"
              >
                <Play className="w-4 h-4"/> {running ? 'Processing...' : 'Run Pipeline'}
              </button>
            </div>
          </div>

          {/* Status Panel */}
          <div className="space-y-4">
            {/* Config summary */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-3">Pipeline Config</h3>
              <div className="space-y-2">
                {STEPS.map(s => (
                  <div key={s.id} className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
                    <span className="text-sm text-slate-500">{s.label}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full capitalize">
                      {config[s.id]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Processing log */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-3">Execution Log</h3>
              {log.length === 0 ? (
                <p className="text-sm text-slate-400 italic">Run the pipeline to see output here...</p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {log.map((l, i) => (
                    <div key={i} className={`text-xs flex items-start gap-2 p-2 rounded-lg ${
                      l.type==='success' ? 'bg-green-50 text-green-700' :
                      l.type==='error'   ? 'bg-red-50 text-red-700' :
                      'bg-slate-50 text-slate-600'
                    }`}>
                      <span className="text-slate-400 flex-shrink-0">{l.time}</span>
                      <span>{l.msg}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Next step */}
            {done && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle className="w-5 h-5 text-green-600"/>
                  <p className="font-bold text-green-800">Pipeline Complete!</p>
                </div>
                <p className="text-sm text-green-700 mb-4">Your data is clean and ready for model training.</p>
                <button
                  onClick={() => navigate('/model/training', { state: { datasetAnalysis } })}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors"
                >
                  <ChevronRight className="w-4 h-4"/> Go to Model Training
                </button>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-1">
                  <AlertCircle className="w-4 h-4 text-red-500"/>
                  <p className="font-semibold text-red-700 text-sm">Error</p>
                </div>
                <p className="text-xs text-red-600">{error}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
