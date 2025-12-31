
import React, { useState, useCallback, useEffect } from 'react';
import { 
  ShieldCheck, 
  Cpu, 
  Activity, 
  Code2,
  Terminal,
  Layers,
  Zap,
  LayoutDashboard,
  Info,
  CheckCircle2,
  Target,
  Server,
  Trash2,
  Download,
  Settings2
} from 'lucide-react';
import { AuthLog, AuthStatus, DeviceState, RiskLevel } from './types';
import { asconService } from './services/asconService';
import { authService } from './services/authService';
import DeviceSimulator from './components/DeviceSimulator';
import ServerDashboard from './components/ServerDashboard';
import MetricsChart from './components/MetricsChart';
import AttackSimulator from './components/AttackSimulator';
import PythonConsole from './components/PythonConsole';
import SourceCodeViewer from './components/SourceCodeViewer';

const INITIAL_DEVICE: DeviceState = {
  id: "PYTHON_NODE_0x7F2",
  secretKey: "ASCON_SECRET_K_2024",
  isRegistered: true,
  lastUsedNonce: null
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'sim' | 'code' | 'arch'>('sim');
  const [device, setDevice] = useState<DeviceState>(INITIAL_DEVICE);
  const [logs, setLogs] = useState<AuthLog[]>([]);
  const [currentStatus, setCurrentStatus] = useState<AuthStatus>(AuthStatus.IDLE);
  const [activePacket, setActivePacket] = useState<any>(null);
  const [usedNonces, setUsedNonces] = useState<Set<string>>(new Set());

  const handleAuthenticate = useCallback(async (isFakeDevice: boolean = false, isReplay: boolean = false) => {
    setCurrentStatus(AuthStatus.ENCRYPTING);
    const targetKey = isFakeDevice ? "INVALID_KEY_ERROR" : device.secretKey;
    const nonce = isReplay && device.lastUsedNonce ? device.lastUsedNonce : asconService.generateNonce();
    
    const packet = await asconService.encrypt("AUTH_REQUEST", targetKey, nonce, device.id);
    setActivePacket(packet);
    
    setCurrentStatus(AuthStatus.TRANSMITTING);
    await new Promise(r => setTimeout(r, 600));

    setCurrentStatus(AuthStatus.VERIFYING);
    const riskData = authService.evaluateRisk(device.id, logs, isFakeDevice);
    const metrics = authService.calculateMetrics(riskData.path, riskData.risk);
    const isNonceReused = usedNonces.has(packet.nonce);
    
    const { isValid } = await asconService.decryptAndVerify(packet, INITIAL_DEVICE.secretKey);
    const finalStatus = (isValid && !isNonceReused && !isFakeDevice) ? AuthStatus.SUCCESS : AuthStatus.FAILED;
    
    const newLog: AuthLog = {
      id: Math.random().toString(36).substring(7),
      timestamp: Date.now(),
      deviceId: isFakeDevice ? "ATTACKER_0xDEAD" : device.id,
      status: finalStatus,
      riskLevel: riskData.risk,
      path: riskData.path,
      processingTime: metrics.time,
      powerConsumption: metrics.power,
      message: isNonceReused ? "Nonce Replay Alert" : (isValid ? "ASCON Verified" : "Auth Failed")
    };

    setLogs(prev => [newLog, ...prev]);
    setCurrentStatus(finalStatus);
    
    if (finalStatus === AuthStatus.SUCCESS) {
      setUsedNonces(prev => new Set(prev).add(packet.nonce));
      setDevice(prev => ({ ...prev, lastUsedNonce: packet.nonce }));
    }

    setTimeout(() => setCurrentStatus(AuthStatus.IDLE), 3000);
  }, [device, logs, usedNonces]);

  const clearSystem = () => {
    setLogs([]);
    setUsedNonces(new Set());
    setActivePacket(null);
  };

  const downloadLogs = () => {
    const data = JSON.stringify(logs, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'iot_auth_research_logs.json';
    a.click();
  };

  return (
    <div className="min-h-screen p-4 lg:p-6 flex flex-col gap-6 max-w-[1600px] mx-auto text-slate-200">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-800 pb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600/20 rounded-2xl border border-indigo-500/30 shadow-lg shadow-indigo-500/10">
            <ShieldCheck className="w-10 h-10 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-black tracking-tight text-white uppercase italic">
              IoT Secure <span className="text-indigo-400">Auth Engine</span>
            </h1>
            <p className="text-slate-500 font-bold text-xs uppercase tracking-[0.2em] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Research Phase: Python Simulation Active
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <nav className="flex p-1 bg-slate-900 rounded-xl border border-slate-800">
            <button 
              onClick={() => setActiveTab('sim')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'sim' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <LayoutDashboard className="w-4 h-4" /> System
            </button>
            <button 
              onClick={() => setActiveTab('code')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'code' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Code2 className="w-4 h-4" /> Python
            </button>
            <button 
              onClick={() => setActiveTab('arch')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'arch' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-500 hover:text-slate-300'}`}
            >
              <Layers className="w-4 h-4" /> Theory
            </button>
          </nav>
          
          <div className="h-8 w-px bg-slate-800 mx-2 hidden md:block"></div>

          <div className="flex items-center gap-2">
            <button 
              onClick={clearSystem}
              title="Clear All Logs"
              className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-400/5 transition-all"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button 
              onClick={downloadLogs}
              title="Export Research Data"
              className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-400/5 transition-all"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Dynamic Content */}
      <div className="flex-1">
        {activeTab === 'sim' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            
            {/* Column 1: Control & Attacks */}
            <div className="xl:col-span-3 space-y-6">
              <DeviceSimulator device={device} status={currentStatus} onAuth={() => handleAuthenticate()} />
              <AttackSimulator onReplay={() => handleAuthenticate(false, true)} onFake={() => handleAuthenticate(true, false)} disabled={currentStatus !== AuthStatus.IDLE} />
              
              <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Settings2 className="w-3 h-3" /> System Parameters
                </h3>
                <div className="space-y-3">
                   <div className="flex justify-between items-center text-xs">
                     <span className="text-slate-500">Security Model</span>
                     <span className="text-indigo-400 font-bold">ASCON-128 AEAD</span>
                   </div>
                   <div className="flex justify-between items-center text-xs">
                     <span className="text-slate-500">Risk Threshold</span>
                     <span className="text-amber-500 font-bold">0.65 adaptive</span>
                   </div>
                   <div className="flex justify-between items-center text-xs">
                     <span className="text-slate-500">Python Runtime</span>
                     <span className="text-slate-300">v3.10.x</span>
                   </div>
                </div>
              </div>
            </div>

            {/* Column 2: Terminal & Analytics */}
            <div className="xl:col-span-4 space-y-6">
              <PythonConsole status={currentStatus} activePacket={activePacket} />
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                 <div className="flex items-center justify-between mb-8">
                    <h3 className="text-xs font-black text-indigo-400 uppercase tracking-[0.2em]">Efficiency Metrics</h3>
                    <Activity className="w-4 h-4 text-indigo-500/40" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="bg-black/30 p-4 rounded-xl border border-slate-800">
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Avg. Latency</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-black text-white">
                          {logs.length > 0 ? (logs.reduce((acc, l) => acc + l.processingTime, 0) / logs.length).toFixed(0) : '0'}
                        </span>
                        <span className="text-xs text-slate-500">ms</span>
                      </div>
                    </div>
                    <div className="bg-black/30 p-4 rounded-xl border border-slate-800">
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Energy Saved</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-black text-emerald-400">
                          {logs.length > 0 ? (logs.filter(l => l.path === 'FAST').length / logs.length * 90).toFixed(0) : '0'}
                        </span>
                        <span className="text-xs text-emerald-600">%</span>
                      </div>
                    </div>
                 </div>
                 <div className="mt-6">
                    <MetricsChart logs={logs} />
                 </div>
              </div>
            </div>

            {/* Column 3: Server Logs */}
            <div className="xl:col-span-5 flex flex-col gap-6">
               <ServerDashboard logs={logs} currentStatus={currentStatus} />
               
               <div className="grid grid-cols-2 gap-4">
                 <div className="bg-indigo-600/5 border border-indigo-500/20 p-5 rounded-2xl">
                    <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">Fast Path Hits</h4>
                    <p className="text-2xl font-black text-white">{logs.filter(l => l.path === 'FAST').length}</p>
                    <p className="text-[10px] text-slate-500 mt-1">Adaptive optimization used</p>
                 </div>
                 <div className="bg-rose-600/5 border border-rose-500/20 p-5 rounded-2xl">
                    <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-2">Blocked Threats</h4>
                    <p className="text-2xl font-black text-white">{logs.filter(l => l.status === AuthStatus.FAILED).length}</p>
                    <p className="text-[10px] text-slate-500 mt-1">Security violations rejected</p>
                 </div>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'code' && (
          <div className="flex flex-col gap-6 animate-in fade-in duration-500">
            <div className="bg-indigo-600/10 border border-indigo-500/20 p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-indigo-400 font-bold text-lg flex items-center gap-2">
                  <Code2 className="w-5 h-5" /> Python Research Implementation
                </h3>
                <p className="text-slate-400 text-sm mt-1">
                  Core logic for ASCON-128 AEAD and Adaptive Risk Analysis implemented for MicroPython support.
                </p>
              </div>
              <div className="flex gap-3">
                {["LWC Standard", "Python 3.10+", "No External Deps"].map(tag => (
                  <span key={tag} className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold uppercase rounded border border-indigo-500/20">{tag}</span>
                ))}
              </div>
            </div>
            <SourceCodeViewer />
          </div>
        )}

        {activeTab === 'arch' && (
          <div className="animate-in fade-in zoom-in-95 duration-500 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl group hover:border-indigo-500/30 transition-all">
                <Target className="w-10 h-10 text-indigo-400 mb-6" />
                <h3 className="text-xl font-bold text-white mb-4">Core Objectives</h3>
                <ul className="space-y-3">
                  {[
                    "Suitable for low-power IoT devices",
                    "Resistant to common attacks",
                    "Faster than traditional RSA/TLS",
                    "Adaptive security per risk level"
                  ].map((goal, i) => (
                    <li key={i} className="flex gap-3 text-sm text-slate-400">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      {goal}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl group hover:border-emerald-500/30 transition-all">
                <ShieldCheck className="w-10 h-10 text-emerald-400 mb-6" />
                <h3 className="text-xl font-bold text-white mb-4">Why ASCON?</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  As the winner of the NIST Lightweight Cryptography competition, ASCON provides authenticated encryption (AEAD) with minimal computational overhead. It processes encryption, integrity, and authentication in a single efficient pass.
                </p>
                <div className="flex flex-wrap gap-2 pt-6">
                  {['Medical Devices', 'Sensor Networks', 'Smart Grid'].map(t => (
                    <span key={t} className="px-3 py-1 bg-slate-800 text-[10px] rounded uppercase font-bold text-slate-500 border border-slate-700">{t}</span>
                  ))}
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl group hover:border-rose-500/30 transition-all">
                <Terminal className="w-10 h-10 text-rose-400 mb-6" />
                <h3 className="text-xl font-bold text-white mb-4">Adaptive Engine</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  The server evaluates the risk of each request based on device history, timing, and network context. Known devices in stable environments use "Fast Path" verification to preserve IoT battery life.
                </p>
                <div className="mt-6 p-4 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase mb-2">
                    <span>Low Risk</span>
                    <span className="text-emerald-400">Fast Path</span>
                  </div>
                  <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                    <span>High Risk</span>
                    <span className="text-rose-400">Full Path</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center relative overflow-hidden">
               <div className="absolute top-0 right-0 p-8 opacity-5">
                 <ShieldCheck className="w-64 h-64 text-indigo-400" />
               </div>
               <h2 className="text-3xl font-black text-white mb-4 italic uppercase">Architecture Flow</h2>
               <p className="text-slate-500 text-sm max-w-2xl mx-auto mb-16">
                 Multi-stage authentication pipeline optimized for resource-constrained environments using Python logic.
               </p>
               
               <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-12 relative">
                 <div className="w-64 p-8 bg-slate-950 border border-slate-800 rounded-3xl relative z-10 hover:border-indigo-500 transition-all">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-[10px] font-black px-3 py-1 rounded uppercase">Endpoint</div>
                    <Cpu className="w-12 h-12 text-indigo-400 mx-auto mb-6" />
                    <span className="text-md font-bold block text-white">IoT Node</span>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-[0.2em] mt-2 block">ASCON.PY</span>
                 </div>
                 
                 <div className="flex flex-col items-center gap-2">
                   <Zap className="w-6 h-6 text-amber-500 animate-pulse" />
                   <div className="w-12 h-1.5 bg-slate-800 rounded-full hidden md:block"></div>
                 </div>

                 <div className="w-64 p-8 bg-slate-950 border-2 border-indigo-500/40 rounded-3xl relative z-10 shadow-2xl shadow-indigo-500/20 scale-110">
                    <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto mb-6" />
                    <span className="text-md font-bold block text-white tracking-widest uppercase">AEAD Security</span>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-[0.2em] mt-2 block italic">NIST-LWC-V1</span>
                 </div>

                 <div className="flex flex-col items-center gap-2">
                   <div className="w-12 h-1.5 bg-slate-800 rounded-full hidden md:block"></div>
                 </div>

                 <div className="w-64 p-8 bg-slate-950 border border-slate-800 rounded-3xl relative z-10 hover:border-rose-500 transition-all">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-rose-600 text-[10px] font-black px-3 py-1 rounded uppercase">Authority</div>
                    <Server className="w-12 h-12 text-rose-400 mx-auto mb-6" />
                    <span className="text-md font-bold block text-white">Cloud Server</span>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-[0.2em] mt-2 block">ADAPTIVE.PY</span>
                 </div>
               </div>
               
               <div className="mt-20 pt-8 border-t border-slate-800/50 flex flex-wrap justify-center gap-12 text-slate-600 uppercase font-black text-[10px] tracking-[0.3em]">
                  <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-800"></div> Confidentiality</span>
                  <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-800"></div> Integrity</span>
                  <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-800"></div> Replay Protection</span>
                  <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-800"></div> Power Aware</span>
               </div>
            </div>
          </div>
        )}
      </div>

      <footer className="mt-8 py-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
         <div className="flex items-center gap-2 text-slate-600 text-[10px] uppercase font-black tracking-[0.3em]">
           <ShieldCheck className="w-4 h-4" /> SECURING THE EDGE
         </div>
         <p className="text-slate-600 text-[10px] uppercase font-bold tracking-[0.2em]">
            Efficient and Secure Authentication for IoT Devices • Simulation v2.5.0
         </p>
         <div className="text-slate-700 text-[8px] font-mono">
           BUILD_HASH: 0x7F2A3B4C5D6E7F8G
         </div>
      </footer>
    </div>
  );
};

export default App;
