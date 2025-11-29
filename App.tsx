import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  PieChart, Pie, Cell, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, LineChart, Line, BarChart, Bar, ComposedChart, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { 
  Calculator, TrendingUp, BrainCircuit, Moon, Sun, AlertTriangle, 
  Wallet, ShieldAlert, BadgeCheck, Coffee, Send, User, Bot, BarChart3,
  List, X, History, BadgePercent, Settings, Key, Info, BookOpen, ArrowRightLeft,
  Landmark, Loader, Download, FileText, Image as ImageIcon, FileType2, Share2, ChevronDown, CheckCircle2, XCircle, PieChart as PieChartIcon, Coins, Building2
} from 'lucide-react';
import { InvestmentParams, RepaymentMethod, CalculationResult, ChatMessage, PrepaymentStrategy, StressTestResult, LoanType, PurchaseScenario } from './types';
import { calculateInvestment, calculateStressTest, aggregateYearlyPaymentData } from './utils/calculate';
import { createInvestmentChat, sendMessageToAI } from './services/geminiService';
import { Chat } from '@google/genai';
// @ts-ignore
import html2canvas from 'html2canvas';
// @ts-ignore
import { jsPDF } from 'jspdf';

// --- Tour Component ---
const TourGuide = ({ onComplete }: { onComplete: () => void }) => {
  const [step, setStep] = useState(0);
  
  const steps = [
    {
      targetId: 'header-title',
      title: '欢迎使用',
      content: '这是一个专业的房产投资决策工具。它通过量化计算和 AI 分析，帮您做出更明智的买房决定。',
      position: 'bottom'
    },
    {
      targetId: 'input-panel',
      title: '1. 配置参数',
      content: '在此输入房价、贷款、租金以及隐性成本（税费、装修）。支持商贷、公积金及组合贷款。',
      position: 'right'
    },
    {
      targetId: 'result-panel',
      title: '2. 实时分析',
      content: '查看初始资金分布、回报率、现金流风险和财富增长曲线（支持切换真实购买力）。',
      position: 'left'
    },
    {
      targetId: 'comparison-panel',
      title: '3. 资产对比',
      content: '纠结买房还是买股？这里直接对比两种方案在持有期结束后的净资产差距。',
      position: 'top'
    },
    {
      targetId: 'ai-panel',
      title: '4. AI 顾问',
      content: '有不懂的随时问 Josephine。她知道您的税费成本和通胀设置，会给出更犀利的建议。',
      position: 'left'
    }
  ];

  const currentStep = steps[step];

  const handleNext = () => {
    if (step < steps.length - 1) setStep(step + 1);
    else onComplete();
  };

  // Find target element position
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const el = document.getElementById(currentStep.targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTargetRect(el.getBoundingClientRect());
    }
  }, [step]);

  if (!targetRect) return null;

  // Simple positioning logic
  const isMobile = window.innerWidth < 768;
  const style: React.CSSProperties = isMobile 
    ? { bottom: '20px', left: '50%', transform: 'translateX(-50%)', width: '90%' } 
    : {
        top: currentStep.position === 'bottom' ? targetRect.bottom + 20 : currentStep.position === 'top' ? targetRect.top - 200 : targetRect.top,
        left: currentStep.position === 'right' ? targetRect.right + 20 : currentStep.position === 'left' ? targetRect.left - 340 : targetRect.left,
        transform: currentStep.position === 'top' ? 'translateY(-10px)' : 'none'
      };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
       {/* Dark Overlay with cutout effect simulated by simple opacity for now */}
       <div className="absolute inset-0 bg-black/60 transition-opacity" />
       
       {/* Spotlight Border */}
       <div 
         className="absolute border-4 border-indigo-500 rounded-xl transition-all duration-300 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] box-content pointer-events-none"
         style={{
           top: targetRect.top - 5,
           left: targetRect.left - 5,
           width: targetRect.width + 10,
           height: targetRect.height + 10,
         }}
       />

       {/* Tooltip Card */}
       <div 
         className="absolute bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-2xl max-w-xs w-full animate-fade-in transition-all duration-300 z-50 border border-slate-200 dark:border-slate-700"
         style={isMobile ? { bottom: '40px', left: '50%', transform: 'translateX(-50%)' } : style}
       >
          <div className="flex justify-between items-center mb-2">
             <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider">新手引导 {step + 1}/{steps.length}</span>
             <button onClick={onComplete} className="text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{currentStep.title}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
            {currentStep.content}
          </p>
          <div className="flex justify-end gap-2">
             <button 
               onClick={onComplete}
               className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 font-medium"
             >
               跳过
             </button>
             <button 
               onClick={handleNext}
               className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold shadow-lg shadow-indigo-500/30 transition-all"
             >
               {step === steps.length - 1 ? '开始使用' : '下一步'}
             </button>
          </div>
       </div>
    </div>
  );
};

// --- Feedback Component ---
const FeedbackModal = ({ onClose }: { onClose: () => void }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    console.log("User Feedback:", { rating, comment, timestamp: new Date().toISOString() });
    setSubmitted(true);
    // Don't auto close immediately to let user see the email
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X className="h-5 w-5"/></button>
        
        {!submitted ? (
          <>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">意见反馈</h3>
            <div className="flex gap-2 justify-center mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} onClick={() => setRating(star)} className="focus:outline-none transition-transform hover:scale-110">
                   <Coins className={`h-8 w-8 ${star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300 dark:text-slate-700'}`} />
                </button>
              ))}
            </div>
            <textarea 
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="请描述您的问题或建议..."
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white mb-4 h-32 resize-none"
            />
            <button 
              onClick={handleSubmit}
              disabled={rating === 0}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:cursor-not-allowed text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/20 transition-all"
            >
              提交反馈
            </button>
          </>
        ) : (
          <div className="text-center py-8 animate-fade-in">
             <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-500">
                <CheckCircle2 className="h-8 w-8" />
             </div>
             <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">感谢您的反馈!</h3>
             <p className="text-slate-500 dark:text-slate-400 text-sm mb-2">我们会认真阅读您的建议。</p>
             <p className="text-slate-400 dark:text-slate-500 text-xs">联系邮箱📮：3251361185@qq.com</p>
          </div>
        )}
      </div>
    </div>
  );
};

function App() {
  // --- State ---
  const [darkMode, setDarkMode] = useState(false);
  const [showDonation, setShowDonation] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false); 
  const [chartGranularity, setChartGranularity] = useState<'month' | 'year'>('year'); 
  const [showSettings, setShowSettings] = useState(false); 
  const [showMethodology, setShowMethodology] = useState(false); 
  const [showExportMenu, setShowExportMenu] = useState(false); 
  const [isExporting, setIsExporting] = useState(false);
  const [showRealValue, setShowRealValue] = useState(false); // Toggle for Real Value Chart
  const [showFeedback, setShowFeedback] = useState(false);
  
  // Tour State
  const [showTour, setShowTour] = useState(false);

  // Custom API Key State
  const [customApiKey, setCustomApiKey] = useState("");
  const [tempApiKey, setTempApiKey] = useState(""); 

  const [params, setParams] = useState<InvestmentParams>({
    totalPrice: 300,
    downPaymentRatio: 30,
    holdingYears: 10,
    loanType: LoanType.COMMERCIAL,
    loanTerm: 30,
    interestRate: 4.1, 
    providentInterestRate: 2.85,
    providentQuota: 100,
    deedTaxRate: 1.5, // 1.5% default
    agencyFeeRatio: 2.0, // 2% default
    renovationCost: 20, // 20w default
    enablePrepayment: false,
    prepaymentYear: 3,
    prepaymentAmount: 50,
    prepaymentStrategy: PrepaymentStrategy.REDUCE_PAYMENT,
    monthlyRent: 5000,
    holdingCostRatio: 1.0, 
    propertyMaintenanceCost: 0.2,
    appreciationRate: 4,
    vacancyRate: 5, 
    emergencyFund: 20,
    familyMonthlyIncome: 30000,
    method: RepaymentMethod.EQUAL_PRINCIPAL_AND_INTEREST,
    alternativeReturnRate: 4.0, // Default 4% for financial products
    inflationRate: 2.5, // Default 2.5% inflation
    existingPropertyCount: 0,
    existingMonthlyDebt: 0,
    purchaseScenario: PurchaseScenario.FIRST_HOME
  });

  // --- Derived State (Memoized to prevent null crash) ---
  const result: CalculationResult = useMemo(() => {
    return calculateInvestment(params);
  }, [params]);

  const stressTest: StressTestResult[] = useMemo(() => {
    return calculateStressTest(params);
  }, [params]);
  
  // Prepare Aggregated Data for Year/Month toggle
  const scheduleChartData = useMemo(() => {
      if (chartGranularity === 'year') {
          return aggregateYearlyPaymentData(result.monthlyData);
      } else {
          // Monthly Data (downsampled for performance if huge)
          return result.monthlyData.filter((_, i) => i % 6 === 0 || i === result.monthlyData.length - 1).map(m => ({
              index: m.monthIndex,
              label: `第${m.monthIndex}期`,
              payment: m.payment,
              principal: m.principal,
              interest: m.interest,
              remainingPrincipal: m.remainingPrincipal
          }));
      }
  }, [result.monthlyData, chartGranularity]);

  // Chat State
  const [chatInstance, setChatInstance] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isFirstLoad = useRef(true);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // --- Effects ---
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
    }
    const savedKey = localStorage.getItem('user_gemini_api_key');
    if (savedKey) {
      setCustomApiKey(savedKey);
      setTempApiKey(savedKey);
    }
    
    // Tour Logic
    const hasSeenTour = localStorage.getItem('has_seen_tour');
    if (!hasSeenTour) {
      setShowTour(true);
    }

    // Click outside handler for export menu
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Update Chat Context when params or key changes
  useEffect(() => {
    const chat = createInvestmentChat(params, result, customApiKey);
    setChatInstance(chat);

    // Initial Welcome Message
    if (isFirstLoad.current) {
      setMessages([{
        id: 'welcome',
        role: 'model',
        content: `您好！我是您的 AI 投资顾问 Josephine。\n\n我已经基于您当前的参数（房价 ${params.totalPrice}万, 初始投入 ${result.initialCosts.total.toFixed(2)}万）完成了计算。\n\n请注意，我已将契税、中介费和通胀因素纳入考量。有什么我可以帮您的吗？`,
        timestamp: Date.now()
      }]);
      isFirstLoad.current = false;
    }
  }, [result, customApiKey]); 

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // --- Handlers ---
  const handleInputChange = (field: keyof InvestmentParams, value: number | string | boolean) => {
    setParams(prev => ({
      ...prev,
      [field]: typeof value === 'string' && !['method', 'prepaymentStrategy', 'loanType', 'purchaseScenario'].includes(field) ? Number(value) : value
    }));
  };

  const handleSaveApiKey = () => {
    if (tempApiKey.trim()) {
      localStorage.setItem('user_gemini_api_key', tempApiKey.trim());
      setCustomApiKey(tempApiKey.trim());
    } else {
      localStorage.removeItem('user_gemini_api_key');
      setCustomApiKey("");
    }
    setShowSettings(false);
  };

  const handleSendMessage = async (msgOverride?: string) => {
    const msgContent = msgOverride || inputMessage;
    if (!msgContent.trim() || !chatInstance) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: msgContent,
      timestamp: Date.now()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInputMessage("");
    setIsTyping(true);

    try {
      const responseText = await sendMessageToAI(chatInstance, userMsg.content);
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: responseText,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        content: "出现错误，请检查您的网络连接或 API Key。",
        timestamp: Date.now()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleTourComplete = () => {
    setShowTour(false);
    localStorage.setItem('has_seen_tour', 'true');
  };

  const handleExportMarkdown = () => {
    const content = `
# 买房投资决策报告

> 生成时间: ${new Date().toLocaleString()}
> 顾问: AI Josephine

## 1. 基础信息
- **房屋总价**: ${params.totalPrice} 万元
- **初始总投入**: ${result.initialCosts.total.toFixed(2)} 万元 (含首付/税/费/装修)
- **贷款**: ${result.loanAmount.toFixed(2)} 万元 (${params.loanTerm}年)
- **月供**: ¥${result.monthlyPaymentText}

## 2. 现有资产状况
- **现有房产**: ${params.existingPropertyCount} 套
- **现有月供**: ¥${params.existingMonthlyDebt}
- **购房性质**: ${params.purchaseScenario === PurchaseScenario.FIRST_HOME ? '首套' : params.purchaseScenario === PurchaseScenario.SECOND_HOME ? '二套' : '投资'}

## 3. 投资分析
- **现金回报率**: ${result.cashOnCashReturn.toFixed(2)}% (基于真实投入)
- **综合回报率**: ${result.comprehensiveReturn.toFixed(2)}%
- **总收益**: ${result.totalRevenue.toFixed(1)} 万元
- **通胀设定**: ${params.inflationRate}%

## 4. 风险评估
- **综合风险等级**: ${result.riskLevel === 'Low' ? '低' : result.riskLevel === 'Medium' ? '中' : '高'}
- **月供覆盖比**: ${result.monthlyCoverageRatio.toFixed(2)} (租金/月供)
- **综合偿债比(DTI)**: ${(result.dtiRatio * 100).toFixed(1)}%

## 5. 资产对比 (VS 理财)
- **房产期末净值**: ${result.assetComparison.houseNetWorth.toFixed(1)} 万
- **理财期末净值**: ${result.assetComparison.stockNetWorth.toFixed(1)} 万
- **结论**: ${result.assetComparison.winner === 'House' ? '买房胜出' : '理财胜出'}

---
*本报告由 [买房投资决策计算器] 生成*
    `;

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `投资分析报告_${new Date().toISOString().slice(0,10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleExportImage = async () => {
    setIsExporting(true);
    try {
      const element = document.getElementById('main-report');
      if (element) {
        const canvas = await html2canvas(element, { scale: 2, backgroundColor: darkMode ? '#0f172a' : '#f8fafc' });
        const dataUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `投资分析截图_${new Date().toISOString().slice(0,10)}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch (e) {
      console.error('Export Image Failed', e);
      alert('导出图片失败，请重试');
    } finally {
      setIsExporting(false);
      setShowExportMenu(false);
    }
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const element = document.getElementById('main-report');
      if (element) {
        const canvas = await html2canvas(element, { scale: 2, backgroundColor: darkMode ? '#0f172a' : '#f8fafc' });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        const printWidth = pdfWidth; 
        const printHeight = (imgHeight * pdfWidth) / imgWidth;

        pdf.addImage(imgData, 'PNG', 0, 0, printWidth, printHeight);
        pdf.save(`投资分析报告_${new Date().toISOString().slice(0,10)}.pdf`);
      }
    } catch (e) {
      console.error('Export PDF Failed', e);
      alert('导出PDF失败，请重试');
    } finally {
      setIsExporting(false);
      setShowExportMenu(false);
    }
  };
  
  // Pie Chart Data
  const initialCostData = [
    { name: '首付', value: result.initialCosts.downPayment, color: '#6366f1' },
    { name: '契税', value: result.initialCosts.deedTax, color: '#f43f5e' },
    { name: '中介费', value: result.initialCosts.agencyFee, color: '#fbbf24' },
    { name: '装修', value: result.initialCosts.renovation, color: '#10b981' },
  ].filter(d => d.value > 0);


  // --- Render ---
  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-indigo-50/30 text-slate-900'}`}>
      
      {showTour && <TourGuide onComplete={handleTourComplete} />}
      {showFeedback && <FeedbackModal onClose={() => setShowFeedback(false)} />}

      {/* Header */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-white/80 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3" id="header-title">
            <div className="bg-indigo-600 p-2.5 rounded-xl shadow-lg shadow-indigo-500/20">
              <Calculator className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400">
                买房投资决策计算器 <span className="text-xs bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 px-2 py-0.5 rounded-full ml-2 align-middle">PRO</span>
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => { localStorage.removeItem('has_seen_tour'); setShowTour(true); }} className="hidden md:block px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded-lg">
               教程
            </button>
             <div className="relative" ref={exportMenuRef}>
               <button
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  disabled={isExporting}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors border border-indigo-100 dark:border-indigo-900/50"
               >
                 {isExporting ? <Loader className="h-3.5 w-3.5 animate-spin"/> : <Share2 className="h-3.5 w-3.5" />}
                 导出
               </button>
               {showExportMenu && (
                 <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden z-50 animate-fade-in">
                    <button onClick={handleExportPDF} className="w-full text-left px-4 py-3 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                       <FileType2 className="h-4 w-4 text-rose-500" /> 导出 PDF 报告
                    </button>
                    <button onClick={handleExportImage} className="w-full text-left px-4 py-3 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                       <ImageIcon className="h-4 w-4 text-emerald-500" /> 导出图片 (PNG)
                    </button>
                    <button onClick={handleExportMarkdown} className="w-full text-left px-4 py-3 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                       <FileText className="h-4 w-4 text-slate-500" /> 导出 Markdown
                    </button>
                 </div>
               )}
            </div>

            <button onClick={() => setShowMethodology(true)} className="hidden md:flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
              <BookOpen className="h-3.5 w-3.5" /> 计算原理
            </button>
            <button onClick={() => setShowSettings(true)} className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-500 dark:text-slate-400 relative">
              <Settings className="h-5 w-5" />
              {customApiKey && <span className="absolute top-2 right-2 w-2 h-2 bg-emerald-500 rounded-full border border-white dark:border-slate-900"></span>}
            </button>
            <button onClick={() => setDarkMode(!darkMode)} className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-500 dark:text-slate-400">
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      <main id="main-report" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* 1. INPUT DASHBOARD */}
        <section id="input-panel" className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-100 dark:border-slate-800 relative overflow-hidden transition-all duration-300">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
          
          <div className="flex items-center gap-2 mb-6 text-slate-800 dark:text-white font-bold text-lg relative z-10">
             <List className="h-5 w-5 text-indigo-500" /> 投资参数配置
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8 relative z-10">
            {/* Column 1: House */}
            <div className="space-y-5">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">基础信息</h3>
               <div className="space-y-4">
                 <InputGroup label="房屋总价 (万元)" value={params.totalPrice} onChange={v => handleInputChange('totalPrice', v)} tooltip="房屋的实际成交总价（不含税费）" />
                 <InputGroup label="首付比例 (%)" value={params.downPaymentRatio} onChange={v => handleInputChange('downPaymentRatio', v)} subtext={`净首付: ${(result?.downPayment || 0).toFixed(2)} 万`} tooltip="根据当地政策，首套通常30%，二套可能更高" />
                 <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                   <div className="text-[10px] font-bold text-slate-400 uppercase mb-2">一次性购房成本 (沉没成本)</div>
                   <div className="space-y-2">
                      <InputGroup label="契税 (%)" value={params.deedTaxRate} onChange={v => handleInputChange('deedTaxRate', v)} step={0.1} tooltip="通常在1%-3%之间，取决于面积和套数" />
                      <InputGroup label="中介费 (%)" value={params.agencyFeeRatio} onChange={v => handleInputChange('agencyFeeRatio', v)} step={0.1} tooltip="付给中介的佣金，通常为总价的1%-3%" />
                      <InputGroup label="装修预算 (万)" value={params.renovationCost} onChange={v => handleInputChange('renovationCost', v)} tooltip="预计入住或出租前的一次性装修改造费用" />
                   </div>
                   <div className="mt-2 text-[10px] text-indigo-500 text-right font-medium">
                      实付现金: {result.initialCosts.total.toFixed(2)}万
                   </div>
                 </div>
               </div>
            </div>

            {/* Column 2: Loan */}
            <div className="space-y-5">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">贷款方案</h3>
               <div className="space-y-4">
                 <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">贷款方式</label>
                    <div className="flex bg-slate-50 dark:bg-slate-800 p-1 rounded-lg">
                       <button onClick={() => handleInputChange('loanType', LoanType.COMMERCIAL)} className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${params.loanType === LoanType.COMMERCIAL ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`}>商业</button>
                       <button onClick={() => handleInputChange('loanType', LoanType.PROVIDENT)} className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${params.loanType === LoanType.PROVIDENT ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`}>公积金</button>
                       <button onClick={() => handleInputChange('loanType', LoanType.COMBINATION)} className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${params.loanType === LoanType.COMBINATION ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`}>组合</button>
                    </div>
                 </div>
                 
                 {(params.loanType === LoanType.COMMERCIAL || params.loanType === LoanType.COMBINATION) && (
                    <InputGroup label="商贷年利率 (%)" value={params.interestRate} onChange={v => handleInputChange('interestRate', v)} step={0.01} tooltip="银行商业贷款的执行利率 (LPR + 基点)" />
                 )}
                 
                 {(params.loanType === LoanType.PROVIDENT || params.loanType === LoanType.COMBINATION) && (
                    <div className="space-y-4 animate-fade-in">
                      <InputGroup label="公积金利率 (%)" value={params.providentInterestRate} onChange={v => handleInputChange('providentInterestRate', v)} step={0.01} tooltip="当前公积金贷款基准利率" />
                      {params.loanType === LoanType.COMBINATION && (
                        <InputGroup label="公积金贷款额度 (万)" value={params.providentQuota} onChange={v => handleInputChange('providentQuota', v)} tooltip="您所在城市允许的公积金最高贷款额度" />
                      )}
                    </div>
                 )}

                 <InputGroup label="贷款年限 (年)" value={params.loanTerm} onChange={v => handleInputChange('loanTerm', v)} tooltip="通常最长为30年" />
               </div>
            </div>

             {/* Column 3: Advanced */}
             <div className="space-y-5">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                 <BadgePercent className="h-3 w-3" /> 提前还款与理财
               </h3>
               <div className="space-y-4">
                 <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                        <label className="text-sm font-medium dark:text-slate-300">启用提前还款</label>
                        <input type="checkbox" checked={params.enablePrepayment} onChange={(e) => handleInputChange('enablePrepayment', e.target.checked)} className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300 cursor-pointer" />
                    </div>
                    {params.enablePrepayment && (
                    <div className="animate-fade-in space-y-4 pt-2">
                        <InputGroup label="第几年还款" value={params.prepaymentYear} onChange={v => handleInputChange('prepaymentYear', v)} tooltip="预计在贷款发放后第几年进行提前还款" />
                        <InputGroup label="还款金额 (万元)" value={params.prepaymentAmount} onChange={v => handleInputChange('prepaymentAmount', v)} tooltip="计划一次性偿还的本金金额" />
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">还款策略</label>
                            <select value={params.prepaymentStrategy} onChange={(e) => handleInputChange('prepaymentStrategy', e.target.value)} className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white transition-all">
                                <option value={PrepaymentStrategy.REDUCE_PAYMENT}>减少月供 (年限不变)</option>
                                <option value={PrepaymentStrategy.REDUCE_TERM}>缩短年限 (月供不变)</option>
                            </select>
                        </div>
                    </div>
                    )}
                 </div>
                 {/* Alternative Investment Param */}
                 <InputGroup label="理财年化收益 (%)" value={params.alternativeReturnRate} onChange={v => handleInputChange('alternativeReturnRate', v)} step={0.1} tooltip="用于对比'如果我不买房，把钱拿去投资股票/基金'的机会成本。" />
                 <InputGroup label="通货膨胀率 (%)" value={params.inflationRate} onChange={v => handleInputChange('inflationRate', v)} step={0.1} tooltip="预测未来的通胀，用于计算资产的真实购买力（剔除水分）。" />
               </div>
            </div>

            {/* Column 4: Return & Risk */}
            <div className="space-y-5">
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">收益与风控</h3>
               <div className="space-y-4">
                 <div className="grid grid-cols-2 gap-2">
                    <InputGroup label="持有年限" value={params.holdingYears} onChange={v => handleInputChange('holdingYears', v)} tooltip="预计持有这套房产多少年后卖出或重新评估" />
                    <InputGroup label="月租金 (元)" value={params.monthlyRent} onChange={v => handleInputChange('monthlyRent', v)} tooltip="预期的每月租金收入" />
                 </div>
                 <div className="grid grid-cols-2 gap-2">
                   <InputGroup label="年涨幅 (%)" value={params.appreciationRate} onChange={v => handleInputChange('appreciationRate', v)} step={0.1} tooltip="假设房价每年平均上涨的幅度" />
                   <InputGroup label="空置率 (%)" value={params.vacancyRate} onChange={v => handleInputChange('vacancyRate', v)} tooltip="每年预计空置无租金的时间比例 (如5%约等于每年空置18天)" />
                 </div>
                 <div className="grid grid-cols-2 gap-2">
                   <InputGroup label="持有成本比例 (%)" value={params.holdingCostRatio} onChange={v => handleInputChange('holdingCostRatio', v)} step={0.1} tooltip="占房产总值的百分比，包含物业费、取暖费等" />
                   <InputGroup label="固定维护费 (万/年)" value={params.propertyMaintenanceCost} onChange={v => handleInputChange('propertyMaintenanceCost', v)} step={0.1} tooltip="每年固定的维修或保养支出，不随房价波动" />
                 </div>
                 
                 <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                    <div className="text-[10px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><Building2 className="h-3 w-3"/> 现有资产状况</div>
                    <div className="space-y-2">
                       <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">购房性质</label>
                            <select value={params.purchaseScenario} onChange={(e) => handleInputChange('purchaseScenario', e.target.value)} className="w-full bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white transition-all">
                                <option value={PurchaseScenario.FIRST_HOME}>首套刚需</option>
                                <option value={PurchaseScenario.SECOND_HOME}>二套改善</option>
                                <option value={PurchaseScenario.INVESTMENT}>纯投资 (多套)</option>
                            </select>
                       </div>
                       <InputGroup label="现有房产 (套)" value={params.existingPropertyCount} onChange={v => handleInputChange('existingPropertyCount', v)} tooltip="除本次计划购买外的已持有房产数" />
                       <InputGroup label="现有月供 (元)" value={params.existingMonthlyDebt} onChange={v => handleInputChange('existingMonthlyDebt', v)} tooltip="如果您目前有其他房贷，请在此输入月供，这将影响您的 DTI 偿债比计算。" />
                    </div>
                 </div>

                 <InputGroup label="家庭月收入 (元)" value={params.familyMonthlyIncome} onChange={v => handleInputChange('familyMonthlyIncome', v)} tooltip="家庭税后月总收入，用于评估还款能力" />
               </div>
            </div>
          </div>
        </section>

        {/* 2. MAIN RESULTS GRID */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          
          {/* Left Column: Metrics & Charts (2/3 width) */}
          <div className="xl:col-span-2 space-y-8" id="result-panel">
            
            {/* Score Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
               <MetricCard label="现金回报率" value={`${result.cashOnCashReturn.toFixed(2)}%`} sub="基于真实投入成本" color="indigo" tooltip="（年净租金 / 初始实际投入总额）* 100%。分母已包含首付、契税、中介费和装修款。" />
               <MetricCard label="综合回报率" value={`${result.comprehensiveReturn.toFixed(2)}%`} sub="含增值总收益" color="violet" tooltip="（总收益 / 总投入）* 100%。包含租金收益和房产增值。" />
               <MetricCard label="首月月供" value={`¥${result.monthlyPaymentText}`} sub={`覆盖比: ${result.monthlyCoverageRatio.toFixed(2)}`} color="slate" tooltip="租金收入 / 月供。大于 1.0 表示租金可覆盖月供。" />
               <MetricCard label="总收益" value={`${result.totalRevenue.toFixed(1)}万`} sub={result.breakEvenYear ? `第${result.breakEvenYear}年回本` : '未回本'} color="emerald" tooltip="持有期结束时的总利润（含房产增值净值），已扣除利息和初始沉没成本。" />
            </div>

            {/* 初始资金分布 Pie Chart + Asset Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
               
               {/* Initial Cost Distribution */}
               <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-100 dark:border-slate-800 md:col-span-1 flex flex-col">
                  <h2 className="text-sm font-bold flex items-center gap-2 dark:text-white mb-4">
                    <PieChartIcon className="h-4 w-4 text-indigo-500" /> 初始资金去向
                  </h2>
                  <div className="flex-1 min-h-[160px] relative">
                     <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie 
                            data={initialCostData} 
                            cx="50%" cy="50%" 
                            innerRadius={40} outerRadius={60} 
                            paddingAngle={5} 
                            dataKey="value"
                          >
                            {initialCostData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                            ))}
                          </Pie>
                          <RechartsTooltip formatter={(v: number) => `${v.toFixed(1)}万`} contentStyle={{borderRadius:'8px', fontSize:'12px'}} />
                        </PieChart>
                     </ResponsiveContainer>
                     <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <div className="text-lg font-bold text-slate-700 dark:text-white">{result.initialCosts.total.toFixed(0)}</div>
                        <div className="text-[10px] text-slate-400">总投入(万)</div>
                     </div>
                  </div>
                  <div className="mt-2 space-y-1">
                     {initialCostData.map((item, i) => (
                        <div key={i} className="flex justify-between text-xs text-slate-500">
                           <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{background: item.color}}></span>{item.name}</span>
                           <span>{item.value.toFixed(1)}万</span>
                        </div>
                     ))}
                  </div>
               </div>

               {/* Asset Comparison Card (Real Estate vs Financial Product) */}
               <div id="comparison-panel" className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-100 dark:border-slate-800 md:col-span-2">
                  <div className="flex items-center justify-between mb-4">
                      <h2 className="text-sm font-bold flex items-center gap-2 dark:text-white">
                        <Landmark className="h-4 w-4 text-indigo-500" /> 资产大比拼：买房 vs 理财
                      </h2>
                      <div className="text-[10px] font-medium px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-600 dark:text-slate-400">
                        {params.holdingYears}年期末净权益
                      </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                      {/* House Side */}
                      <div className={`relative p-4 rounded-2xl border transition-all ${result.assetComparison.winner === 'House' ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-900/20' : 'border-slate-100 dark:border-slate-800'}`}>
                        {result.assetComparison.winner === 'House' && <div className="absolute -top-2 left-2 bg-indigo-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow-md">WINNER</div>}
                        <div className="flex items-center gap-2 mb-2">
                            <div className="p-1.5 bg-indigo-100 dark:bg-indigo-900 rounded-md text-indigo-600 dark:text-indigo-400"><TrendingUp className="h-4 w-4"/></div>
                            <div>
                              <div className="text-xs font-bold dark:text-white">投资房产</div>
                            </div>
                        </div>
                        <div className="text-xl font-bold text-slate-800 dark:text-white mb-2">
                            {result.assetComparison.houseNetWorth.toFixed(1)} <span className="text-xs font-normal text-slate-500">万</span>
                        </div>
                        <ul className="space-y-1">
                            {result.assetComparison.housePros.slice(0,2).map((pro, i) => (
                              <li key={i} className="flex items-center gap-1 text-[10px] text-slate-600 dark:text-slate-400">
                                  <CheckCircle2 className="h-2.5 w-2.5 text-emerald-500 shrink-0"/> {pro}
                              </li>
                            ))}
                        </ul>
                      </div>

                      {/* Stock Side */}
                      <div className={`relative p-4 rounded-2xl border transition-all ${result.assetComparison.winner === 'Stock' ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-900/20' : 'border-slate-100 dark:border-slate-800'}`}>
                        {result.assetComparison.winner === 'Stock' && <div className="absolute -top-2 left-2 bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow-md">WINNER</div>}
                        <div className="flex items-center gap-2 mb-2">
                            <div className="p-1.5 bg-emerald-100 dark:bg-emerald-900 rounded-md text-emerald-600 dark:text-emerald-400"><BarChart3 className="h-4 w-4"/></div>
                            <div>
                              <div className="text-xs font-bold dark:text-white">金融理财</div>
                            </div>
                        </div>
                        <div className="text-xl font-bold text-slate-800 dark:text-white mb-2">
                            {result.assetComparison.stockNetWorth.toFixed(1)} <span className="text-xs font-normal text-slate-500">万</span>
                        </div>
                        <ul className="space-y-1">
                            {result.assetComparison.stockPros.slice(0,2).map((pro, i) => (
                              <li key={i} className="flex items-center gap-1 text-[10px] text-slate-600 dark:text-slate-400">
                                  <CheckCircle2 className="h-2.5 w-2.5 text-emerald-500 shrink-0"/> {pro}
                              </li>
                            ))}
                        </ul>
                      </div>
                  </div>
               </div>
            </div>

            {/* Advanced Chart Tabs */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-100 dark:border-slate-800">
               <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold flex items-center gap-2 dark:text-white">
                    <BarChart3 className="h-5 w-5 text-indigo-500" /> 财富增长曲线
                  </h2>
                  <div className="flex gap-2">
                    <button 
                       onClick={() => setShowRealValue(!showRealValue)}
                       className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors border ${showRealValue ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'}`}
                    >
                       {showRealValue ? '已去除通胀 (真实购买力)' : '去除通胀 (看购买力)'}
                    </button>
                    <button onClick={() => setShowSchedule(true)} className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1">
                       <List className="h-3.5 w-3.5" /> 详细月供
                    </button>
                  </div>
               </div>
               <div className="h-80 w-full min-w-0">
                  {result.yearlyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                     <AreaChart data={result.yearlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                           <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                           </linearGradient>
                           <linearGradient id="colorStock" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/>
                           </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} vertical={false} />
                        <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} tickFormatter={(v)=>`第${v}年`} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                        <RechartsTooltip contentStyle={{ backgroundColor: darkMode ? '#1e293b' : '#fff', borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} itemStyle={{ color: darkMode ? '#fff' : '#1e293b' }} formatter={(value: number) => [`${value.toFixed(2)} 万`, '']} />
                        <Legend iconType="circle" />
                        <Area type="monotone" dataKey={showRealValue ? "realPropertyValue" : "propertyValue"} name={showRealValue ? "房产真实价值" : "房产名义价值"} stroke="#6366f1" fillOpacity={1} fill="url(#colorValue)" strokeWidth={2} />
                        <Area type="monotone" dataKey={showRealValue ? "realStockNetWorth" : "stockNetWorth"} name={showRealValue ? "理财真实净值" : "理财名义净值"} stroke="#fbbf24" fillOpacity={1} fill="url(#colorStock)" strokeWidth={2} strokeDasharray="5 5"/>
                        <Area type="monotone" dataKey="remainingLoan" name="剩余贷款" stroke="#f43f5e" fill="transparent" strokeDasharray="3 3" strokeWidth={2} />
                     </AreaChart>
                  </ResponsiveContainer>
                  ) : (
                     <div className="flex items-center justify-center h-full text-slate-400 text-sm">暂无数据，请调整持有年限</div>
                  )}
               </div>
            </div>

            {/* Stress Test Grid */}
            <div>
              <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4">压力测试 (模拟不利情景)</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                {stressTest.map((test, idx) => (
                  <div key={idx} className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 hover:border-indigo-500 dark:hover:border-indigo-500 transition-all group">
                    <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 truncate" title={test.scenarioName}>{test.scenarioName}</div>
                    <div className={`text-lg font-bold mb-1 ${test.totalRevenue < 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                       {test.totalRevenue.toFixed(1)} 万
                    </div>
                    <div className="flex justify-between text-xs text-slate-400">
                       <span>回报率 {test.returnRate.toFixed(1)}%</span>
                       <span className={`${test.diffRevenue < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                         {test.diffRevenue > 0 ? '+' : ''}{test.diffRevenue.toFixed(1)}万
                       </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column: AI Chat & Risk (1/3 width) */}
          <div className="xl:col-span-1 space-y-8 flex flex-col h-full" id="ai-panel">
            
            {/* Risk Gauge */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-100 dark:border-slate-800">
               <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold dark:text-white flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-orange-500"/> 风险评估</h2>
                  <span className={`px-2 py-1 rounded-md text-xs font-bold ${result.riskLevel === 'Low' ? 'bg-emerald-100 text-emerald-700' : result.riskLevel === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                     {result.riskLevel === 'Low' ? '低风险' : result.riskLevel === 'Medium' ? '中风险' : '高风险'}
                  </span>
               </div>
               <div className="space-y-4">
                  <RiskBar label="现金流压力" score={result.cashFlowRisk} max={100} color="amber" />
                  <RiskBar label="杠杆风险" score={result.leverageRisk} max={100} color="rose" />
                  <div className="pt-2 text-xs text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800 space-y-1">
                     <div className="flex justify-between"><span>新房月供:</span> <span>¥{result.monthlyPaymentText}</span></div>
                     <div className="flex justify-between"><span>现有负债:</span> <span>¥{params.existingMonthlyDebt}</span></div>
                     
                     {/* New Highlighed Row */}
                     <div className={`flex justify-between items-center py-1 font-medium ${result.dtiRatio > 0.5 ? 'bg-rose-50 dark:bg-rose-900/20 px-2 -mx-2 rounded' : ''}`}>
                        <span className={result.dtiRatio > 0.5 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300'}>
                          总月供负债 (新+旧):
                        </span>
                        <span className={`font-bold ${result.dtiRatio > 0.5 ? 'text-rose-600 dark:text-rose-400' : result.dtiRatio > 0.4 ? 'text-amber-500' : 'text-slate-700 dark:text-slate-200'}`}>
                           ¥{result.totalMonthlyDebt.toFixed(0)}
                        </span>
                     </div>

                     <div className="flex justify-between items-center">
                         <span>总偿债比 (DTI):</span> 
                         <span className={`font-bold ${result.dtiRatio > 0.5 ? 'text-rose-500' : 'text-slate-600 dark:text-slate-300'}`}>{(result.dtiRatio * 100).toFixed(1)}%</span>
                     </div>
                     <div className="text-[10px] opacity-70 mt-1 flex items-center gap-1">
                        {result.dtiRatio > 0.5 && <AlertTriangle className="h-3 w-3 text-rose-500"/>}
                        * 建议 DTI 保持在 50% 以下
                     </div>
                  </div>
               </div>
            </div>

            {/* AI Chat Interface */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 flex-1 flex flex-col overflow-hidden h-[600px] xl:h-auto">
               <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                     <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white relative">
                        <Bot className="h-4 w-4" />
                        {customApiKey && <span className="absolute -top-1 -right-1 flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                        </span>}
                     </div>
                     <div>
                        <div className="font-bold text-sm dark:text-white">AI 投资顾问 {customApiKey ? '(私有Key)' : ''}</div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                           <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div> 在线
                        </div>
                     </div>
                  </div>
                  <button 
                     onClick={() => {
                        setMessages([]);
                        const chat = createInvestmentChat(params, result!, customApiKey);
                        setChatInstance(chat);
                        setMessages([{id: 'reset', role: 'model', content: '对话已重置。请问您有什么新的疑问？', timestamp: Date.now()}]);
                     }}
                     className="p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors" 
                     title="重新开始对话"
                  >
                     <History className="h-4 w-4" />
                  </button>
               </div>
               
               {/* Chat Area */}
               <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-950/30">
                  {messages.map((msg) => (
                     <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                           msg.role === 'user' 
                             ? 'bg-indigo-600 text-white rounded-br-none' 
                             : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-bl-none border border-slate-100 dark:border-slate-700'
                        }`}>
                           {msg.role === 'model' ? (
                              <div dangerouslySetInnerHTML={{ 
                                 __html: msg.content.replace(/\n/g, '<br/>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                              }} />
                           ) : msg.content}
                        </div>
                     </div>
                  ))}
                  {isTyping && (
                     <div className="flex justify-start">
                        <div className="bg-white dark:bg-slate-800 rounded-2xl rounded-bl-none px-4 py-3 border border-slate-100 dark:border-slate-700">
                           <div className="flex gap-1">
                              <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                              <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></span>
                              <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></span>
                           </div>
                        </div>
                     </div>
                  )}
                  <div ref={messagesEndRef} />
               </div>

               {/* Action Buttons */}
               <div className="px-4 py-2 flex gap-2 overflow-x-auto no-scrollbar">
                  <ActionButton text="生成详细投资报告" onClick={() => handleSendMessage("请为我生成一份详细的投资分析报告，包括风险提示和建议。")} />
                  <ActionButton text="买房还是买股？" onClick={() => handleSendMessage("根据当前计算对比，你觉得我是买房划算，还是拿首付去买理财划算？")} />
                  <ActionButton text="提前还款建议" onClick={() => handleSendMessage("基于对比数据，你建议我选择哪种提前还款策略？为什么？")} />
               </div>

               {/* Input Area */}
               <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                  <form 
                     onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
                     className="flex items-center gap-2"
                  >
                     <input 
                        type="text" 
                        value={inputMessage}
                        onChange={e => setInputMessage(e.target.value)}
                        placeholder={isTyping ? "Josephine 正在思考..." : "问问我对这个投资的看法..."}
                        disabled={isTyping}
                        className="flex-1 bg-slate-100 dark:bg-slate-800 border-none rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 dark:text-white outline-none disabled:opacity-70 disabled:cursor-not-allowed"
                     />
                     <button 
                        type="submit" 
                        disabled={!inputMessage.trim() || isTyping}
                        className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-xl transition-colors shadow-lg shadow-indigo-500/20"
                     >
                        {isTyping ? <Loader className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                     </button>
                  </form>
               </div>
            </div>
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 py-12 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="text-slate-400 dark:text-slate-500 text-sm mb-4 italic">
            "先求不败，而后求胜。做好最坏的打算，您的投资之路才会更稳健。"
          </div>
          <div className="flex items-center justify-center gap-2 text-slate-600 dark:text-slate-400 text-sm">
             <span>Josephine 创作</span>
             <span>•</span>
             <button 
                onClick={() => setShowDonation(true)}
                className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
             >
               <Coffee className="h-3 w-3" /> 赞助打赏
             </button>
             <span>•</span>
             <button 
                onClick={() => setShowFeedback(true)}
                className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
             >
               <Send className="h-3 w-3" /> 意见反馈
             </button>
          </div>
        </div>
      </footer>
      
      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowSettings(false)}>
           <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <h3 className="text-lg font-bold dark:text-white flex items-center gap-2">
                  <Key className="h-5 w-5 text-indigo-500"/> AI 设置
                </h3>
                <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5"/></button>
              </div>
              <div className="p-6 space-y-4">
                 <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">自定义 Gemini API Key</label>
                    <input 
                      type="password" 
                      value={tempApiKey} 
                      onChange={(e) => setTempApiKey(e.target.value)}
                      placeholder="输入以 'AIza' 开头的 Key"
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                    />
                    <p className="text-[10px] text-slate-400">
                       Key 将仅存储在您的本地浏览器中。设置后将优先使用此 Key 进行对话。
                       <br/>如果没有 Key，应用将使用默认配置。
                    </p>
                 </div>
                 <div className="flex gap-3 pt-2">
                    <button 
                       onClick={() => { setTempApiKey(''); setCustomApiKey(''); localStorage.removeItem('user_gemini_api_key'); setShowSettings(false); }}
                       className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                       清除并恢复默认
                    </button>
                    <button 
                       onClick={handleSaveApiKey}
                       className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/20"
                    >
                       保存设置
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* Donation Modal */}
      {showDonation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowDonation(false)}>
           <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl relative" onClick={e => e.stopPropagation()}>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">感谢您的支持</h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs mb-6">开发不易，您的支持是我持续更新的动力</p>
              <div className="bg-emerald-500 p-4 rounded-xl inline-block mb-4 shadow-lg shadow-emerald-500/30">
                 <div className="bg-white p-2 rounded-lg">
                    <img 
                      src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=wxp://f2f0OX2-payment-placeholder" 
                      alt="Payment QR" 
                      className="w-48 h-48 object-contain"
                    />
                 </div>
              </div>
              <button onClick={() => setShowDonation(false)} className="block w-full text-sm text-slate-400 hover:text-slate-600 mt-2">关闭</button>
           </div>
        </div>
      )}

      {/* Methodology Modal */}
      {showMethodology && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowMethodology(false)}>
           <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full shadow-2xl max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center sticky top-0 bg-white dark:bg-slate-900 z-10">
                <h3 className="text-lg font-bold dark:text-white flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-indigo-500"/> 计算原理说明书
                </h3>
                <button onClick={() => setShowMethodology(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5"/></button>
              </div>
              <div className="p-8 space-y-8 text-sm text-slate-600 dark:text-slate-300">
                 
                 {/* 1. Returns */}
                 <section className="space-y-3">
                    <h4 className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400 text-base">
                       <TrendingUp className="h-4 w-4"/> 1. 核心回报指标
                    </h4>
                    <div className="grid gap-4 md:grid-cols-2">
                       <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50">
                          <div className="font-bold text-slate-800 dark:text-white mb-2">现金回报率 (CoC)</div>
                          <div className="font-mono text-xs text-slate-500 mb-2 bg-white dark:bg-slate-900 p-2 rounded border border-dashed border-slate-300 dark:border-slate-700">
                             (年净租金 / 初始现金投入) × 100%
                          </div>
                          <p className="text-xs leading-relaxed">衡量每一块“实付本金”的效率。分母包含首付、契税、中介费和装修款（沉没成本）。不包含后续支付的月供本金。</p>
                       </div>
                       <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50">
                          <div className="font-bold text-slate-800 dark:text-white mb-2">综合回报率 (ROI)</div>
                          <div className="font-mono text-xs text-slate-500 mb-2 bg-white dark:bg-slate-900 p-2 rounded border border-dashed border-slate-300 dark:border-slate-700">
                             (总收益 / 总投入) × 100%
                          </div>
                          <p className="text-xs leading-relaxed">包含了房产增值收益。总收益 = 期末卖出价 - 买入价 + 累计租金 - 累计利息 - 初始沉没成本。</p>
                       </div>
                    </div>
                 </section>

                 {/* 2. Real Value */}
                 <section className="space-y-3">
                    <h4 className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400 text-base">
                       <Coins className="h-4 w-4"/> 2. 真实购买力 (Real Value)
                    </h4>
                    <div className="bg-amber-50 dark:bg-amber-900/10 p-4 rounded-xl border border-amber-100 dark:border-amber-900/30">
                        <p className="mb-2">我们常说的“30年后这套房值1000万”是名义价值。但在通胀下，那时的1000万可能只相当于现在的400万。</p>
                        <div className="font-mono text-xs text-slate-800 dark:text-slate-200">
                             公式: 现值 = 名义价值 / (1 + 通胀率)^年数
                        </div>
                    </div>
                 </section>

                 {/* 3. Loan Logic */}
                 <section className="space-y-3">
                    <h4 className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400 text-base">
                       <Calculator className="h-4 w-4"/> 3. 贷款计算逻辑
                    </h4>
                    <ul className="list-disc pl-5 space-y-2 text-xs">
                       <li><strong>等额本息：</strong>每月还款额固定。早期主要还利息，本金还得少。适合现金流紧张的用户。</li>
                       <li><strong>等额本金：</strong>每月偿还固定本金 + 剩余利息。首月压力最大，之后逐月递减。总利息比等额本息少。</li>
                       <li><strong>组合贷款：</strong>系统会优先计算公积金部分，再计算商贷部分，然后合并月供表。提前还款时，逻辑设定为<strong>优先偿还利率较高的商贷部分</strong>，以帮您最大化节省利息。</li>
                    </ul>
                 </section>

                 {/* 4. Risk Model */}
                 <section className="space-y-3">
                    <h4 className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400 text-base">
                       <ShieldAlert className="h-4 w-4"/> 4. 风险评估模型
                    </h4>
                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800">
                           <span className="font-bold">偿债比 (DTI)</span>
                           <span>(新房月供 + 现有负债) / 家庭月收入</span>
                        </div>
                        <p className="text-slate-500">国际警戒线为 50%。超过 50% 意味着家庭一半收入用于还债，极易发生现金流断裂。</p>
                        
                        <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800 mt-2">
                           <span className="font-bold">月供覆盖比 (DSCR)</span>
                           <span>月租金 / 月供</span>
                        </div>
                        <p className="text-slate-500">小于 1.0 表示“以租养贷”失败，每月需额外贴钱养房。</p>
                    </div>
                 </section>

                 {/* 5. Prepayment */}
                 <section className="space-y-3">
                    <h4 className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400 text-base">
                       <ArrowRightLeft className="h-4 w-4"/> 5. 提前还款策略
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                       <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                          <div className="font-bold mb-1">策略A：缩短年限</div>
                          <p>月供金额不变，倒推剩余还款月数。这是<strong>最省利息</strong>的方案。</p>
                       </div>
                       <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                          <div className="font-bold mb-1">策略B：减少月供</div>
                          <p>年限不变，重新计算月供。适合<strong>缓解每月现金流压力</strong>。</p>
                       </div>
                    </div>
                 </section>

              </div>
           </div>
        </div>
      )}

      {/* Monthly Schedule Modal */}
      {showSchedule && result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowSchedule(false)}>
           <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl animate-fade-in" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950/50 rounded-t-3xl">
                 <div className="flex items-center gap-4">
                   <div>
                     <h3 className="text-lg font-bold dark:text-white">还款计划详情</h3>
                     <p className="text-xs text-slate-500">前 {chartGranularity === 'year' ? `${Math.ceil(result.monthlyData.length/12)} 年` : `${result.monthlyData.length} 期`} 数据 (含提前还款)</p>
                   </div>
                   {/* Granularity Toggle */}
                   <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                      <button 
                        onClick={() => setChartGranularity('year')} 
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${chartGranularity === 'year' ? 'bg-white dark:bg-slate-700 shadow text-indigo-600 dark:text-white' : 'text-slate-500'}`}
                      >
                        按年
                      </button>
                      <button 
                        onClick={() => setChartGranularity('month')} 
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${chartGranularity === 'month' ? 'bg-white dark:bg-slate-700 shadow text-indigo-600 dark:text-white' : 'text-slate-500'}`}
                      >
                        按月
                      </button>
                   </div>
                 </div>
                 <button onClick={() => setShowSchedule(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full text-slate-500"><X className="h-5 w-5"/></button>
              </div>
              
              <div className="flex-1 overflow-auto p-6 space-y-8">
                 {/* Chart Section */}
                 <div>
                    <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                       <TrendingUp className="h-4 w-4" /> {chartGranularity === 'year' ? '年度' : '月度'}本息与余额走势
                    </h4>
                    <div className="h-64 w-full min-w-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={scheduleChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                           <defs>
                             <linearGradient id="colorPrincipal" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0.4}/>
                             </linearGradient>
                           </defs>
                           <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#e2e8f0'} vertical={false} />
                           <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                           <YAxis yAxisId="left" orientation="left" tickLine={false} axisLine={false} tick={{fill: '#94a3b8', fontSize: 10}} label={{ value: '还款额 (元)', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 10 }} />
                           <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} tick={{fill: '#94a3b8', fontSize: 10}} label={{ value: '剩余本金 (万)', angle: 90, position: 'insideRight', fill: '#94a3b8', fontSize: 10 }} />
                           <RechartsTooltip contentStyle={{ backgroundColor: darkMode ? '#1e293b' : '#fff', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} labelStyle={{ color: '#94a3b8', marginBottom: '4px' }} />
                           <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                           <Bar yAxisId="left" dataKey="interest" name="支付利息" stackId="a" fill="#f43f5e" barSize={chartGranularity === 'year' ? 20 : 10} radius={[0,0,0,0]} />
                           <Bar yAxisId="left" dataKey="principal" name="偿还本金" stackId="a" fill="#10b981" barSize={chartGranularity === 'year' ? 20 : 10} radius={[2,2,0,0]} />
                           <Line yAxisId="right" type="monotone" dataKey="remainingPrincipal" name="剩余本金" stroke="#6366f1" strokeWidth={2} dot={false} />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                 </div>

                 {/* Table Section */}
                 <div>
                    <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4">详细数据表</h4>
                    <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                      <table className="w-full text-sm text-left">
                          <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800">
                            <tr className="text-xs text-slate-500 uppercase">
                                <th className="px-6 py-3 font-medium">期数</th>
                                <th className="px-6 py-3 font-medium text-right">总还款</th>
                                <th className="px-6 py-3 font-medium text-right">偿还本金</th>
                                <th className="px-6 py-3 font-medium text-right">支付利息</th>
                                <th className="px-6 py-3 font-medium text-right">剩余本金</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 text-slate-600 dark:text-slate-300">
                            {scheduleChartData.map((m) => (
                                <tr key={m.index} className={`hover:bg-slate-50 dark:hover:bg-slate-800/50`}>
                                  <td className="px-6 py-3 font-mono text-xs">{m.label}</td>
                                  <td className={`px-6 py-3 text-right font-medium`}>
                                    {m.payment.toFixed(2)}
                                  </td>
                                  <td className="px-6 py-3 text-right text-emerald-600 dark:text-emerald-400">{m.principal.toFixed(2)}</td>
                                  <td className="px-6 py-3 text-right text-rose-500 dark:text-rose-400">{m.interest.toFixed(2)}</td>
                                  <td className="px-6 py-3 text-right text-slate-400">{m.remainingPrincipal.toFixed(2)}</td>
                                </tr>
                            ))}
                          </tbody>
                      </table>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

    </div>
  );
}

// --- Components ---
const InputGroup = ({ label, value, onChange, subtext, step = 1, tooltip }: { label: string, value: any, onChange: (v: any) => void, subtext?: string, step?: number, tooltip?: string }) => (
  <div className="flex flex-col gap-1.5 group relative">
    <div className="flex items-center gap-1">
       <label className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</label>
       {tooltip && (
         <div className="relative group/tooltip">
            <Info className="h-3 w-3 text-slate-300 cursor-help" />
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-slate-800 text-white text-[10px] rounded opacity-0 group-hover/tooltip:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
               {tooltip}
            </div>
         </div>
       )}
    </div>
    <input 
      type="number" 
      step={step}
      value={value} 
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white transition-all hover:border-indigo-300 dark:hover:border-indigo-700" 
    />
    {subtext && <div className="text-[10px] text-slate-400">{subtext}</div>}
  </div>
);

const MetricCard = ({ label, value, sub, color, tooltip }: any) => {
  const bgColors: any = {
    indigo: 'bg-indigo-500',
    violet: 'bg-violet-600',
    slate: 'bg-slate-800 dark:bg-slate-700',
    emerald: 'bg-emerald-500'
  };
  return (
    <div className={`${bgColors[color]} rounded-2xl p-5 text-white shadow-lg relative overflow-hidden group`}>
       <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-125 transition-transform"><Wallet size={48} /></div>
       {tooltip && (
         <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-50 transition-opacity">
            <Info className="h-4 w-4" />
         </div>
       )}
       <div className="relative z-10">
         <div className="text-indigo-100/80 text-xs font-bold uppercase tracking-wide mb-1 flex items-center gap-1">{label}</div>
         <div className="text-2xl font-bold mb-1">{value}</div>
         <div className="text-[10px] opacity-80">{sub}</div>
       </div>
       {tooltip && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 text-xs text-center opacity-0 group-hover:opacity-100 transition-opacity z-20">
             {tooltip}
          </div>
       )}
    </div>
  );
};

const ComparisonCard = ({ title, interest, monthly, saved, isCurrent, desc, monthsSaved, currentPayoffMonth }: any) => (
   <div className={`p-4 rounded-xl border transition-all ${isCurrent ? 'bg-white dark:bg-slate-800 border-indigo-500 shadow-lg ring-2 ring-indigo-500/20' : 'bg-slate-50 dark:bg-slate-900/50 border-transparent opacity-70 hover:opacity-100'}`}>
      <div className="flex justify-between items-start mb-2">
         <div className="font-bold text-sm dark:text-white">{title}</div>
         {isCurrent && <div className="h-2 w-2 rounded-full bg-indigo-500"></div>}
      </div>
      <div className="space-y-1 mb-2">
         <div className="text-[10px] text-slate-400">总利息支出</div>
         <div className="text-lg font-bold text-slate-700 dark:text-slate-200">{(interest/10000).toFixed(1)} 万</div>
      </div>
      {saved > 0 && (
         <div className="text-xs text-emerald-500 font-bold mb-1">
            省 {(saved/10000).toFixed(1)} 万
         </div>
      )}
      <div className="text-[10px] text-slate-500 border-t border-slate-200 dark:border-slate-700 pt-2 mt-2">
         月供: {monthly.toFixed(0)}
         {monthsSaved ? (
             <span className="block text-indigo-500">还款期: {((currentPayoffMonth - monthsSaved)/12).toFixed(1)}年 (减{monthsSaved}月)</span>
         ) : null}
         {desc && <span className="block mt-1 text-slate-400">{desc}</span>}
      </div>
   </div>
);

const ActionButton = ({ text, onClick }: any) => (
   <button 
      onClick={onClick}
      className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs rounded-full border border-slate-200 dark:border-slate-700 transition-all whitespace-nowrap"
   >
      {text}
   </button>
);

const RiskBar = ({ label, score, max, color }: any) => {
   const colors: any = { amber: 'bg-amber-500', rose: 'bg-rose-500' };
   return (
     <div>
       <div className="flex justify-between mb-1.5 text-xs">
          <span className="text-slate-600 dark:text-slate-400">{label}</span>
          <span className="font-bold dark:text-white">{score}/{max}</span>
       </div>
       <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
          <div className={`h-full ${colors[color]} rounded-full transition-all duration-1000`} style={{ width: `${(score/max)*100}%` }}></div>
       </div>
     </div>
   );
};

export default App;