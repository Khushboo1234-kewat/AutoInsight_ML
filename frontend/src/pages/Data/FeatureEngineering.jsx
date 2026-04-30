import { useState } from 'react';
import { motion } from 'framer-motion';
import { Layers, Wand2, Calendar, TrendingUp, Hash, Type, CheckCircle, Loader, AlertCircle, Eye } from 'lucide-react';
import featuresService from '../../services/featuresService';

export default function FeatureEngineering() {
    const [filename, setFilename] = useState('');
    const [targetCol, setTargetCol] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [previewLoading, setPreviewLoading] = useState(false);
    const [showPreview, setShowPreview] = useState(false);

    const [config, setConfig] = useState({
        enable_polynomial: true,
        polynomial_degree: 2,
        poly_top_n: 5,
        enable_date_decompose: true,
        enable_log_transform: true,
        enable_binning: true,
        bins: 5,
        enable_interactions: true,
        interaction_top_n: 4,
        enable_tfidf: false,
        tfidf_max_features: 20
    });

    const handleRun = async () => {
        if (!filename) { setError('Please enter a dataset filename.'); return; }
        setLoading(true); setError(''); setResult(null);
        try {
            const res = await featuresService.engineerFeatures({
                filename,
                target_column: targetCol || null,
                ...config
            });
            setResult(res);
        } catch (e) {
            setError(e?.response?.data?.detail || e.message);
        } finally { setLoading(false); }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-6">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                            <Layers className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-slate-800">Auto Feature Engineering</h1>
                            <p className="text-slate-500">Transform your data into intelligence — automatically</p>
                        </div>
                    </div>
                </motion.div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Config Sidebar */}
                    <div className="lg:col-span-1 space-y-6">
                        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-2xl shadow-xl border border-indigo-100 p-6 space-y-5">
                            <h2 className="text-lg font-semibold text-slate-700 flex items-center gap-2">
                                <Wand2 className="w-5 h-5 text-indigo-500" /> Parameters
                            </h2>
                            <div>
                                <label className="block text-sm font-medium text-slate-600 mb-1">Source Filename</label>
                                <input value={filename} onChange={e => setFilename(e.target.value)} placeholder="e.g. sales.csv" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-slate-50" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-600 mb-1">Target Column (to exclude)</label>
                                <input value={targetCol} onChange={e => setTargetCol(e.target.value)} placeholder="e.g. revenue" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-slate-50" />
                            </div>

                            <div className="space-y-3 pt-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2"><Calendar className="w-4 h-4 text-orange-500" /> Date Decompose</label>
                                    <input type="checkbox" checked={config.enable_date_decompose} onChange={e => setConfig({...config, enable_date_decompose: e.target.checked})} className="toggle toggle-indigo" />
                                </div>
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-500" /> Log Transforms</label>
                                    <input type="checkbox" checked={config.enable_log_transform} onChange={e => setConfig({...config, enable_log_transform: e.target.checked})} className="toggle toggle-emerald" />
                                </div>
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2"><Hash className="w-4 h-4 text-blue-500" /> Binning</label>
                                    <input type="checkbox" checked={config.enable_binning} onChange={e => setConfig({...config, enable_binning: e.target.checked})} className="toggle toggle-blue" />
                                </div>
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2"><Layers className="w-4 h-4 text-violet-500" /> Interaction Terms</label>
                                    <input type="checkbox" checked={config.enable_interactions} onChange={e => setConfig({...config, enable_interactions: e.target.checked})} className="toggle toggle-violet" />
                                </div>
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2"><Type className="w-4 h-4 text-pink-500" /> TF-IDF (Text)</label>
                                    <input type="checkbox" checked={config.enable_tfidf} onChange={e => setConfig({...config, enable_tfidf: e.target.checked})} className="toggle toggle-pink" />
                                </div>
                            </div>

                            {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

                            <button onClick={handleRun} disabled={loading} className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                                {loading ? <><Loader className="w-4 h-4 animate-spin" /> Engineering...</> : <><Wand2 className="w-4 h-4" /> Auto Engineer</>}
                            </button>
                        </motion.div>
                    </div>

                    {/* Main Content / Results */}
                    <div className="lg:col-span-2">
                        {!result && !loading && (
                            <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-16 text-center h-full flex flex-col justify-center items-center">
                                <Wand2 className="w-16 h-16 text-indigo-100 mb-4" />
                                <h3 className="text-xl font-semibold text-slate-800 mb-2">Ready to Transform</h3>
                                <p className="text-slate-500 max-w-sm">Select your dataset and choose engineering options to generate advanced features automatically.</p>
                            </div>
                        )}

                        {loading && (
                            <div className="bg-white rounded-2xl shadow-xl p-16 flex flex-col items-center justify-center gap-4 h-full">
                                <div className="w-20 h-20 rounded-full bg-indigo-50 flex items-center justify-center animate-spin border-4 border-indigo-500 border-t-transparent"></div>
                                <p className="text-slate-600 font-medium">Applying transformations...</p>
                                <p className="text-slate-400 text-sm">Polynomials · Date Decomposition · Normalization</p>
                            </div>
                        )}

                        {result && !loading && (
                            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
                                {/* Success Header */}
                                <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-6 text-white shadow-xl flex items-center justify-between">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <CheckCircle className="w-6 h-6" />
                                            <span className="text-xl font-bold">Engineering Success!</span>
                                        </div>
                                        <p className="opacity-90">{result.total_new_features} new features added</p>
                                    </div>
                                    <div className="bg-white/20 px-4 py-2 rounded-xl text-center backdrop-blur-sm">
                                        <div className="text-sm font-bold">{result.new_shape[1]}</div>
                                        <div className="text-[10px] uppercase opacity-70">Total Features</div>
                                    </div>
                                </div>

                                {/* Breakdown */}
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                    {Object.entries(result.new_feature_breakdown).map(([key, count]) => (
                                        <div key={key} className="bg-white rounded-xl shadow-md border border-slate-100 p-4">
                                            <div className="text-2xl font-bold text-slate-800">{count}</div>
                                            <div className="text-xs text-slate-400 capitalize">{key.replace(/_/g, ' ')}</div>
                                        </div>
                                    ))}
                                </div>

                                {/* Filename & Download */}
                                <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-6 flex items-center justify-between">
                                    <div>
                                        <div className="text-sm font-medium text-slate-500 mb-1">Enriched Dataset Saved</div>
                                        <div className="text-lg font-bold text-indigo-700 font-mono">{result.enriched_filename}</div>
                                    </div>
                                    <button onClick={() => setShowPreview(!showPreview)} className="px-4 py-2 bg-white text-indigo-600 border border-indigo-200 rounded-xl text-sm font-semibold hover:bg-white shadow-sm flex items-center gap-2">
                                        <Eye className="w-4 h-4" /> {showPreview ? 'Hide Preview' : 'Show Preview'}
                                    </button>
                                </div>

                                {showPreview && result.preview && (
                                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
                                        <div className="p-4 border-b border-slate-50 font-semibold text-slate-700">Data Preview (Engineered Features)</div>
                                        <div className="overflow-x-auto max-h-96">
                                            <table className="w-full text-xs">
                                                <thead className="bg-slate-50 sticky top-0">
                                                    <tr>
                                                        {Object.keys(result.preview[0] || {}).map(k => (
                                                            <th key={k} className="px-4 py-3 text-left font-bold text-slate-600 truncate max-w-32">{k}</th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {result.preview.map((row, i) => (
                                                        <tr key={i} className="border-b border-slate-50 hover:bg-indigo-50 transition-colors">
                                                            {Object.values(row).map((v, j) => (
                                                                <td key={j} className="px-4 py-3 text-slate-500">
                                                                    {typeof v === 'number' ? (v % 1 === 0 ? v : v.toFixed(3)) : String(v)}
                                                                </td>
                                                            ))}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </motion.div>
                                )}
                            </motion.div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
