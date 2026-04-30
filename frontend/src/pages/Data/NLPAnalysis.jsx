import { useState } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, Search, TrendingUp, BarChart3, Database, Play, Loader, CheckCircle, AlertCircle } from 'lucide-react';
import nlpService from '../../services/nlpService';

export default function NLPAnalysis() {
    const [filename, setFilename] = useState('');
    const [textCol, setTextCol] = useState('');
    const [analyzing, setAnalyzing] = useState(false);
    const [report, setReport] = useState(null);
    const [error, setError] = useState('');

    // Sentiment State
    const [singleText, setSingleText] = useState('');
    const [sentimentResult, setSentimentResult] = useState(null);
    const [sentimentLoading, setSentimentLoading] = useState(false);

    const handleAnalyzeColumn = async () => {
        if (!filename || !textCol) { setError('Both filename and text column are required.'); return; }
        setAnalyzing(true); setError(''); setReport(null);
        try {
            const res = await nlpService.analyzeColumn(filename, textCol);
            setReport(res);
        } catch (e) {
            setError(e?.response?.data?.detail || e.message);
        } finally { setAnalyzing(false); }
    };

    const handleSingleSentiment = async () => {
        if (!singleText) return;
        setSentimentLoading(true);
        try {
            const res = await nlpService.analyzeSentiment([singleText]);
            setSentimentResult(res.results[0]);
        } catch (e) {
            console.error(e);
        } finally { setSentimentLoading(false); }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-blue-50 p-6">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-blue-500 flex items-center justify-center shadow-lg">
                            <MessageSquare className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-slate-800">NLP Discovery</h1>
                            <p className="text-slate-500">Sentiment analysis · Keywords · Topic extraction</p>
                        </div>
                    </div>
                </motion.div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left: Input & Single Analysis */}
                    <div className="space-y-6">
                        {/* Dataset Analysis */}
                        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-2xl shadow-xl border border-pink-100 p-6 space-y-4">
                            <h2 className="font-semibold text-slate-700 flex items-center gap-2">
                                <Database className="w-5 h-5 text-pink-500" /> Analyze Dataset Column
                            </h2>
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Dataset Filename</label>
                                <input value={filename} onChange={e => setFilename(e.target.value)} placeholder="e.g. reviews.csv" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 bg-slate-50" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Text Column Name</label>
                                <input value={textCol} onChange={e => setTextCol(e.target.value)} placeholder="e.g. review_body" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 bg-slate-50" />
                            </div>
                            {error && <div className="text-red-500 text-xs flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {error}</div>}
                            <button onClick={handleAnalyzeColumn} disabled={analyzing} className="w-full py-3 bg-gradient-to-r from-pink-500 to-blue-500 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                                {analyzing ? <Loader className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} Analyze Column
                            </button>
                        </motion.div>

                        {/* Quick Sentiment */}
                        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-2xl shadow-xl border border-blue-100 p-6 space-y-4">
                            <h2 className="font-semibold text-slate-700 flex items-center gap-2">
                                <Search className="w-5 h-5 text-blue-500" /> Quick Sentiment Analysis
                            </h2>
                            <textarea value={singleText} onChange={e => setSingleText(e.target.value)} placeholder="Enter some text to analyze sentiment..." rows={3} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-slate-50 resize-none font-sans" />
                            <button onClick={handleSingleSentiment} disabled={sentimentLoading} className="w-full py-2 bg-blue-50 text-blue-600 border border-blue-200 rounded-xl text-sm font-semibold hover:bg-blue-100 transition-all">
                                {sentimentLoading ? <Loader className="w-4 h-4 animate-spin mx-auto" /> : 'Analyze Sentiment'}
                            </button>

                            {sentimentResult && (
                                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={`p-4 rounded-xl border text-center ${
                                    sentimentResult.label === 'positive' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
                                    sentimentResult.label === 'negative' ? 'bg-rose-50 border-rose-200 text-rose-700' :
                                    'bg-slate-50 border-slate-200 text-slate-700'
                                }`}>
                                    <div className="text-2xl font-bold capitalize mb-1">{sentimentResult.label}</div>
                                    <div className="text-xs opacity-75">Polarity: {sentimentResult.polarity} · Subjectivity: {sentimentResult.subjectivity}</div>
                                </motion.div>
                            )}
                        </motion.div>
                    </div>

                    {/* Right: Results Display */}
                    <div className="lg:col-span-2">
                        {!report && !analyzing && (
                            <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-16 text-center h-full flex flex-col justify-center items-center">
                                <MessageSquare className="w-16 h-16 text-pink-100 mb-4" />
                                <h3 className="text-xl font-semibold text-slate-800 mb-2">NLP Analysis Lab</h3>
                                <p className="text-slate-500 max-w-sm">Enter a text column from your dataset to perform deep analysis on sentiment, keyword importance, and text statistics.</p>
                            </div>
                        )}

                        {analyzing && (
                            <div className="bg-white rounded-2xl shadow-xl p-16 h-full flex flex-col items-center justify-center gap-4">
                                <div className="flex gap-2">
                                    <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="w-4 h-4 bg-pink-400 rounded-full" />
                                    <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-4 h-4 bg-purple-400 rounded-full" />
                                    <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-4 h-4 bg-blue-400 rounded-full" />
                                </div>
                                <p className="text-slate-600 font-medium">Analyzing text patterns...</p>
                                <p className="text-slate-400 text-xs">Vectorizing · Computing TF-IDF · Scoring Sentiment</p>
                            </div>
                        )}

                        {report && (
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                                {/* Stats Cards */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {[
                                        { label: 'Avg Words', val: report.text_stats?.avg_word_count, color: 'text-blue-600' },
                                        { label: 'Max Words', val: report.text_stats?.max_word_count, color: 'text-indigo-600' },
                                        { label: 'Sample Size', val: report.text_stats?.total_texts, color: 'text-purple-600' },
                                        { label: 'Avg Length', val: report.text_stats?.avg_char_length, color: 'text-pink-600' },
                                    ].map((s, i) => (
                                        <div key={i} className="bg-white rounded-xl shadow-lg border border-slate-100 p-4 text-center">
                                            <div className={`text-2xl font-bold ${s.color}`}>{s.val}</div>
                                            <div className="text-[10px] text-slate-400 uppercase font-bold">{s.label}</div>
                                        </div>
                                    ))}
                                </div>

                                {/* Sentiment Distribution */}
                                {report.sentiment_distribution && (
                                    <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6">
                                        <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                                            <TrendingUp className="w-5 h-5 text-emerald-500" /> Sentiment Distribution (Sample)
                                        </h3>
                                        <div className="flex items-center h-8 w-full rounded-full overflow-hidden shadow-inner">
                                            {Object.entries(report.sentiment_distribution).map(([label, count]) => {
                                                const total = Object.values(report.sentiment_distribution).reduce((a, b) => a + b, 0);
                                                const pct = (count / total) * 100;
                                                const color = label === 'positive' ? 'bg-emerald-400' : label === 'negative' ? 'bg-rose-400' : 'bg-slate-300';
                                                return pct > 0 ? (
                                                    <div key={label} style={{ width: `${pct}%` }} className={`${color} h-full transition-all flex items-center justify-center text-[10px] font-bold text-white`}>
                                                        {pct > 15 && `${Math.round(pct)}%`}
                                                    </div>
                                                ) : null;
                                            })}
                                        </div>
                                        <div className="flex justify-center gap-6 mt-4">
                                            {['positive', 'neutral', 'negative'].map(l => (
                                                <div key={l} className="flex items-center gap-1.5">
                                                    <div className={`w-3 h-3 rounded-full ${l === 'positive' ? 'bg-emerald-400' : l === 'negative' ? 'bg-rose-400' : 'bg-slate-300'}`} />
                                                    <span className="text-xs text-slate-500 capitalize">{l} ({report.sentiment_distribution[l]})</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Top Keywords */}
                                <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6">
                                    <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                                        <BarChart3 className="w-5 h-5 text-indigo-500" /> Top Keywords (TF-IDF Scored)
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {report.top_keywords?.map((kw, i) => (
                                            <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg group hover:bg-indigo-50 hover:border-indigo-100 transition-all">
                                                <span className="text-sm font-medium text-slate-700 group-hover:text-indigo-700">{kw.keyword}</span>
                                                <span className="text-[10px] bg-white px-1.5 py-0.5 rounded text-slate-400 group-hover:text-indigo-400 font-mono">{kw.score.toFixed(3)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Sample Texts */}
                                <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6">
                                    <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                                        <Database className="w-5 h-5 text-slate-400" /> Data Sample
                                    </h3>
                                    <div className="space-y-3">
                                        {report.sample_texts?.map((t, i) => (
                                            <div key={i} className="p-3 bg-slate-50 rounded-xl text-sm text-slate-600 border border-slate-50 italic">
                                                "{t.length > 150 ? t.substring(0, 150) + '...' : t}"
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
