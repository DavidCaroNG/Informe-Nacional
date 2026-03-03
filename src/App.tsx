import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';
import { 
  Upload, Settings, Users, CheckCircle, AlertCircle, MessageSquare, 
  Phone, Mail, Video, ChevronRight, LayoutDashboard, FileText, 
  Palette, Camera, Loader2, Plus, Download, Printer
} from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'motion/react';
import html2pdf from 'html2pdf.js';
import { cn, ReportData, ZoneProgress, CandidateResult } from './types';
import { DEFAULT_DATA } from './constants';
import { extractReportData } from './services/geminiService';

// --- Components ---

const SectionHeader = ({ title, subtitle, number }: { title: string, subtitle?: string, number: string }) => (
  <div className="mb-10 mt-16 first:mt-0 print:mt-12">
    <div className="flex items-center gap-4 mb-2">
      <span className="text-4xl font-black text-slate-200 tabular-nums">{number}</span>
      <div className="h-px flex-1 bg-slate-200" />
    </div>
    <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">{title}</h2>
    {subtitle && <p className="text-slate-500 font-medium mt-1">{subtitle}</p>}
  </div>
);

const MetricCard = ({ title, value, icon: Icon, color }: { title: string, value: string | number, icon: any, color: string }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 print:shadow-none print:border-slate-200 print:bg-slate-50"
  >
    <div className={cn("p-3 rounded-xl print:!bg-opacity-100", color)} style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
      <Icon className="w-6 h-6 text-white" />
    </div>
    <div>
      <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{title}</p>
      <h3 className="text-2xl font-bold text-slate-900">{value.toLocaleString()}</h3>
    </div>
  </motion.div>
);

const ProgressBar = ({ progress, color }: { progress: number, color: string }) => (
  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden print:border print:border-slate-200">
    <motion.div 
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(progress, 100)}%` }}
      className="h-full rounded-full"
      style={{ 
        backgroundColor: color,
        printColorAdjust: 'exact',
        WebkitPrintColorAdjust: 'exact'
      }}
    />
  </div>
);

// --- Main App ---

export default function App() {
  const [data, setData] = useState<ReportData>(() => {
    const saved = localStorage.getItem('report_data');
    const parsed = saved ? JSON.parse(saved) : DEFAULT_DATA;
    
    // Migración: Si los datos guardados tienen menos de 10 empresas o falta la segunda pregunta presidencial o la parrilla, forzar el uso de DEFAULT_DATA
    if ((parsed.zoneProgress && parsed.zoneProgress.length < 10) || 
        (parsed.presidentialConsultation?.results && parsed.presidentialConsultation.results.length < 2) ||
        (!parsed.communicationGrid)) {
      return DEFAULT_DATA;
    }
    
    return parsed;
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('report_data', JSON.stringify(data));
  }, [data]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setIsUploading(true);
    setUploadStatus("Analizando archivo con IA...");

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        const updates = await extractReportData(base64, file.type, data);
        
        setData(prev => ({
          ...prev,
          ...updates,
          presidentialConsultation: {
            ...prev.presidentialConsultation,
            ...(updates.presidentialConsultation || {})
          },
          metrics: {
            ...prev.metrics,
            ...(updates.metrics || {})
          }
        }));
        
        setUploadStatus("¡Reporte actualizado exitosamente!");
        setTimeout(() => setUploadStatus(null), 3000);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error(error);
      setUploadStatus("Error al procesar el archivo.");
    } finally {
      setIsUploading(false);
    }
  }, [data]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop: (files: File[]) => onDrop(files),
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png'],
      'application/pdf': ['.pdf'],
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    }
  } as any);

  const updateConfig = (key: keyof ReportData, value: any) => {
    setData(prev => ({ ...prev, [key]: value }));
  };

  const handleDownloadPDF = () => {
    if (!reportRef.current) {
      window.print();
      return;
    }

    const element = reportRef.current;
    
    // Ensure we are at the top of the page for capture
    window.scrollTo(0, 0);

    const opt = {
      margin: [10, 10] as [number, number],
      filename: `Reporte_${data.candidateName.replace(/\s+/g, '_')}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { 
        scale: 2, 
        useCORS: true, 
        letterRendering: true,
        scrollY: 0,
        windowWidth: 1200, // Fixed window width for consistent layout
        logging: false,
        onclone: (clonedDoc: Document) => {
          // 1. REMOVE ALL LINK TAGS to prevent html2canvas from parsing external stylesheets with oklch
          const links = Array.from(clonedDoc.getElementsByTagName('link'));
          links.forEach(link => link.remove());

          // 2. Inject a style override to force hex colors and disable modern functions
          const styleOverride = clonedDoc.createElement('style');
          styleOverride.innerHTML = `
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Space+Grotesk:wght@300;400;500;600;700&display=swap');
            
            :root {
              --color-slate-50: #f8fafc !important;
              --color-slate-100: #f1f5f9 !important;
              --color-slate-200: #e2e8f0 !important;
              --color-slate-300: #cbd5e1 !important;
              --color-slate-400: #94a3b8 !important;
              --color-slate-500: #64748b !important;
              --color-slate-600: #475569 !important;
              --color-slate-700: #334155 !important;
              --color-slate-800: #1e293b !important;
              --color-slate-900: #0f172a !important;
              --color-rose-600: #e11d48 !important;
              --color-rose-700: #be123c !important;
              --color-emerald-600: #059669 !important;
              --color-amber-600: #d97706 !important;
              --color-indigo-600: #4f46e5 !important;
              --color-sky-500: #0ea5e9 !important;
              --color-blue-500: #3b82f6 !important;
            }
            
            body {
              font-family: "Inter", sans-serif !important;
              background-color: #f8fafc !important;
              color: #1e293b !important;
              margin: 0 !important;
              padding: 0 !important;
              width: 1200px !important; /* Match windowWidth */
              overflow: visible !important;
            }
            
            main {
              padding-left: 0 !important;
              width: 1200px !important;
            }

            header {
              width: 1200px !important;
              padding: 40px 60px !important;
              box-sizing: border-box !important;
            }

            #report-content {
              width: 1200px !important;
              max-width: none !important;
              margin: 0 !important;
              padding: 0 60px 60px 60px !important;
              background-color: #f8fafc !important;
              box-sizing: border-box !important;
            }

            .max-w-7xl {
              max-width: none !important;
              width: 100% !important;
            }

            * {
              color-interpolation: sRGB !important;
              transition: none !important;
              animation: none !important;
              box-shadow: none !important;
              text-shadow: none !important;
            }
            
            /* Basic layout preservation */
            .bg-white { background-color: #ffffff !important; }
            .bg-slate-50 { background-color: #f8fafc !important; }
            .bg-slate-100 { background-color: #f1f5f9 !important; }
            .bg-rose-700 { background-color: #be123c !important; }
            .text-white { color: #ffffff !important; }
            .text-slate-900 { color: #0f172a !important; }
            .text-slate-500 { color: #64748b !important; }
            .text-rose-600 { color: #e11d48 !important; }
            
            .print\\:hidden { display: none !important; }

            /* Ensure charts have height */
            .recharts-responsive-container {
              height: 350px !important;
              width: 100% !important;
            }

            /* Remove any oklch/oklab from all styles */
            [style*="oklch"], [style*="oklab"], [style*="color-mix"] {
              color: #1e293b !important;
              background-color: transparent !important;
              border-color: transparent !important;
              fill: currentColor !important;
              stroke: currentColor !important;
            }
          `;
          clonedDoc.head.appendChild(styleOverride);

          // 3. Deep sanitization of all style tags
          const styles = Array.from(clonedDoc.getElementsByTagName('style'));
          styles.forEach(style => {
            if (style !== styleOverride && style.innerHTML) {
              // Replace oklch, oklab and color-mix with a safe fallback
              // We use a very aggressive regex to catch relative colors too
              style.innerHTML = style.innerHTML
                .replace(/oklch\s*\([^)]+\)/gi, '#64748b')
                .replace(/oklab\s*\([^)]+\)/gi, '#64748b')
                .replace(/color-mix\s*\([^)]+\)/gi, '#64748b');
            }
          });
          
          // 4. Aggressive element-by-element sanitization in the clone
          const allElements = Array.from(clonedDoc.getElementsByTagName('*'));
          allElements.forEach(el => {
            const htmlEl = el as HTMLElement;
            if (htmlEl.style) {
              const style = htmlEl.style;
              const props = ['color', 'backgroundColor', 'borderColor', 'fill', 'stroke', 'outlineColor', 'boxShadow'];
              props.forEach(prop => {
                const val = (style as any)[prop];
                if (val && (val.includes('oklch') || val.includes('oklab') || val.includes('color-mix'))) {
                  (style as any)[prop] = prop === 'backgroundColor' ? 'transparent' : (prop === 'color' ? '#1e293b' : 'currentColor');
                }
              });
            }
          });
        }
      },
      jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] as any }
    };

    // Show a loading state
    setUploadStatus("Generando PDF de alta calidad...");
    
    // Add capture mode class to body to disable transitions/animations
    document.body.classList.add('pdf-capture-mode');
    
    // Small delay to ensure styles are applied
    setTimeout(() => {
      html2pdf().set(opt).from(element).save().then(() => {
        setUploadStatus("PDF descargado correctamente");
        document.body.classList.remove('pdf-capture-mode');
        setTimeout(() => setUploadStatus(null), 3000);
      }).catch(err => {
        console.error("Error generating PDF:", err);
        document.body.classList.remove('pdf-capture-mode');
        setUploadStatus("Error al generar PDF. Usando diálogo de impresión...");
        setTimeout(() => window.print(), 1000);
      });
    }, 500);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Sidebar / Navigation */}
      <nav className="fixed left-0 top-0 h-full w-20 bg-white border-r border-slate-200 flex flex-col items-center py-8 gap-8 z-50 print:hidden">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg" style={{ backgroundColor: data.themeColor }}>
          <LayoutDashboard className="w-6 h-6" />
        </div>
        <button onClick={() => setIsSettingsOpen(true)} className="p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-colors">
          <Settings className="w-6 h-6" />
        </button>
        <div {...getRootProps()} className="p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer">
          <input {...getInputProps()} />
          <Upload className="w-6 h-6" />
        </div>
        <button onClick={handleDownloadPDF} className="p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-colors mt-auto">
          <Download className="w-6 h-6" />
        </button>
      </nav>

      {/* Main Content */}
      <main className="pl-20 print:pl-0" ref={reportRef}>
        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-12 py-8 print:border-none">
          <div className="flex justify-between items-center max-w-7xl mx-auto">
            <div className="flex items-center gap-6">
              <div className="relative">
                <img 
                  src={data.candidatePhoto} 
                  alt={data.candidateName}
                  className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md print:shadow-none"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center text-white border-2 border-white shadow-sm print:hidden" style={{ backgroundColor: data.themeColor }}>
                  <Plus className="w-4 h-4" />
                </div>
              </div>
              <div>
                <h1 className="text-4xl font-black tracking-tight text-slate-900 uppercase">{data.candidateName}</h1>
                <p className="text-lg text-slate-500 font-medium">{data.candidateRole}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Informe Final</p>
              <p className="text-sm font-mono text-slate-600">{new Date().toLocaleDateString()}</p>
              <button 
                onClick={handleDownloadPDF}
                className="mt-4 flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-colors print:hidden"
              >
                <Printer className="w-4 h-4" /> Descargar PDF
              </button>
            </div>
          </div>
        </header>

        {/* Dashboard Grid */}
        <div className="px-12 py-10 max-w-7xl mx-auto space-y-16 bg-slate-50" id="report-content">
          
          {/* Status Bar */}
          <AnimatePresence>
            {uploadStatus && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className={cn(
                  "p-4 rounded-xl flex items-center gap-3 text-sm font-medium mb-6 print:hidden",
                  uploadStatus.includes("Error") ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                )}
              >
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                {uploadStatus}
              </motion.div>
            )}
          </AnimatePresence>

          {/* PARTE 1: TRABAJO DE LA RED */}
          <section>
            <SectionHeader 
              number="01" 
              title="Trabajo de la Red" 
              subtitle="Distribución geográfica y progreso de registros por zona" 
            />
            
            <div className="space-y-10">
              {/* Section: Progreso por Zona */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden print:shadow-none print:border-slate-200">
                <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
                  <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide">Distribución por Zona — Progreso</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50">
                        <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Empresa</th>
                        <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Usuarios</th>
                        <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Registros</th>
                        <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Meta</th>
                        <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider w-64">Progreso</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.zoneProgress.map((zone, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-8 py-5 font-semibold text-slate-700">{zone.empresa}</td>
                          <td className="px-8 py-5 text-slate-600 font-mono">{zone.usuarios}</td>
                          <td className="px-8 py-5 text-slate-600 font-mono">{zone.registrosAsociados.toLocaleString()}</td>
                          <td className="px-8 py-5 text-slate-600 font-mono">{zone.meta > 0 ? zone.meta.toLocaleString() : '—'}</td>
                          <td className="px-8 py-5">
                            <div className="flex items-center gap-4">
                              <ProgressBar progress={zone.progreso} color={data.themeColor} />
                              <span className="text-sm font-bold text-slate-700 w-12">{zone.progreso > 0 ? `${zone.progreso}%` : '—'}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section: Indicadores Principales */}
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Indicadores Consolidados</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <MetricCard title="Registros Totales" value={data.totalRegistros} icon={Users} color="bg-indigo-600" />
                  <MetricCard title="Con Puesto y Mesa" value={data.conPuesto} icon={CheckCircle} color="bg-emerald-600" />
                  <MetricCard title="Sin Puesto/Mesa" value={data.sinPuesto} icon={AlertCircle} color="bg-amber-600" />
                  <MetricCard title="Usuarios con Error" value={data.usuariosError} icon={AlertCircle} color="bg-rose-600" />
                </div>
              </div>

              {/* Section: Registrados con Puestos (Table) */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden print:shadow-none print:border-slate-200">
                <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
                  <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide">Registrados con Puestos</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-rose-700 text-white">
                        <th className="px-8 py-4 text-xs font-bold uppercase tracking-wider">Campaña</th>
                        <th className="px-8 py-4 text-xs font-bold uppercase tracking-wider">Total votantes</th>
                        <th className="px-8 py-4 text-xs font-bold uppercase tracking-wider">Con puesto y mesa</th>
                        <th className="px-8 py-4 text-xs font-bold uppercase tracking-wider">Sin puesto/mesa</th>
                        <th className="px-8 py-4 text-xs font-bold uppercase tracking-wider">Usuarios con error</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.registrationDetails?.map((reg, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-8 py-4 font-semibold text-slate-700">{reg.campana}</td>
                          <td className="px-8 py-4 text-slate-600 font-mono">{reg.totalVotantes.toLocaleString()}</td>
                          <td className="px-8 py-4 text-slate-600 font-mono">{reg.conPuesto.toLocaleString()}</td>
                          <td className="px-8 py-4 text-slate-600 font-mono">{reg.sinPuesto.toLocaleString()}</td>
                          <td className="px-8 py-4 text-rose-600 font-mono font-bold">{reg.usuariosError.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>

          {/* PARTE 2: ENCUESTAS */}
          <section className="page-break-before">
            <SectionHeader 
              number="02" 
              title="Encuestas" 
              subtitle="Intención de voto y ranking de candidatos" 
            />
            
            <div className="space-y-10">
              {/* Survey Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center print:border-slate-200">
                  <p className="text-3xl font-black text-rose-600 mb-1">{data.surveyMetrics?.encuestasEfectivas || 0}</p>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Encuestas Efectivas</p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center print:border-slate-200">
                  <p className="text-3xl font-black text-rose-600 mb-1">{data.surveyMetrics?.intencionLeonardo || 0}%</p>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Intención Leonardo</p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center print:border-slate-200">
                  <p className="text-3xl font-black text-rose-600 mb-1">{data.surveyMetrics?.zonasCubiertas || 0}</p>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Zonas Cubiertas</p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center print:border-slate-200">
                  <p className="text-3xl font-black text-rose-600 mb-1">{data.surveyMetrics?.contactados || 0}</p>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Contactados</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 print:shadow-none print:border-slate-200">
                  <div className="mb-8">
                    <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide mb-2">Ranking de Candidatos</h2>
                    <p className="text-sm text-slate-500 italic">"{data.surveyQuestion}"</p>
                  </div>
                  <div className="space-y-6">
                    {data.candidateRanking?.map((cand, idx) => (
                      <div key={idx} className="space-y-2">
                        <div className="flex justify-between items-end">
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: cand.color || '#94a3b8' }}>
                              {idx + 1}
                            </span>
                            <span className="font-bold text-slate-700">{cand.name}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-bold text-slate-400 block uppercase">{cand.votes} votos</span>
                            <span className="text-lg font-black text-slate-800">{cand.percentage}%</span>
                          </div>
                        </div>
                        <ProgressBar progress={cand.percentage} color={cand.color || '#94a3b8'} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 print:shadow-none print:border-slate-200">
                  <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide mb-8">Distribución de Intención</h2>
                  <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.candidateRanking || []}
                          cx="50%"
                          cy="50%"
                          innerRadius={80}
                          outerRadius={120}
                          paddingAngle={5}
                          dataKey="percentage"
                        >
                          {data.candidateRanking?.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color || '#94a3b8'} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend verticalAlign="bottom" height={36}/>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Ranking por Zonas Table */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden print:shadow-none print:border-slate-200">
                <div className="px-8 py-6 border-b border-slate-100">
                  <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide">Ranking por Zonas</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50">
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Zona</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">n</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Leonardo</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">No sabe</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Pacto His.</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Centro D</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Motoa</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Otros</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.zoneRankings?.map((ranking, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 font-semibold text-slate-700">{ranking.zona}</td>
                          <td className="px-6 py-4 text-slate-600 font-mono">{ranking.n}</td>
                          <td className="px-6 py-4 text-slate-600 font-mono">{ranking.results["Leonardo"]}%</td>
                          <td className="px-6 py-4 text-slate-600 font-mono">{ranking.results["No sabe"]}%</td>
                          <td className="px-6 py-4 text-slate-600 font-mono">{ranking.results["Pacto His."]}%</td>
                          <td className="px-6 py-4 text-slate-600 font-mono">{ranking.results["Centro D"]}%</td>
                          <td className="px-6 py-4 text-slate-600 font-mono">{ranking.results["Motoa"]}%</td>
                          <td className="px-6 py-4 text-slate-600 font-mono">{ranking.results["Otros"]}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>

          {/* PARTE 3: CONSULTA PRESIDENCIAL */}
          <section className="page-break-before">
            <SectionHeader 
              number="03" 
              title="Consulta Presidencial" 
              subtitle="Análisis de corrientes políticas y participación" 
            />
            
            <div className="space-y-10">
              {/* Base Info */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <p className="text-sm font-bold text-slate-600">Base: {data.presidentialConsultation?.base}</p>
              </div>

              {/* Question 1: Donut Chart */}
              {data.presidentialConsultation?.results?.[0] && (
                <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 print:shadow-none print:border-slate-200">
                  <h3 className="text-lg font-bold text-rose-700 uppercase mb-2">RESULTADO (PRESIDENCIA)</h3>
                  <p className="text-sm text-slate-500 mb-8">{data.presidentialConsultation.results[0].question}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
                    <div className="h-[300px] relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={data.presidentialConsultation.results[0].responses}
                            cx="50%"
                            cy="50%"
                            innerRadius={80}
                            outerRadius={120}
                            paddingAngle={5}
                            dataKey="count"
                          >
                            <Cell fill="#10b981" /> {/* Sí - Green */}
                            <Cell fill="#C8102E" /> {/* No - Red */}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-3xl font-black text-slate-900">
                          {data.presidentialConsultation.results[0].responses.reduce((acc, curr) => acc + curr.count, 0)}
                        </span>
                        <span className="text-xs font-bold text-slate-400 uppercase">Respuestas</span>
                      </div>
                    </div>
                    
                    <div className="bg-slate-50/50 p-8 rounded-2xl border border-slate-100">
                      <div className="space-y-6">
                        {data.presidentialConsultation.results[0].responses.map((res, idx) => (
                          <div key={idx} className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <div className={cn("w-4 h-4 rounded-sm", idx === 0 ? "bg-emerald-500" : "bg-rose-600")} />
                              <span className="font-bold text-slate-700">{res.label}</span>
                            </div>
                            <span className="text-slate-600 font-mono font-bold">{res.count} ({res.percentage}%)</span>
                          </div>
                        ))}
                        <div className="pt-6 border-t border-slate-200">
                          <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase tracking-widest">
                            <span>Total respuestas</span>
                            <span>{data.presidentialConsultation.results[0].responses.reduce((acc, curr) => acc + curr.count, 0)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Question 2: Table */}
              {data.presidentialConsultation?.results?.[1] && (
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden print:shadow-none print:border-slate-200">
                  <div className="p-8 border-b border-slate-100">
                    <h3 className="text-lg font-bold text-rose-700 uppercase mb-2">RESULTADOS (PRESIDENCIA)</h3>
                    <p className="text-sm text-slate-500">{data.presidentialConsultation.results[1].question}</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-rose-700 text-white">
                          <th className="px-8 py-4 text-xs font-bold uppercase tracking-wider">Respuesta</th>
                          <th className="px-8 py-4 text-xs font-bold uppercase tracking-wider text-center">n</th>
                          <th className="px-8 py-4 text-xs font-bold uppercase tracking-wider text-right">%</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.presidentialConsultation.results[1].responses.map((res, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-8 py-4 font-medium text-slate-700">{res.label}</td>
                            <td className="px-8 py-4 text-center text-slate-600 font-mono font-bold">{res.count}</td>
                            <td className="px-8 py-4 text-right text-slate-600 font-mono font-bold">{res.percentage}%</td>
                          </tr>
                        ))}
                        <tr className="bg-rose-800 text-white font-bold">
                          <td className="px-8 py-3 text-xs uppercase tracking-widest">TOTAL</td>
                          <td className="px-8 py-3 text-center font-mono">
                            {data.presidentialConsultation.results[1].responses.reduce((acc, curr) => acc + curr.count, 0)}
                          </td>
                          <td className="px-8 py-3 text-right font-mono">100%</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 print:shadow-none print:border-slate-200">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                  <div className="lg:col-span-1 space-y-6">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Corriente Política</h3>
                    <div className="space-y-4">
                      {data.presidentialConsultation?.politicalCurrents?.map((curr, idx) => (
                        <div key={idx} className="flex justify-between items-center p-4 bg-slate-50 rounded-xl">
                          <span className="font-semibold text-slate-700">{curr.label}</span>
                          <span className="text-lg font-black text-slate-900">{curr.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="lg:col-span-2">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Participación por Corriente</h3>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.presidentialConsultation?.politicalCurrents || []}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                          <Tooltip 
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                            cursor={{ fill: '#f8fafc' }}
                          />
                          <Bar dataKey="count" fill={data.themeColor} radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* PARTE 4: CANALES DE COMUNICACIÓN */}
          <section className="page-break-before">
            <SectionHeader 
              number="04" 
              title="Canales de Comunicación" 
              subtitle="Estrategia digital y alcance de la red" 
            />
            
            <div className="space-y-10">
              {/* Row 1: Metrics */}
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 print:shadow-none print:border-slate-200">
                <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide mb-8">Alcance General</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="text-center p-6 bg-slate-50 rounded-2xl">
                    <Mail className="w-8 h-8 text-indigo-500 mx-auto mb-3" />
                    <p className="text-2xl font-black text-slate-800">{(data.metrics?.sms || 0).toLocaleString()}</p>
                    <p className="text-xs font-bold text-slate-400 uppercase">SMS Enviados</p>
                  </div>
                  <div className="text-center p-6 bg-slate-50 rounded-2xl">
                    <Phone className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
                    <p className="text-2xl font-black text-slate-800">{(data.metrics?.calls || 0).toLocaleString()}</p>
                    <p className="text-xs font-bold text-slate-400 uppercase">Llamadas Realizadas</p>
                  </div>
                  <div className="text-center p-6 bg-slate-50 rounded-2xl">
                    <Video className="w-8 h-8 text-rose-500 mx-auto mb-3" />
                    <p className="text-2xl font-black text-slate-800">{data.metrics?.videosSent || 0}</p>
                    <p className="text-xs font-bold text-slate-400 uppercase">Videos Producidos</p>
                  </div>
                  <div className="text-center p-6 bg-slate-50 rounded-2xl">
                    <MessageSquare className="w-8 h-8 text-sky-500 mx-auto mb-3" />
                    <p className="text-2xl font-black text-slate-800">{data.metrics?.whatsappChannelsCount || 0}</p>
                    <p className="text-xs font-bold text-slate-400 uppercase">Canales WhatsApp</p>
                  </div>
                </div>
              </div>

              {/* Row 2: Parrilla de Comunicación */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden print:shadow-none print:border-slate-200">
                <div className="px-8 py-6 border-b border-slate-100">
                  <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide">Parrilla de Comunicación Semanal</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50">
                        <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Día</th>
                        <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Actividad</th>
                        <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Canal</th>
                        <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.communicationGrid?.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-8 py-4 font-bold text-slate-700">{item.day}</td>
                          <td className="px-8 py-4 text-slate-600">{item.activity}</td>
                          <td className="px-8 py-4 text-slate-500 text-sm">{item.channel}</td>
                          <td className="px-8 py-4">
                            <span className={cn(
                              "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                              item.status === 'Completado' ? "bg-emerald-100 text-emerald-700" :
                              item.status === 'En Progreso' ? "bg-amber-100 text-amber-700" :
                              "bg-slate-100 text-slate-500"
                            )}>
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Row 3: WhatsApp Channels List */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden print:shadow-none print:border-slate-200">
                <div className="px-8 py-6 border-b border-slate-100">
                  <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide">Canales de WhatsApp — Seguidores</h2>
                </div>
                <div className="p-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {data.whatsappChannels?.map((channel, idx) => (
                      <div key={idx} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-emerald-200 transition-colors group">
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full bg-emerald-500 group-hover:scale-125 transition-transform" />
                          <span className="text-sm font-semibold text-slate-700">{channel.name}</span>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-lg font-black text-slate-900">{channel.followers.toLocaleString()}</span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Seguidores</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

        </div>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200 px-12 py-8 text-center print:border-none">
          <p className="text-slate-400 text-sm font-medium">
            Powered by <span className="text-slate-600 font-bold">Neural Group S.A.S.</span> • Reporte generado automáticamente
          </p>
        </footer>
      </main>

      {/* Settings Overlay */}
      <AnimatePresence>
        {isSettingsOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl z-[70] p-10 overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-10">
                <h2 className="text-2xl font-bold text-slate-800">Configuración</h2>
                <button onClick={() => setIsSettingsOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-8">
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Palette className="w-4 h-4" /> Color de Campaña
                  </label>
                  <div className="flex gap-3 flex-wrap">
                    {['#C8102E', '#1e40af', '#059669', '#d97706', '#7c3aed', '#000000'].map(color => (
                      <button 
                        key={color}
                        onClick={() => updateConfig('themeColor', color)}
                        className={cn(
                          "w-10 h-10 rounded-full border-4 transition-transform hover:scale-110",
                          data.themeColor === color ? "border-slate-200" : "border-transparent"
                        )}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                    <input 
                      type="color" 
                      value={data.themeColor} 
                      onChange={(e) => updateConfig('themeColor', e.target.value)}
                      className="w-10 h-10 rounded-full border-none cursor-pointer"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Users className="w-4 h-4" /> Nombre del Candidato
                  </label>
                  <input 
                    type="text" 
                    value={data.candidateName}
                    onChange={(e) => updateConfig('candidateName', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Rol / Cargo
                  </label>
                  <input 
                    type="text" 
                    value={data.candidateRole}
                    onChange={(e) => updateConfig('candidateRole', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Camera className="w-4 h-4" /> URL de Foto
                  </label>
                  <input 
                    type="text" 
                    value={data.candidatePhoto}
                    onChange={(e) => updateConfig('candidatePhoto', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" /> Pregunta de Encuesta
                  </label>
                  <textarea 
                    value={data.surveyQuestion}
                    onChange={(e) => updateConfig('surveyQuestion', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium h-24 resize-none"
                  />
                </div>

                <div className="pt-8 border-t border-slate-100">
                  <button 
                    onClick={() => {
                      if(confirm("¿Estás seguro de reiniciar todos los datos?")) {
                        setData(DEFAULT_DATA);
                        localStorage.removeItem('report_data');
                      }
                    }}
                    className="w-full py-4 bg-rose-50 text-rose-600 font-bold rounded-2xl hover:bg-rose-100 transition-colors"
                  >
                    Reiniciar Datos
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Drag & Drop Overlay */}
      <AnimatePresence>
        {isDragActive && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-indigo-600/90 backdrop-blur-md z-[100] flex flex-col items-center justify-center text-white"
          >
            <div className="w-32 h-32 rounded-full bg-white/20 flex items-center justify-center mb-8 animate-bounce">
              <Upload className="w-16 h-16" />
            </div>
            <h2 className="text-4xl font-black mb-4">Suelta tus archivos aquí</h2>
            <p className="text-xl font-medium opacity-80">PDF, Excel, Imágenes o CSV para actualizar el reporte</p>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @media print {
          @page {
            margin: 15mm;
            size: A4 portrait;
          }
          
          body {
            background-color: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Reset layout for print */
          .min-h-screen {
            min-height: auto !important;
            background-color: white !important;
          }

          main {
            padding-left: 0 !important;
            width: 100% !important;
          }

          .max-w-7xl {
            max-width: none !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          header {
            padding: 0 0 20px 0 !important;
            margin-bottom: 30px !important;
            border-bottom: 2px solid #f1f5f9 !important;
          }

          #report-content {
            padding: 0 !important;
            margin: 0 !important;
            gap: 40px !important;
          }

          section {
            padding: 20px 0 !important;
            break-inside: avoid;
          }

          .page-break-before {
            page-break-before: always !important;
            margin-top: 40px !important;
          }

          /* Ensure tables look good */
          table {
            width: 100% !important;
            border-collapse: collapse !important;
          }

          th, td {
            border: 1px solid #f1f5f9 !important;
          }

          .bg-rose-700 {
            background-color: #be123c !important;
            color: white !important;
          }

          .bg-slate-50 {
            background-color: #f8fafc !important;
          }

          /* Charts responsiveness in print */
          .recharts-responsive-container {
            width: 100% !important;
            height: 350px !important;
          }

          /* Hide UI elements */
          .print-hidden, nav, button, .settings-overlay {
            display: none !important;
          }

          /* Force shadows to be subtle or removed */
          .shadow-sm, .shadow-md, .shadow-lg {
            box-shadow: none !important;
            border: 1px solid #f1f5f9 !important;
          }

          /* Ensure text is sharp and colors are hex */
          h1, h2, h3, p, span, td, th {
            color: #1e293b !important;
          }
          
          .text-rose-600 { color: #e11d48 !important; }
          .text-rose-700 { color: #be123c !important; }
          .text-emerald-600 { color: #059669 !important; }
          .text-amber-600 { color: #d97706 !important; }
          .text-indigo-600 { color: #4f46e5 !important; }
          .text-slate-400 { color: #94a3b8 !important; }
          .text-slate-500 { color: #64748b !important; }
          .text-slate-600 { color: #475569 !important; }
          .text-slate-700 { color: #334155 !important; }
          .text-slate-800 { color: #1e293b !important; }
          .text-slate-900 { color: #0f172a !important; }
        }
      `}</style>
    </div>
  );
}
