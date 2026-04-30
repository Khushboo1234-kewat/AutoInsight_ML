import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  BarChart, Bar, LineChart, Line, ScatterChart, Scatter,
  PieChart, Pie, Cell, AreaChart, Area, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ComposedChart, Rectangle
} from 'recharts';
import {
  BarChart3, TrendingUp, Circle, Activity, PieChart as PieIcon,
  Grid, Target, Zap, LayoutGrid, RefreshCw, Upload, Brain
} from 'lucide-react';

const COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#14b8a6'];

// ── Demo data for each chart type ─────────────────────────────────────────────
const DEMO = {
  bar:        [{ name:'Jan',Sales:420,Returns:80 },{ name:'Feb',Sales:380,Returns:60 },{ name:'Mar',Sales:510,Returns:95 },{ name:'Apr',Sales:470,Returns:70 },{ name:'May',Sales:620,Returns:110 },{ name:'Jun',Sales:580,Returns:90 }],
  line:       [{ month:'Jan',Accuracy:72,Loss:28 },{ month:'Feb',Accuracy:76,Loss:24 },{ month:'Mar',Accuracy:81,Loss:19 },{ month:'Apr',Accuracy:79,Loss:21 },{ month:'May',Accuracy:85,Loss:15 },{ month:'Jun',Accuracy:89,Loss:11 }],
  scatter:    Array.from({length:60},(_,i)=>({ x: Math.round(Math.random()*100), y: Math.round(20+Math.random()*70), z: Math.round(5+Math.random()*30) })),
  histogram:  [{ range:'0-10',count:8 },{ range:'10-20',count:22 },{ range:'20-30',count:41 },{ range:'30-40',count:55 },{ range:'40-50',count:47 },{ range:'50-60',count:33 },{ range:'60-70',count:19 },{ range:'70-80',count:10 },{ range:'80-90',count:5 }],
  pie:        [{ name:'Class A',value:420 },{ name:'Class B',value:310 },{ name:'Class C',value:180 },{ name:'Class D',value:90 }],
  area:       [{ day:'Mon',Revenue:1200,Cost:800 },{ day:'Tue',Revenue:1900,Cost:1100 },{ day:'Wed',Revenue:1600,Cost:950 },{ day:'Thu',Revenue:2100,Cost:1300 },{ day:'Fri',Revenue:2400,Cost:1500 },{ day:'Sat',Revenue:2800,Cost:1700 },{ day:'Sun',Revenue:2200,Cost:1400 }],
  stackedBar: [{ q:'Q1',Frontend:30,Backend:25,ML:20 },{ q:'Q2',Frontend:35,Backend:30,ML:28 },{ q:'Q3',Frontend:28,Backend:22,ML:35 },{ q:'Q4',Frontend:40,Backend:35,ML:42 }],
  bubble:     Array.from({length:20},()=>({ x:Math.round(Math.random()*100), y:Math.round(Math.random()*100), z:Math.round(10+Math.random()*60) })),
  radar:      [{ metric:'Precision',A:82,B:70 },{ metric:'Recall',A:76,B:85 },{ metric:'F1',A:79,B:77 },{ metric:'Accuracy',A:88,B:80 },{ metric:'AUC',A:91,B:84 }],
  roc:        [{ fpr:0,tpr:0 },{ fpr:0.05,tpr:0.42 },{ fpr:0.1,tpr:0.65 },{ fpr:0.2,tpr:0.80 },{ fpr:0.35,tpr:0.88 },{ fpr:0.5,tpr:0.93 },{ fpr:0.7,tpr:0.96 },{ fpr:1,tpr:1 }],
  pr:         [{ recall:0,precision:1 },{ recall:0.1,precision:0.95 },{ recall:0.3,precision:0.88 },{ recall:0.5,precision:0.80 },{ recall:0.7,precision:0.68 },{ recall:0.85,precision:0.55 },{ recall:0.95,precision:0.40 },{ recall:1,precision:0.30 }],
  density:    [{ x:-3,y:0.004 },{ x:-2,y:0.054 },{ x:-1,y:0.242 },{ x:0,y:0.399 },{ x:1,y:0.242 },{ x:2,y:0.054 },{ x:3,y:0.004 }],
  heatmap:    (() => {
    const cols = ['Age','Income','Score','Risk','Value'];
    const rows = [];
    cols.forEach(r => cols.forEach(c => rows.push({ row:r, col:c, val: r===c ? 1 : parseFloat((Math.random()*2-1).toFixed(2)) })));
    return rows;
  })(),
  correlation: (() => {
    const cols = ['Feature A','Feature B','Feature C','Feature D','Feature E'];
    const rows = [];
    cols.forEach(r => cols.forEach(c => rows.push({ row:r, col:c, val: r===c ? 1 : parseFloat((Math.random()*2-1).toFixed(2)) })));
    return rows;
  })(),
};

const CHARTS = [
  { id:'bar',        label:'Bar Chart',              icon: BarChart3,  color:'#6366f1', desc:'Compare values across categories' },
  { id:'line',       label:'Line Chart',             icon: TrendingUp, color:'#10b981', desc:'Trends over time' },
  { id:'scatter',    label:'Scatter Plot',           icon: Circle,     color:'#f59e0b', desc:'Relationship between two variables' },
  { id:'histogram',  label:'Histogram',              icon: BarChart3,  color:'#ef4444', desc:'Distribution of values' },
  { id:'pie',        label:'Pie Chart',              icon: PieIcon,    color:'#8b5cf6', desc:'Proportional breakdown' },
  { id:'area',       label:'Area Chart',             icon: Activity,   color:'#06b6d4', desc:'Cumulative trends over time' },
  { id:'stackedBar', label:'Stacked Bar Chart',      icon: LayoutGrid, color:'#ec4899', desc:'Stacked category comparison' },
  { id:'bubble',     label:'Bubble Chart',           icon: Circle,     color:'#14b8a6', desc:'3-dimensional scatter' },
  { id:'radar',      label:'Radar Chart',            icon: Target,     color:'#f97316', desc:'Multi-metric model comparison' },
  { id:'roc',        label:'ROC Curve',              icon: TrendingUp, color:'#6366f1', desc:'Classifier performance curve' },
  { id:'pr',         label:'Precision-Recall Curve', icon: TrendingUp, color:'#10b981', desc:'Precision vs Recall tradeoff' },
  { id:'density',    label:'Density Plot',           icon: Activity,   color:'#ef4444', desc:'Probability distribution' },
  { id:'heatmap',    label:'Heatmap',                icon: Grid,       color:'#f59e0b', desc:'Feature correlation heatmap' },
  { id:'correlation',label:'Correlation Matrix',     icon: Grid,       color:'#8b5cf6', desc:'Pairwise correlation values' },
];

// ── Individual chart renderers ─────────────────────────────────────────────────
function RenderChart({ id, height = 320 }) {
  const d = DEMO;

  if (id === 'bar') return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={d.bar} margin={{top:5,right:20,left:0,bottom:5}}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
        <XAxis dataKey="name" label={{value:'Time Period (Months)',position:'insideBottom',offset:-5,fontSize:12}} tick={{fontSize:12}}/>
        <YAxis label={{value:'Amount ($)',angle:-90,position:'insideLeft',fontSize:12}} tick={{fontSize:12}}/>
        <Tooltip/><Legend/>
        <Bar dataKey="Sales" fill="#6366f1" radius={[4,4,0,0]}/>
        <Bar dataKey="Returns" fill="#e0e7ff" radius={[4,4,0,0]}/>
      </BarChart>
    </ResponsiveContainer>
  );

  if (id === 'line') return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={d.line} margin={{top:5,right:20,left:0,bottom:5}}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
        <XAxis dataKey="month" label={{value:'Time Period (Months)',position:'insideBottom',offset:-5,fontSize:12}} tick={{fontSize:12}}/>
        <YAxis label={{value:'Percentage (%)',angle:-90,position:'insideLeft',fontSize:12}} tick={{fontSize:12}}/>
        <Tooltip/><Legend/>
        <Line type="monotone" dataKey="Accuracy" stroke="#10b981" strokeWidth={2.5} dot={{r:4}}/>
        <Line type="monotone" dataKey="Loss" stroke="#ef4444" strokeWidth={2.5} dot={{r:4}} strokeDasharray="5 5"/>
      </LineChart>
    </ResponsiveContainer>
  );

  if (id === 'scatter') return (
    <ResponsiveContainer width="100%" height={height}>
      <ScatterChart margin={{top:5,right:20,left:0,bottom:5}}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
        <XAxis dataKey="x" name="X" label={{value:'Feature 1',position:'insideBottom',offset:-5,fontSize:12}} tick={{fontSize:12}}/>
        <YAxis dataKey="y" name="Y" label={{value:'Target Value',angle:-90,position:'insideLeft',fontSize:12}} tick={{fontSize:12}}/>
        <Tooltip cursor={{strokeDasharray:'3 3'}}/>
        <Scatter data={d.scatter} fill="#f59e0b" opacity={0.7}/>
      </ScatterChart>
    </ResponsiveContainer>
  );

  if (id === 'histogram') return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={d.histogram} margin={{top:5,right:20,left:0,bottom:5}}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
        <XAxis dataKey="range" label={{value:'Data Range Bins',position:'insideBottom',offset:-5,fontSize:12}} tick={{fontSize:11}}/>
        <YAxis label={{value:'Frequency (Count)',angle:-90,position:'insideLeft',fontSize:12}} tick={{fontSize:12}}/>
        <Tooltip/>
        <Bar dataKey="count" fill="#ef4444" radius={[3,3,0,0]}/>
      </BarChart>
    </ResponsiveContainer>
  );

  if (id === 'pie') return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={d.pie} dataKey="value" nameKey="name" cx="50%" cy="50%"
          outerRadius={height/2-30} innerRadius={height/4-20} label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`}>
          {d.pie.map((_,i) => <Cell key={i} fill={COLORS[i]}/>)}
        </Pie>
        <Tooltip/><Legend/>
      </PieChart>
    </ResponsiveContainer>
  );

  if (id === 'area') return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={d.area} margin={{top:5,right:20,left:0,bottom:5}}>
        <defs>
          <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
          </linearGradient>
          <linearGradient id="cost" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
        <XAxis dataKey="day" label={{value:'Day of Week',position:'insideBottom',offset:-5,fontSize:12}} tick={{fontSize:12}}/>
        <YAxis label={{value:'Financial Amount',angle:-90,position:'insideLeft',fontSize:12}} tick={{fontSize:12}}/>
        <Tooltip/><Legend/>
        <Area type="monotone" dataKey="Revenue" stroke="#06b6d4" fill="url(#rev)" strokeWidth={2}/>
        <Area type="monotone" dataKey="Cost" stroke="#f59e0b" fill="url(#cost)" strokeWidth={2}/>
      </AreaChart>
    </ResponsiveContainer>
  );

  if (id === 'stackedBar') return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={d.stackedBar} margin={{top:5,right:20,left:0,bottom:5}}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
        <XAxis dataKey="q" label={{value:'Financial Quarter',position:'insideBottom',offset:-5,fontSize:12}} tick={{fontSize:12}}/>
        <YAxis label={{value:'Team Allocation (%)',angle:-90,position:'insideLeft',fontSize:12}} tick={{fontSize:12}}/>
        <Tooltip/><Legend/>
        <Bar dataKey="Frontend" stackId="a" fill="#6366f1" radius={[0,0,0,0]}/>
        <Bar dataKey="Backend"  stackId="a" fill="#10b981" radius={[0,0,0,0]}/>
        <Bar dataKey="ML"       stackId="a" fill="#f59e0b" radius={[4,4,0,0]}/>
      </BarChart>
    </ResponsiveContainer>
  );

  if (id === 'bubble') return (
    <ResponsiveContainer width="100%" height={height}>
      <ScatterChart margin={{top:5,right:20,left:0,bottom:5}}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
        <XAxis dataKey="x" name="X" label={{value:'Feature X',position:'insideBottom',offset:-5,fontSize:12}} tick={{fontSize:12}}/>
        <YAxis dataKey="y" name="Y" label={{value:'Feature Y',angle:-90,position:'insideLeft',fontSize:12}} tick={{fontSize:12}}/>
        <Tooltip cursor={{strokeDasharray:'3 3'}} content={({payload})=>payload?.length ? <div className="bg-white p-2 border rounded text-xs shadow"><p>X:{payload[0]?.value} Y:{payload[1]?.value} Size:{payload[2]?.value}</p></div> : null}/>
        <Scatter data={d.bubble} fill="#14b8a6" opacity={0.7}
          shape={(props)=>{
            const {cx,cy,payload} = props;
            const r = Math.sqrt(payload.z)*2;
            return <circle cx={cx} cy={cy} r={r} fill="#14b8a6" opacity={0.6} stroke="#0d9488" strokeWidth={1}/>;
          }}/>
      </ScatterChart>
    </ResponsiveContainer>
  );

  if (id === 'radar') return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={d.radar} cx="50%" cy="50%" outerRadius={height/2-40}>
        <PolarGrid stroke="#e2e8f0"/>
        <PolarAngleAxis dataKey="metric" tick={{fontSize:12}}/>
        <PolarRadiusAxis angle={30} domain={[0,100]} tick={{fontSize:10}}/>
        <Radar name="Model A" dataKey="A" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3}/>
        <Radar name="Model B" dataKey="B" stroke="#10b981" fill="#10b981" fillOpacity={0.2}/>
        <Tooltip/><Legend/>
      </RadarChart>
    </ResponsiveContainer>
  );

  if (id === 'roc') return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={d.roc} margin={{top:5,right:20,left:0,bottom:20}}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
        <XAxis dataKey="fpr" label={{value:'False Positive Rate',position:'insideBottom',offset:-10,fontSize:12}}/>
        <YAxis label={{value:'True Positive Rate',angle:-90,position:'insideLeft',fontSize:12}}/>
        <Tooltip formatter={(v)=>v.toFixed(3)}/>
        <Line type="monotone" dataKey="tpr" stroke="#6366f1" strokeWidth={2.5} dot={{r:3}} name="ROC"/>
        <Line data={[{fpr:0,tpr:0},{fpr:1,tpr:1}]} type="linear" dataKey="tpr" stroke="#cbd5e1" strokeDasharray="6 4" strokeWidth={1.5} name="Random"/>
      </LineChart>
    </ResponsiveContainer>
  );

  if (id === 'pr') return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={d.pr} margin={{top:5,right:20,left:0,bottom:20}}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
        <XAxis dataKey="recall" label={{value:'Recall',position:'insideBottom',offset:-10,fontSize:12}}/>
        <YAxis label={{value:'Precision',angle:-90,position:'insideLeft',fontSize:12}}/>
        <Tooltip formatter={(v)=>v.toFixed(3)}/>
        <Line type="monotone" dataKey="precision" stroke="#10b981" strokeWidth={2.5} dot={{r:4}} name="Precision-Recall"/>
      </LineChart>
    </ResponsiveContainer>
  );

  if (id === 'density') return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={d.density} margin={{top:5,right:20,left:0,bottom:20}}>
        <defs>
          <linearGradient id="dens" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4}/>
            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
        <XAxis dataKey="x" label={{value:'Value',position:'insideBottom',offset:-10,fontSize:12}}/>
        <YAxis label={{value:'Density',angle:-90,position:'insideLeft',fontSize:12}}/>
        <Tooltip formatter={(v)=>v.toFixed(4)}/>
        <Area type="monotone" dataKey="y" stroke="#ef4444" fill="url(#dens)" strokeWidth={2.5} name="Density"/>
      </AreaChart>
    </ResponsiveContainer>
  );

  if (id === 'heatmap' || id === 'correlation') {
    const data = id === 'heatmap' ? d.heatmap : d.correlation;
    const cols = [...new Set(data.map(r => r.col))];
    const rows = [...new Set(data.map(r => r.row))];
    const cellSize = Math.min(56, Math.floor((height - 60) / rows.length));
    const getColor = (v) => {
      if (v >= 0.8) return '#1e40af';
      if (v >= 0.4) return '#3b82f6';
      if (v >= 0)   return '#bfdbfe';
      if (v >= -0.4) return '#fecaca';
      if (v >= -0.8) return '#ef4444';
      return '#991b1b';
    };
    return (
      <div className="overflow-auto w-full" style={{height}}>
        <table className="border-collapse mx-auto">
          <thead>
            <tr>
              <th className="w-20"/>
              {cols.map(c => <th key={c} className="text-xs text-slate-500 font-semibold px-1 pb-1 text-center" style={{width:cellSize}}>{c.replace('Feature ','')}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r}>
                <td className="text-xs text-slate-500 font-semibold pr-2 text-right whitespace-nowrap">{r.replace('Feature ','')}</td>
                {cols.map(c => {
                  const cell = data.find(d => d.row===r && d.col===c);
                  const v = cell?.val ?? 0;
                  return (
                    <td key={c} title={`${r} × ${c}: ${v}`}
                      className="border border-white/50 text-center text-xs font-bold transition-transform hover:scale-110 cursor-pointer rounded"
                      style={{backgroundColor:getColor(v), color: Math.abs(v)>0.5 ? 'white' : '#1e293b', width:cellSize, height:cellSize, fontSize:10}}>
                      {v.toFixed(2)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-center gap-3 mt-3 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="w-4 h-3 rounded inline-block" style={{background:'#991b1b'}}/> -1</span>
          <span className="flex items-center gap-1"><span className="w-4 h-3 rounded inline-block" style={{background:'#bfdbfe'}}/> 0</span>
          <span className="flex items-center gap-1"><span className="w-4 h-3 rounded inline-block" style={{background:'#1e40af'}}/> +1</span>
        </div>
      </div>
    );
  }

  return <div className="flex items-center justify-center h-full text-slate-400">Chart not available</div>;
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function AnalyticsDashboard() {
  const navigate = useNavigate();
  const { currentModel } = useSelector(s => s.model);
  const [selected, setSelected] = useState('bar');
  const [fullscreen, setFullscreen] = useState(false);

  const active = CHARTS.find(c => c.id === selected);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-blue-500"/> Analytics Dashboard
            </h1>
            <p className="text-slate-500 text-sm mt-0.5">
              {currentModel
                ? `Analyzing: ${currentModel.algorithm?.replace(/_/g,' ')} model`
                : 'Interactive visualizations — select any chart type to explore'}
            </p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => navigate('/data/upload')}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 transition-colors">
              <Upload className="w-4 h-4"/> Upload Data
            </button>
            <button onClick={() => navigate('/model/training')}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors">
              <Brain className="w-4 h-4"/> Train Model
            </button>
          </div>
        </div>
      </div>

      <div className="p-6 flex gap-6">
        {/* Sidebar — chart type selector */}
        <div className="w-64 flex-shrink-0 space-y-1">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2 mb-3">Chart Types</p>
          {CHARTS.map(c => {
            const Icon = c.icon;
            const isActive = selected === c.id;
            return (
              <button key={c.id} onClick={() => setSelected(c.id)}
                className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}>
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${isActive ? 'bg-white/20' : 'bg-slate-100'}`}>
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : ''}`} style={{color: isActive ? undefined : c.color}}/>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{c.label}</p>
                  {isActive && <p className="text-xs text-blue-100 truncate mt-0.5">{c.desc}</p>}
                </div>
              </button>
            );
          })}
        </div>

        {/* Main chart area */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Active chart header */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{backgroundColor: active.color + '20'}}>
                  <active.icon className="w-5 h-5" style={{color: active.color}}/>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">{active.label}</h2>
                  <p className="text-sm text-slate-500">{active.desc}</p>
                </div>
              </div>
              <button onClick={() => setFullscreen(!fullscreen)}
                className="flex items-center gap-2 px-3 py-1.5 text-xs border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors text-slate-600">
                <RefreshCw className="w-3.5 h-3.5"/> {fullscreen ? 'Collapse' : 'Expand'}
              </button>
            </div>

            <div className={`mt-4 ${fullscreen ? 'h-[520px]' : 'h-[360px]'} transition-all duration-300`}>
              <RenderChart id={selected} height={fullscreen ? 500 : 340}/>
            </div>
          </div>

          {/* Mini chart grid — all other types */}
          <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
            {CHARTS.filter(c => c.id !== selected).slice(0, 6).map(c => (
              <button key={c.id} onClick={() => setSelected(c.id)}
                className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 text-left hover:border-blue-300 hover:shadow-md transition-all group">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{backgroundColor: c.color + '20'}}>
                    <c.icon className="w-3.5 h-3.5" style={{color: c.color}}/>
                  </div>
                  <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600 transition-colors">{c.label}</span>
                </div>
                <div className="pointer-events-none" style={{height: 110}}>
                  <RenderChart id={c.id} height={100}/>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
