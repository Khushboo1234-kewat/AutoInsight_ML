import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Rocket, Copy, FileCode, Terminal, CheckCircle, Trash2, Loader, Package } from 'lucide-react';
import deployService from '../../services/deployService';

export default function Deploy() {
  const [deployments, setDeployments] = useState([]);
  const [loading, setLoading]         = useState(false);
  const [deploying, setDeploying]     = useState(false);
  const [selected, setSelected]       = useState(null);
  const [codeView, setCodeView]       = useState(''); // 'dockerfile' | 'server'
  const [codeContent, setCodeContent] = useState('');
  const [msg, setMsg]                 = useState('');
  const [form, setForm] = useState({
    model_path: '', model_name: '', task_type: 'classification',
    feature_columns: '', target_column: '', description: '',
  });

  const load = async () => {
    setLoading(true);
    try { const r = await deployService.listDeployments(); setDeployments(r.deployments || []); }
    catch(e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDeploy = async () => {
    if (!form.model_path || !form.model_name) { setMsg('❌ Model path and name are required.'); return; }
    setDeploying(true); setMsg('');
    try {
      const payload = {
        ...form,
        feature_columns: form.feature_columns.split(',').map(s => s.trim()).filter(Boolean),
      };
      const r = await deployService.deployModel(payload);
      setMsg(`✅ Deployed! ID: ${r.deploy_id}`);
      load();
    } catch(e) { setMsg('❌ ' + (e?.response?.data?.detail || e.message)); }
    finally { setDeploying(false); }
  };

  const handleViewCode = async (id, type) => {
    try {
      const r = type === 'dockerfile'
        ? await deployService.getDockerfile(id)
        : await deployService.getServerCode(id);
      setCodeContent(r.dockerfile || r.code || '');
      setCodeView(type);
      setSelected(id);
    } catch(e) { setMsg('❌ ' + e.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this deployment?')) return;
    try { await deployService.removeDeployment(id); load(); }
    catch(e) { setMsg('❌ ' + e.message); }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setMsg('✅ Copied to clipboard!');
    setTimeout(() => setMsg(''), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-rose-50 p-6">
      <div className="max-w-6xl mx-auto">

        <motion.div initial={{ opacity:0, y:-20 }} animate={{ opacity:1, y:0 }} className="mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600
                            flex items-center justify-center shadow-lg">
              <Rocket className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-800">One-Click Deployment</h1>
              <p className="text-slate-500">Generate FastAPI server + Dockerfile for any trained model</p>
            </div>
          </div>
          {msg && <div className="mt-3 p-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700">{msg}</div>}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* Deploy Form */}
          <motion.div initial={{ opacity:0, x:-20 }} animate={{ opacity:1, x:0 }}
            className="lg:col-span-2 bg-white rounded-2xl shadow-xl border border-orange-100 p-6 space-y-4 h-fit">
            <h2 className="font-semibold text-slate-700 flex items-center gap-2">
              <Package className="w-5 h-5 text-orange-500" /> Deploy a Model
            </h2>
            {[
              { key:'model_path',    label:'Model Filename (.joblib)', placeholder:'e.g. data.csv_random_forest.joblib' },
              { key:'model_name',    label:'Deployment Name',          placeholder:'e.g. insurance-predictor' },
              { key:'target_column', label:'Target Column',            placeholder:'e.g. charges' },
              { key:'feature_columns', label:'Feature Columns (comma-separated)', placeholder:'age, bmi, smoker, ...' },
              { key:'description',   label:'Description (optional)',   placeholder:'Brief description of this model' },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-xs font-medium text-slate-500 mb-1">{f.label}</label>
                <input value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm
                             focus:outline-none focus:ring-2 focus:ring-orange-400 bg-slate-50" />
              </div>
            ))}
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Task Type</label>
              <select value={form.task_type} onChange={e => setForm(p => ({ ...p, task_type: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm
                           focus:outline-none focus:ring-2 focus:ring-orange-400 bg-slate-50">
                <option value="classification">Classification</option>
                <option value="regression">Regression</option>
                <option value="clustering">Clustering</option>
              </select>
            </div>
            <button onClick={handleDeploy} disabled={deploying}
              className="w-full py-3 bg-gradient-to-r from-orange-500 to-rose-600 text-white
                         font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all
                         disabled:opacity-60 flex items-center justify-center gap-2">
              {deploying ? <><Loader className="w-4 h-4 animate-spin" />Deploying…</> : <><Rocket className="w-4 h-4" />Deploy Model</>}
            </button>
          </motion.div>

          {/* Deployments List */}
          <div className="lg:col-span-3 space-y-4">
            {loading && <div className="flex justify-center py-10"><Loader className="w-7 h-7 text-orange-400 animate-spin" /></div>}

            {!loading && deployments.length === 0 && (
              <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-12 text-center">
                <Rocket className="w-14 h-14 text-orange-100 mx-auto mb-3" />
                <p className="text-slate-400">No deployments yet. Deploy your first model!</p>
              </div>
            )}

            {deployments.map((d, i) => (
              <motion.div key={d.deploy_id} initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white rounded-2xl shadow-lg border border-slate-100 p-5">

                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="font-semibold text-slate-800 text-lg">{d.model_name}</div>
                    <div className="text-xs text-slate-400">{d.deploy_id} · {d.task_type} · {d.deployed_at?.slice(0,10)}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleViewCode(d.deploy_id, 'server')}
                      className="px-3 py-1.5 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg text-xs font-medium flex items-center gap-1 hover:bg-blue-100">
                      <FileCode className="w-3 h-3" />server.py
                    </button>
                    <button onClick={() => handleViewCode(d.deploy_id, 'dockerfile')}
                      className="px-3 py-1.5 bg-slate-50 text-slate-600 border border-slate-200 rounded-lg text-xs font-medium flex items-center gap-1 hover:bg-slate-100">
                      <Package className="w-3 h-3" />Dockerfile
                    </button>
                    <button onClick={() => handleDelete(d.deploy_id)}
                      className="px-2 py-1.5 bg-red-50 text-red-400 border border-red-100 rounded-lg hover:bg-red-100">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Run command */}
                <div className="bg-slate-900 rounded-xl p-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Terminal className="w-4 h-4 text-green-400 flex-shrink-0" />
                    <code className="text-green-300 text-xs truncate">{d.run_command}</code>
                  </div>
                  <button onClick={() => copyToClipboard(d.run_command)}
                    className="text-slate-400 hover:text-white transition-colors flex-shrink-0">
                    <Copy className="w-4 h-4" />
                  </button>
                </div>

                {d.docker_build && (
                  <div className="mt-2 bg-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                    <code className="text-cyan-300 text-xs truncate flex-1">{d.docker_build}</code>
                    <button onClick={() => copyToClipboard(d.docker_build)}
                      className="text-slate-400 hover:text-white transition-colors flex-shrink-0">
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </motion.div>
            ))}

            {/* Code Viewer */}
            {selected && codeContent && (
              <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }}
                className="bg-white rounded-2xl shadow-xl border border-slate-100 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                    {codeView === 'dockerfile' ? <Package className="w-4 h-4 text-slate-500" /> : <FileCode className="w-4 h-4 text-blue-500" />}
                    {codeView === 'dockerfile' ? 'Dockerfile' : 'server.py'}
                  </h3>
                  <div className="flex gap-2">
                    <button onClick={() => copyToClipboard(codeContent)}
                      className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs flex items-center gap-1 hover:bg-slate-200">
                      <Copy className="w-3 h-3" />Copy
                    </button>
                    <button onClick={() => setSelected(null)}
                      className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs hover:bg-slate-200">
                      Close
                    </button>
                  </div>
                </div>
                <pre className="bg-slate-900 rounded-xl p-4 text-green-300 text-xs overflow-auto max-h-96 leading-relaxed">
                  {codeContent}
                </pre>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
