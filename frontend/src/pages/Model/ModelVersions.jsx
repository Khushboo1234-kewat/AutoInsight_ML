import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GitBranch, RotateCcw, ArrowLeftRight, Trash2, Tag, CheckCircle, Plus, Loader } from 'lucide-react';
import versionsService from '../../services/versionsService';

export default function ModelVersions() {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading]   = useState(false);
  const [v1, setV1]             = useState(null);
  const [v2, setV2]             = useState(null);
  const [comparison, setComp]   = useState(null);
  const [comparing, setComparing] = useState(false);
  const [msg, setMsg]           = useState('');

  const load = async () => {
    setLoading(true);
    try { const r = await versionsService.listVersions(); setVersions(r.versions || []); }
    catch(e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleRollback = async (id) => {
    try {
      await versionsService.rollback(id);
      setMsg('✅ Rolled back successfully!'); load();
    } catch(e) { setMsg('❌ ' + (e?.response?.data?.detail || e.message)); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this version?')) return;
    try { await versionsService.deleteVersion(id); load(); }
    catch(e) { setMsg('❌ ' + (e?.response?.data?.detail || e.message)); }
  };

  const handleCompare = async () => {
    if (!v1 || !v2) return;
    setComparing(true); setComp(null);
    try { const r = await versionsService.compareVersions(v1.id, v2.id); setComp(r); }
    catch(e) { setMsg('❌ ' + (e?.response?.data?.detail || e.message)); }
    finally { setComparing(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-6">
      <div className="max-w-6xl mx-auto">

        <motion.div initial={{ opacity:0, y:-20 }} animate={{ opacity:1, y:0 }} className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600
                              flex items-center justify-center shadow-lg">
                <GitBranch className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-slate-800">Model Versions</h1>
                <p className="text-slate-500">Register · Compare · Rollback — like MLflow</p>
              </div>
            </div>
            <button onClick={load}
              className="px-4 py-2 bg-indigo-50 border border-indigo-200 text-indigo-600
                         rounded-xl text-sm font-medium hover:bg-indigo-100 transition-all">
              Refresh
            </button>
          </div>
          {msg && <div className="mt-3 p-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-600">{msg}</div>}
        </motion.div>

        {loading && (
          <div className="flex justify-center py-20">
            <Loader className="w-8 h-8 text-indigo-400 animate-spin" />
          </div>
        )}

        {!loading && versions.length === 0 && (
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-16 text-center">
            <GitBranch className="w-16 h-16 text-indigo-100 mx-auto mb-4" />
            <p className="text-slate-400 text-lg">No model versions registered yet.</p>
            <p className="text-slate-300 text-sm mt-1">Train a model and register it to start versioning.</p>
          </div>
        )}

        {/* Version Cards */}
        {versions.length > 0 && (
          <div className="grid gap-4 mb-6">
            {versions.map((v) => (
              <motion.div key={v.id} initial={{ opacity:0, x:-20 }} animate={{ opacity:1, x:0 }}
                className={`bg-white rounded-2xl shadow-lg border-2 p-5 transition-all
                            ${v.is_active ? 'border-indigo-400 shadow-indigo-100' : 'border-slate-100'}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white
                                    ${v.is_active ? 'bg-gradient-to-br from-indigo-500 to-violet-600' : 'bg-slate-200'}`}>
                      {v.version}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800">{v.model_name}
                        {v.is_active && <span className="ml-2 px-2 py-0.5 bg-indigo-100 text-indigo-600 text-xs rounded-full font-semibold">ACTIVE</span>}
                      </div>
                      <div className="text-xs text-slate-400">{v.model_type} · {v.task_type} · {v.registered_at?.slice(0,10)}</div>
                    </div>
                  </div>

                  {/* Metrics */}
                  <div className="flex gap-3 flex-wrap">
                    {Object.entries(v.metrics || {}).map(([k, val]) => (
                      <div key={k} className="bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-1.5 text-center min-w-16">
                        <div className="text-sm font-bold text-indigo-600">{typeof val === 'number' ? val.toFixed(3) : val}</div>
                        <div className="text-xs text-slate-400">{k.replace(/_/g,' ')}</div>
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button onClick={() => setV1(v)} title="Select as V1 for compare"
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all
                                  ${v1?.id===v.id ? 'bg-blue-500 text-white border-blue-500' : 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100'}`}>
                      A
                    </button>
                    <button onClick={() => setV2(v)} title="Select as V2 for compare"
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all
                                  ${v2?.id===v.id ? 'bg-violet-500 text-white border-violet-500' : 'bg-violet-50 text-violet-600 border-violet-200 hover:bg-violet-100'}`}>
                      B
                    </button>
                    {!v.is_active && (
                      <button onClick={() => handleRollback(v.id)} title="Rollback to this version"
                        className="px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50
                                   text-emerald-600 border border-emerald-200 hover:bg-emerald-100 transition-all flex items-center gap-1">
                        <RotateCcw className="w-3 h-3" /> Rollback
                      </button>
                    )}
                    <button onClick={() => handleDelete(v.id)} title="Delete version"
                      className="px-3 py-2 rounded-xl bg-red-50 text-red-400 border border-red-100
                                 hover:bg-red-100 transition-all">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                {v.notes && <p className="mt-3 text-sm text-slate-500 italic">{v.notes}</p>}
                {v.tags?.length > 0 && (
                  <div className="mt-2 flex gap-1 flex-wrap">
                    {v.tags.map((t,i) => (
                      <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full text-xs flex items-center gap-1">
                        <Tag className="w-2.5 h-2.5" />{t}
                      </span>
                    ))}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}

        {/* Comparison Tool */}
        {(v1 || v2) && (
          <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}
            className="bg-white rounded-2xl shadow-xl border border-indigo-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5 text-indigo-500" /> Compare Versions
              </h3>
              <button onClick={handleCompare} disabled={!v1 || !v2 || comparing}
                className="px-5 py-2 bg-gradient-to-r from-indigo-500 to-violet-600 text-white
                           rounded-xl text-sm font-semibold shadow-lg disabled:opacity-50 flex items-center gap-2">
                {comparing ? <Loader className="w-4 h-4 animate-spin" /> : <ArrowLeftRight className="w-4 h-4" />}
                Compare
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className={`p-3 rounded-xl border-2 ${v1 ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-slate-50'}`}>
                <div className="text-xs text-slate-400 mb-1">Version A</div>
                <div className="font-semibold text-slate-700">{v1 ? `${v1.model_name} ${v1.version}` : 'Select a version (click A)'}</div>
              </div>
              <div className={`p-3 rounded-xl border-2 ${v2 ? 'border-violet-400 bg-violet-50' : 'border-slate-200 bg-slate-50'}`}>
                <div className="text-xs text-slate-400 mb-1">Version B</div>
                <div className="font-semibold text-slate-700">{v2 ? `${v2.model_name} ${v2.version}` : 'Select a version (click B)'}</div>
              </div>
            </div>

            {comparison && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-400 border-b border-slate-100">
                      <th className="pb-2">Metric</th>
                      <th className="pb-2">Version A</th>
                      <th className="pb-2">Version B</th>
                      <th className="pb-2">Delta</th>
                      <th className="pb-2">Improved?</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(comparison.metric_comparison || {}).map(([k, diff]) => (
                      <tr key={k} className="border-b border-slate-50 hover:bg-slate-50">
                        <td className="py-2 font-medium text-slate-600 capitalize">{k.replace(/_/g,' ')}</td>
                        <td className="py-2 font-mono text-blue-600">{diff.v1 ?? '—'}</td>
                        <td className="py-2 font-mono text-violet-600">{diff.v2 ?? '—'}</td>
                        <td className="py-2 font-mono">
                          {diff.delta !== null ? (
                            <span className={diff.delta > 0 ? 'text-emerald-600' : diff.delta < 0 ? 'text-red-500' : 'text-slate-400'}>
                              {diff.delta > 0 ? '+' : ''}{diff.delta}
                            </span>
                          ) : '—'}
                        </td>
                        <td className="py-2">
                          {diff.improved === true  && <CheckCircle className="w-4 h-4 text-emerald-500" />}
                          {diff.improved === false && <span className="text-red-400 text-lg leading-none">↓</span>}
                          {diff.improved === null  && <span className="text-slate-300">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
