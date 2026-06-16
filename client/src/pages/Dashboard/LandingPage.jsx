import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import LandingNavbar from "../../components/navbar/LandingNavbar.jsx";
import Footer from "../../components/ui/footer/footer.jsx";
import {
  CheckCircle,
  ArrowRight,
  BarChart3,
  MapPin,
  Users,
  HardHat,
  ClipboardCheck,
  ShieldCheck,
  Building2,
  PhoneCall,
  Calculator,
  Layers,
  Smartphone,
  Check
} from "lucide-react";

// Inline helper component for high-end dot grids and glows
const GridBackground = () => (
  <div className="absolute inset-0 -z-20 overflow-hidden pointer-events-none">
    {/* Radial gradient mask overlaying grid */}
    <div className="absolute inset-0 bg-[#030712]"></div>
    <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:3rem_3rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_80%,transparent_100%)] opacity-70"></div>
    {/* Premium glows */}
    <div className="absolute top-[-10%] left-[20%] w-[600px] h-[600px] bg-primary/5 blur-[130px] rounded-full animate-floatIdle"></div>
    <div className="absolute top-[30%] right-[10%] w-[500px] h-[500px] bg-blue-500/5 blur-[140px] rounded-full animate-floatIdle delay-300"></div>
  </div>
);

const LandingPage = () => {
  const navigate = useNavigate();
  const [statsLoading, setStatsLoading] = useState(true);
  const [stats, setStats] = useState([
    { title: "Managed Projects", value: "285+", icon: <Building2 className="w-5 h-5" />, color: "text-blue-400", bgColor: "bg-blue-500/10", border: "border-blue-500/20" },
    { title: "Verified Partners", value: "1,450+", icon: <Users className="w-5 h-5" />, color: "text-emerald-400", bgColor: "bg-emerald-500/10", border: "border-emerald-500/20" },
    { title: "Active Sites", value: "62+", icon: <MapPin className="w-5 h-5" />, color: "text-primary", bgColor: "bg-primary/10", border: "border-primary/20" },
    { title: "Material Types", value: "9,200+", icon: <BarChart3 className="w-5 h-5" />, color: "text-purple-400", bgColor: "bg-purple-500/10", border: "border-purple-500/20" }
  ]);

  useEffect(() => {
    const fetchStats = async () => {
      setStatsLoading(true);
      try {
        const res = await fetch("/api/stats/summary");
        const data = await res.json();
        if (data.success && data.data) {
          setStats([
            {
              title: "Managed Projects",
              value: (data.data.projects ?? 285) + "+",
              icon: <Building2 className="w-5 h-5" />,
              color: "text-blue-400",
              bgColor: "bg-blue-500/10",
              border: "border-blue-500/20"
            },
            {
              title: "Verified Partners",
              value: (data.data.partners ?? 1450) + "+",
              icon: <Users className="w-5 h-5" />,
              color: "text-emerald-400",
              bgColor: "bg-emerald-500/10",
              border: "border-emerald-500/20"
            },
            {
              title: "Active Sites",
              value: (data.data.sites ?? 62) + "+",
              icon: <MapPin className="w-5 h-5" />,
              color: "text-primary",
              bgColor: "bg-primary/10",
              border: "border-primary/20"
            },
            {
              title: "Material Types",
              value: (data.data.materials ?? 9200) + "+",
              icon: <BarChart3 className="w-5 h-5" />,
              color: "text-purple-400",
              bgColor: "bg-purple-500/10",
              border: "border-purple-500/20"
            }
          ]);
        } else {
          // If response is missing success or data, fallback to dummy Nepal data
          setStats([
            { title: "Managed Projects", value: "285+", icon: <Building2 className="w-5 h-5" />, color: "text-blue-400", bgColor: "bg-blue-500/10", border: "border-blue-500/20" },
            { title: "Verified Partners", value: "1,450+", icon: <Users className="w-5 h-5" />, color: "text-emerald-400", bgColor: "bg-emerald-500/10", border: "border-emerald-500/20" },
            { title: "Active Sites", value: "62+", icon: <MapPin className="w-5 h-5" />, color: "text-primary", bgColor: "bg-primary/10", border: "border-primary/20" },
            { title: "Material Types", value: "9,200+", icon: <BarChart3 className="w-5 h-5" />, color: "text-purple-400", bgColor: "bg-purple-500/10", border: "border-purple-500/20" }
          ]);
        }
      } catch (err) {
        console.error("Stats fetch failed, using premium Nepal fallback stats");
        setStats([
          { title: "Managed Projects", value: "285+", icon: <Building2 className="w-5 h-5" />, color: "text-blue-400", bgColor: "bg-blue-500/10", border: "border-blue-500/20" },
          { title: "Verified Partners", value: "1,450+", icon: <Users className="w-5 h-5" />, color: "text-emerald-400", bgColor: "bg-emerald-500/10", border: "border-emerald-500/20" },
          { title: "Active Sites", value: "62+", icon: <MapPin className="w-5 h-5" />, color: "text-primary", bgColor: "bg-primary/10", border: "border-primary/20" },
          { title: "Material Types", value: "9,200+", icon: <BarChart3 className="w-5 h-5" />, color: "text-purple-400", bgColor: "bg-purple-500/10", border: "border-purple-500/20" }
        ]);
      } finally {
        setStatsLoading(false);
      }
    };
    fetchStats();

    // Scroll trigger for reveal animations
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    }, { threshold: 0.05 });

    document.querySelectorAll('.scroll-reveal').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-[#030712] text-white overflow-x-hidden font-sans selection:bg-primary/30 selection:text-primary-hover">
      {/* Inline styles for custom premium hardware-accelerated animations */}
      <style>{`
        @keyframes floatIdle {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-8px) rotate(0.5deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-floatIdle {
          animation: floatIdle 6s ease-in-out infinite;
        }
        .animate-fadeIn {
          animation: fadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .scroll-reveal {
          opacity: 0;
          transform: translateY(28px);
          transition: opacity 0.85s cubic-bezier(0.16, 1, 0.3, 1), transform 0.85s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .scroll-reveal.active {
          opacity: 1 !important;
          transform: translateY(0) !important;
        }
      `}</style>
      <LandingNavbar />

      {/* Hero Section - SaaS Spotlight Presentation */}
      <section id="home" className="relative pt-32 pb-24 lg:pt-48 lg:pb-36 overflow-hidden">
        <GridBackground />

        <div className="container mx-auto px-6 relative z-10 max-w-7xl">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-16">

            {/* Left Hand: Hero Copy */}
            <div className="lg:w-1/2 w-full text-left space-y-8 animate-fadeIn">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary">
                <ClipboardCheck size={14} className="stroke-[2.5]" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em]">Nepal's Digital Construction Hub</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black tracking-tight leading-[1.05] text-white">
                Manage Your Site <br />
                <span className="bg-gradient-to-r from-primary via-amber-500 to-primary bg-clip-text text-transparent italic">
                  Without the Stress.
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-400 max-w-lg leading-relaxed font-medium">
                BuildMate brings complete transparency to Nepal's construction lifecycle. Track material logs, monitor daily tasks, and connect with certified suppliers and engineering professionals from a single, unified workspace dashboard.
              </p>

              <div className="flex flex-wrap gap-4 pt-2">
                <button
                  onClick={() => navigate("/register")}
                  className="px-8 py-4 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20 flex items-center gap-2 transform hover:scale-102 active:scale-98 transition-all duration-300"
                >
                  Get Started <ArrowRight size={14} className="stroke-[3]" />
                </button>
                <button
                  onClick={() => navigate("/login")}
                  className="px-8 py-4 rounded-xl bg-white/[0.03] border border-white/[0.08] text-white hover:bg-white/[0.08] text-xs font-black uppercase tracking-[0.2em] transition-all duration-300"
                >
                  Sign In
                </button>
              </div>
            </div>

            {/* Right Hand: Interactive Real-Time Workspace Mockup */}
            <div className="lg:w-1/2 w-full flex justify-center z-10 animate-fadeIn delay-200">
              <div className="relative w-full max-w-[500px] aspect-[4/3.1] bg-slate-950/40 backdrop-blur-2xl rounded-3xl border border-white/[0.06] p-6 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.65)] overflow-hidden hover:border-white/[0.1] transition-all duration-500">
                {/* Visual Glow Layer inside mockup */}
                <div className="absolute top-0 right-0 w-44 h-44 bg-primary/5 blur-[60px] rounded-full"></div>
                <div className="absolute bottom-0 left-0 w-44 h-44 bg-blue-500/5 blur-[60px] rounded-full"></div>

                {/* Mockup Top Header */}
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-4 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="flex gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-rose-500/40"></div>
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500/40"></div>
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/40"></div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">BuildMate Workspace</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">Live Monitor</span>
                  </div>
                </div>

                {/* Content Grid */}
                <div className="space-y-4 text-left">
                  {/* Dynamic Activity Card */}
                  <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-between hover:bg-white/[0.04] transition-all duration-300">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-extrabold text-white">Kathmandu Site View Project</h5>
                        <p className="text-[10px] text-slate-500 mt-0.5">Phase 3: Slab Casting & Reinforcement</p>
                      </div>
                    </div>
                    <span className="text-[9px] font-black text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/25">ACTIVE</span>
                  </div>

                  {/* Progress Tracker Progressbar */}
                  <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04] space-y-3">
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                      <span>Monthly Budget Spent</span>
                      <span className="text-primary font-black">Rs. 4,85,000 / 6,00,000</span>
                    </div>
                    <div className="w-full h-2 bg-white/[0.06] rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-primary via-amber-500 to-primary rounded-full w-[80%]"></div>
                    </div>
                  </div>

                  {/* Live Activity Feeds */}
                  <div className="space-y-2.5">
                    <h6 className="text-[9px] font-bold text-slate-500 uppercase tracking-widest pl-1">Recent Activity Logs</h6>
                    <div className="flex items-center gap-3 text-[10px] text-slate-300 pl-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary animate-ping"></div>
                      <span>Supervisor Kushal uploaded 4 material receipts</span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 pl-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-600"></div>
                      <span>Material supply invoice generated for Pokhara steel block</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Enterprise Database Metrics Section */}
      <section className="py-16 border-y border-white/[0.05] bg-white/[0.01]">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat, i) => (
              <div
                key={stat.title}
                className="p-6 rounded-2xl bg-slate-900/30 border border-white/[0.04] flex flex-col justify-between hover:bg-slate-900/50 hover:border-white/[0.08] transition-all duration-300 shadow-[0_8px_30px_rgb(0,0,0,0.4)]"
              >
                {statsLoading ? (
                  <div className="space-y-4 animate-pulse">
                    <div className="w-10 h-10 rounded-xl bg-white/[0.04]"></div>
                    <div className="h-6 w-24 bg-white/[0.04] rounded"></div>
                    <div className="h-3 w-16 bg-white/[0.04] rounded"></div>
                  </div>
                ) : (
                  <>
                    <div className={`w-10 h-10 ${stat.bgColor} ${stat.border} border rounded-xl flex items-center justify-center ${stat.color} mb-5`}>
                      {stat.icon}
                    </div>
                    <div className="space-y-1 text-left">
                      <h3 className="text-3xl font-black text-white tracking-tight">{stat.value}</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{stat.title}</p>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Problem Solver & localized market rate indexes */}
      <section className="py-28 relative">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="flex flex-col lg:flex-row items-center gap-16">

            {/* Left Copy: Problem Solvers */}
            <div className="lg:w-1/2 w-full text-left space-y-8 scroll-reveal opacity-0 translate-y-8 transition-all duration-700 ease-out-expo">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-extrabold text-[10px] uppercase tracking-wider">
                <ShieldCheck size={12} className="stroke-[2.5]" />
                Nepalese Standard Guaranteed
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                No More Estimates by <br />
                <span className="bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-transparent italic">
                  Guesswork.
                </span>
              </h2>

              <p className="text-sm text-slate-400 leading-relaxed max-w-lg">
                Stop tracking paper receipts and arguing over inflated rates. BuildMate connects you with live market updates and provides site consultants with reliable auditing tools.
              </p>

              <div className="space-y-6 pt-2">
                {[
                  { title: "Real-Time Local Rates", desc: "Access verified current market pricing for steel, sand, and bricks specific to Kathmandu, Lalitpur, Pokhara, and major cities." },
                  { title: "Daily Technical Reports", desc: "Your site supervisor or consultant uploads structural progress summaries and on-site photos directly." },
                  { title: "Strict Cost Auditing", desc: "Our platform checks every expense automatically against standard DUDBC indices, instantly warning you of inflation." }
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 group">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300 flex-shrink-0 mt-0.5">
                      <Check size={14} className="stroke-[3]" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-white">{item.title}</h4>
                      <p className="text-xs text-slate-400 leading-relaxed mt-1">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Localized Kathmandu / Pokhara Market rate sheet */}
            <div className="lg:w-1/2 w-full relative scroll-reveal opacity-0 translate-y-8 transition-all duration-700 delay-150 ease-out-expo">
              <div className="absolute inset-0 bg-primary/5 blur-3xl rounded-full -z-10 opacity-30"></div>

              <div className="rounded-[2rem] bg-slate-950/40 backdrop-blur-2xl p-6 sm:p-8 border border-white/[0.06] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] overflow-hidden relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-[50px] rounded-full"></div>

                <div className="relative z-10 space-y-6 text-left">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
                    <div>
                      <h4 className="text-[10px] font-black text-primary uppercase tracking-[0.25em]">Nepal Market Index</h4>
                      <p className="text-xs text-slate-400 mt-1">Kathmandu & Pokhara Verified Rates</p>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                      <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">Live DUDBC standard</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { item: "OPC Cement (Per Bag)", price: "Rs. 720", change: "+1.2%", trend: "up", detail: "Ambe Cement • Kathmandu Valley" },
                      { item: "Fe500 Reinforcement Steel (Kg)", price: "Rs. 98", change: "-0.5%", trend: "down", detail: "Hama Steel • Kathmandu" },
                      { item: "River Sand (Per Trolley)", price: "Rs. 18,500", change: "0.0%", trend: "stable", detail: "Verified Local Supplier • Pokhara" },
                      { item: "Aggregates 20mm (Per Trolley)", price: "Rs. 14,200", change: "+2.1%", trend: "up", detail: "Siddharthanagar Crusher" },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-white/[0.01] border border-white/[0.04] hover:bg-white/[0.03] hover:border-white/[0.08] transition-all duration-300">
                        <div>
                          <span className="text-xs font-bold text-white block">{row.item}</span>
                          <span className="text-[9px] text-slate-500 block mt-0.5">{row.detail}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black text-white">{row.price}</p>
                          <p className={`text-[9px] font-bold mt-0.5 flex items-center justify-end gap-1 ${row.trend === 'up' ? 'text-emerald-400' : row.trend === 'down' ? 'text-rose-400' : 'text-slate-500'}`}>
                            {row.change !== "0.0%" && (
                              <span className="text-[8px]">{row.trend === 'up' ? '▲' : '▼'}</span>
                            )}
                            {row.change}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Practical Core Features Grid */}
      <section id="features" className="py-28 border-t border-white/[0.05] bg-white/[0.01]">
        <div className="container mx-auto px-6 max-w-7xl text-center space-y-20">

          <div className="space-y-4 max-w-xl mx-auto scroll-reveal opacity-0 translate-y-8 transition-all duration-700 ease-out-expo">
            <h4 className="text-[10px] font-black text-primary uppercase tracking-[0.25em]">Tools To Build Better</h4>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
              A Complete System for <br />
              <span className="bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-transparent italic">Modern Developers.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: "Cost Estimator", desc: "Generate professional cost projections based on plot area, location, and verified local material indexes.", icon: <Calculator size={22} className="text-primary" /> },
              { title: "Verified Professionals", desc: "Browse a specialized marketplace to hire verified Nepalese contractors, civil engineers, and site surveyors.", icon: <HardHat size={22} className="text-primary" /> },
              { title: "Material Marketplace", desc: "Compare and procure structural concrete, reinforcement bars, and bricks directly from regional suppliers.", icon: <Layers size={22} className="text-primary" /> },
              { title: "Live Daily Reports", desc: "On-site mobile interface for supervisors to upload blueprints, file checklists, and site logs dynamically.", icon: <Smartphone size={22} className="text-primary" /> },
              { title: "Phase Timelines", desc: "Track your architectural progress milestone-by-milestone, from legal surveying to interior final handover.", icon: <ClipboardCheck size={22} className="text-primary" /> },
              { title: "Document Safe Vault", desc: "Digitally secure, categorize, and share building permits, surveyor certificates, and supplier invoices.", icon: <ShieldCheck size={22} className="text-primary" /> },
            ].map((feature, i) => (
              <div
                key={feature.title}
                className="p-8 rounded-2xl bg-slate-900/20 border border-white/[0.04] hover:bg-slate-900/50 hover:border-white/[0.08] transition-all duration-300 text-left space-y-6 shadow-md hover:shadow-xl group scroll-reveal opacity-0 translate-y-8 transition-all duration-700 ease-out-expo"
                style={{ transitionDelay: `${i * 75}ms` }}
              >
                <div className="w-12 h-12 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center transition-all duration-300 group-hover:scale-105 group-hover:bg-primary group-hover:text-white group-hover:shadow-lg group-hover:shadow-primary/20">
                  {feature.icon}
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-extrabold text-white tracking-tight">{feature.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed font-medium">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Real Testimonial Focus */}
      <section id="marketplace" className="py-28 relative">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="max-w-2xl mb-16 text-left space-y-3 scroll-reveal opacity-0 translate-y-8 transition-all duration-700 ease-out-expo">
            <p className="text-[10px] font-black text-primary uppercase tracking-[0.25em]">Community Impact</p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
              Trusted by Homeowners and <br />
              <span className="bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-transparent italic">Professionals in Nepal.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[
              { name: "Kushal Sharma", role: "Homeowner, Pokhara", quote: "BuildMate gave us complete transparency. I could track our house construction directly from Pokhara, monitoring every batch of cement delivered without visiting the site daily." },
              { name: "Er. Ramesh Shrestha", role: "Structural Site Consultant", quote: "Auditing on-site inventory is incredibly simplified. The live checklists and photo log uploads are standard tools that my site teams use on every project now." }
            ].map((t, i) => (
              <div
                key={i}
                className="p-8 rounded-2xl bg-slate-900/20 border border-white/[0.04] hover:bg-slate-900/40 hover:border-white/[0.08] text-left flex flex-col justify-between transition-all duration-500 shadow-md hover:shadow-2xl scroll-reveal opacity-0 translate-y-8 transition-all duration-700 ease-out-expo"
                style={{ transitionDelay: `${i * 100}ms` }}
              >
                <p className="text-sm italic text-slate-300 leading-relaxed">"{t.quote}"</p>
                <div className="flex items-center gap-4 mt-8 pt-6 border-t border-white/[0.04]">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-black uppercase text-base border border-primary/10">
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">{t.name}</p>
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* High-End Dynamic CTA Section */}
      <section id="contact" className="py-28 relative">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="relative p-12 sm:p-20 bg-gradient-to-br from-primary/10 via-slate-950/40 to-blue-500/5 border border-primary/20 shadow-2xl rounded-[2.5rem] overflow-hidden scroll-reveal opacity-0 translate-y-8 transition-all duration-700 ease-out-expo">

            <div className="max-w-2xl relative z-10 text-left space-y-8">
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.05]">
                Ready to Build <br />
                Your <span className="bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-transparent italic">Dream Space?</span>
              </h2>

              <p className="text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed">
                Join thousands of homeowners, regional engineers, and material suppliers building Nepal's digital construction workspace.
              </p>

              <div className="flex flex-wrap gap-4 pt-2">
                <button
                  onClick={() => navigate("/register")}
                  className="px-8 py-4 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-black uppercase tracking-[0.2em] shadow-lg shadow-primary/20 flex items-center gap-2 transform hover:scale-102 active:scale-98 transition-all duration-300"
                >
                  Sign Up Now <ArrowRight size={14} className="stroke-[3]" />
                </button>
                <button
                  onClick={() => navigate("/login")}
                  className="px-8 py-4 rounded-xl bg-white/[0.03] border border-white/[0.08] text-white hover:bg-white/[0.08] text-xs font-black uppercase tracking-[0.2em] transition-all duration-300"
                >
                  View Workspace
                </button>
              </div>
            </div>

            {/* Glowing orbs inside CTA card */}
            <div className="absolute right-[-10%] top-[-10%] w-96 h-96 bg-primary/10 blur-[90px] rounded-full pointer-events-none"></div>
            <div className="absolute left-[30%] bottom-[-20%] w-80 h-80 bg-blue-500/5 blur-[80px] rounded-full pointer-events-none"></div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;
