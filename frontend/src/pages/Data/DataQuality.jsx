import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, AlertTriangle, Info, CheckCircle, Loader, Database } from 'lucide-react';
import qualityService from '../../services/qualityService';

const GRADE_COLORS = { A: '#10B981', B: '#0EA5E9', C: '#F59E0B', D: '#F97316', F: '#EF4444' };
const GRADE_BG    = { A: 'from-emerald-400 to-teal-500', B: 'from-blue-400 to-cyan-500',
                      C: 'from-amber-400 to-orange-400', D: 'from-orange-400 to-red-400', F: 'from-red-400 to-rose-600' };

const SEVERITY_ICON = {
  high:   <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />,
  medium: <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />,
  info:   <Info          className="w-4 h-4 text-blue-500 flex-shrink-0" />,
};

export default function DataQuality() {
  const [filename, setFilename]   = useState('');
  const [targetCol, setTargetCol] = useState('');
  const [loading, setLoading]     = useState(false);
  const [report, setReport]       = useState(null);
  const [error, setError]         = useState('');

  const handleCheck = async () => {
    if (!filename) { setError('Enter a filename.'); return; }
    setLoading(true); setError(''); setReport(null);
    try {
      const res = await qualityService.checkQuality(filename, targetCol || null);
      setReport(res);
    } catch (e) {
      setError(e?.response?.data?.detail || e.message);
    } finally { setLoading(false); }
  };

  const hs = report?.health_score;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 p-6">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <motion.div initial={{ opacity:0, y:-20 }} animate={{ opacity:1, y:0 }} className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600
                            flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-800">Dataset Quality Checker</h1>
              <p className="text-slate-500">Health Score · Problem Detection · Smart Recommendations</p>
            </div>
          </div>
        </motion.div>

        {/* Input Row */}
        <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }}
          className="bg-white rounded-2xl shadow-xl border border-emerald-100 p-6 mb-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-48">
              <label className="block text-sm font-medium text-slate-600 mb-1">Dataset Filename</label>
              <input value={filename} onChange={e => setFilename(e.target.value)}
                placeholder="e.g. insurance_data.csv"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm
                           focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-slate-50" />
            </div>
            <div className="flex-1 min-w-48">
              <label className="block text-sm font-medium text-slate-600 mb-1">Target Column (optional)</label>
              <input value={targetCol} onChange={e => setTargetCol(e.target.value)}
                placeholder="e.g. charges"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm
                           focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-slate-50" />
            </div>
            <button onClick={handleCheck} disabled={loading}
              className="px-8 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white
                         font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all
                         disabled:opacity-60 flex items-center gap-2">
              {loading ? <><Loader className="w-4 h-4 animate-spin" />Checking…</> : <><ShieldCheck className="w-4 h-4" />Check Quality</>}
            </button>
          </div>
          {error && <div className="mt-3 flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg border border-red-200">
            <AlertTriangle className="w-4 h-4" />{error}</div>}
        </motion.div>

        {loading && (
          <div className="bg-white rounded-2xl shadow-xl p-16 flex flex-col items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center animate-pulse">
              <ShieldCheck className="w-10 h-10 text-emerald-400" />
            </div>
            <p className="text-slate-500">Analyzing dataset quality…</p>
          </div>
        )}

        {report && !loading && (
          <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} className="space-y-6">

            {/* Health Score Hero */}
            <div className={`bg-gradient-to-br ${GRADE_BG[hs?.grade] || 'from-gray-400 to-gray-600'}
                            rounded-2xl p-8 text-white shadow-2xl flex flex-col md:flex-row
                            items-center justify-between gap-6`}>
              <div>
                <div className="text-6xl font-black mb-2">{hs?.score} <span className="text-3xl font-bold opacity-80">/ 100</span></div>
                <div className="text-2xl font-semibold mb-1">Grade: {hs?.grade}</div>
                <div className="opacity-90 text-lg">{hs?.verdict}</div>
              </div>
              <div className="flex flex-col gap-2 min-w-64">
                {(hs?.deductions || []).map((d, i) => (
                  <div key={i} className="bg-white/20 rounded-xl px-4 py-2 flex justify-between text-sm">
                    <span>{d.reason}</span>
                    <span className="font-bold">−{d.points}</span>
                  </div>
                ))}
                {hs?.deductions?.length === 0 && (
                  <div className="bg-white/20 rounded-xl px-4 py-3 text-center font-semibold">
                    No deductions — Perfect dataset!
                  </div>
                )}
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label:'Total Rows',      val: report.quality_report?.total_rows,     color:'text-blue-600'   },
                { label:'Total Columns',   val: report.quality_report?.total_columns,  color:'text-violet-600' },
                { label:'Missing %',       val: `${report.quality_report?.missing_percent}%`, color:'text-amber-600'  },
                { label:'Duplicate Rows',  val: report.quality_report?.duplicate_rows, color:'text-red-600'    },
              ].map((s, i) => (
                <div key={i} className="bg-white rounded-2xl shadow-lg border border-slate-100 p-5 text-center">
                  <div className={`text-3xl font-bold ${s.color} mb-1`}>{s.val}</div>
                  <div className="text-xs text-slate-400">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Detected Problems */}
            {report.detected_problems?.length > 0 && (
              <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6">
                <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" /> Detected Problems
                </h3>
                <div className="space-y-3">
                  {report.detected_problems.map((p, i) => (
                    <div key={i} className={`flex items-start gap-3 p-3 rounded-xl border
                      ${p.severity==='high' ? 'bg-red-50 border-red-200' :
                        p.severity==='medium' ? 'bg-amber-50 border-amber-200' : 'bg-blue-50 border-blue-200'}`}>
                      {SEVERITY_ICON[p.severity]}
                      <div>
                        <span className="text-sm font-semibold text-slate-700 capitalize">
                          {p.type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-sm text-slate-500 ml-2">— {p.message}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            {report.recommendations?.length > 0 && (
              <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6">
                <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-500" /> Smart Recommendations
                </h3>
                <ul className="space-y-2">
                  {report.recommendations.map((r, i) => (
                    <li key={i} className="flex items-start gap-3 p-3 bg-emerald-50 border
                                          border-emerald-100 rounded-xl text-sm text-slate-700">
                      <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Outlier Table */}
            {report.outlier_analysis?.columns && (
              <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6">
                <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                  <Database className="w-5 h-5 text-blue-500" /> Outlier Analysis
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-slate-400 border-b border-slate-100">
                        <th className="pb-2 font-medium">Column</th>
                        <th className="pb-2 font-medium">Outliers</th>
                        <th className="pb-2 font-medium">%</th>
                        <th className="pb-2 font-medium">Severity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(report.outlier_analysis.columns).map(([col, info]) => (
                        <tr key={col} className="border-b border-slate-50 hover:bg-slate-50">
                          <td className="py-2 font-medium text-slate-700">{col}</td>
                          <td className="py-2 text-slate-500">{info.outlier_count}</td>
                          <td className="py-2 text-slate-500">{info.outlier_percent}%</td>
                          <td className="py-2">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold
                              ${info.severity==='high' ? 'bg-red-100 text-red-600' :
                                info.severity==='medium' ? 'bg-amber-100 text-amber-600' :
                                'bg-emerald-100 text-emerald-600'}`}>
                              {info.severity}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
