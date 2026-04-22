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
  Smartphone
} from "lucide-react";


const LandingPage = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState([
    { title: "Managed Projects", value: "250+", icon: <Building2 />, color: "bg-blue-500" },
    { title: "Verified Partners", value: "1,200+", icon: <Users />, color: "bg-emerald-500" },
    { title: "Sites in Nepal", value: "45+", icon: <MapPin />, color: "bg-orange-500" },
    { title: "Active Inventory", value: "8,500+", icon: <BarChart3 />, color: "bg-purple-500" }
  ]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch("/api/stats/summary");
        const data = await res.json();
        if (data.success) {
          setStats([
            { title: "Managed Projects", value: data.data.projects + "+", icon: <Building2 />, color: "bg-blue-500" },
            { title: "Verified Partners", value: data.data.partners + "+", icon: <Users />, color: "bg-emerald-500" },
            { title: "Active Sites", value: data.data.sites + "+", icon: <MapPin />, color: "bg-orange-500" },
            { title: "Material Types", value: data.data.materials + "+", icon: <BarChart3 />, color: "bg-purple-500" }
          ]);
        }
      } catch (err) {
        console.error("Stats fetch failed");
      }
    };
    fetchStats();

    // Scroll trigger for animations
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('active');
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-background selection:bg-primary/30 selection:text-primary">
      <LandingNavbar />

      {/* Hero Section - Real Construction Focus */}
      <section id="home" className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="container mx-auto px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary mb-8 animate-fade-up">
            <ClipboardCheck size={16} />
            <span className="text-xs font-black uppercase tracking-widest">Nepal's Reliable Construction Hub</span>
          </div>
          
          <h1 className="text-5xl lg:text-8xl font-black text-foreground mb-8 tracking-tighter leading-[0.85] animate-fade-up">
            Manage Your Site <br/><span className="text-primary italic">Without the Stress.</span>
          </h1>
          
          <p className="text-lg lg:text-xl text-foreground-muted mb-12 max-w-2xl mx-auto leading-relaxed animate-fade-up-slow opacity-80">
            BuildMate brings transparency to Nepal's construction sites. Track material costs, monitor daily progress, and connect with verified professionals in one professional dashboard.
          </p>

          <div className="flex flex-wrap justify-center gap-6 animate-fade-up-slow">
            <button 
              onClick={() => navigate("/register")}
              className="btn btn-primary px-10 py-5 rounded-2xl text-sm font-black uppercase tracking-[0.2em] shadow-2xl shadow-primary/20 flex items-center gap-3 transition-all hover:scale-105 active:scale-95"
            >
              Get Started <ArrowRight size={18} />
            </button>
            <button 
              onClick={() => navigate("/login")}
              className="px-10 py-5 rounded-2xl bg-foreground/5 border border-border text-foreground font-black text-sm uppercase tracking-[0.2em] hover:bg-foreground/10 transition-all font-inter"
            >
              Sign In
            </button>
          </div>
        </div>

        {/* Abstract Architectural BG */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 pointer-events-none opacity-40">
            <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/20 blur-[150px] rounded-full animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-blue-500/10 blur-[150px] rounded-full"></div>
        </div>
      </section>

      {/* Real Stats Section */}
      <section className="py-20 border-y border-border/50 bg-foreground/[0.02]">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
              <div 
                key={stat.title} 
                className="card p-8 bg-card/50 backdrop-blur-md border border-border transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl reveal-on-scroll" 
                style={{ transitionDelay: `${i * 100}ms` }}
              >
                <div className={`w-12 h-12 ${stat.color}/10 rounded-2xl flex items-center justify-center ${stat.color.replace('bg-', 'text-')} mb-6 border ${stat.color.replace('bg-', 'border-')}/20`}>
                  {stat.icon}
                </div>
                <h3 className="text-4xl font-black text-foreground mb-1 tracking-tighter">{stat.value}</h3>
                <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest opacity-60">{stat.title}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why BuildMate - Practical Problems Solved */}
      <section className="py-32">
        <div className="container mx-auto px-6">
          <div className="flex flex-col lg:flex-row items-center gap-20">
            <div className="lg:w-1/2 reveal-on-scroll">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 mb-6 font-black text-[10px] uppercase tracking-widest">
                <ShieldCheck size={12} />
                Transparency Guaranteed
              </div>
              <h2 className="text-4xl lg:text-6xl font-black text-foreground mb-8 tracking-tighter leading-tight">
                No More Estimates by <span className="text-primary italic">Guesswork.</span>
              </h2>
              <div className="space-y-8">
                {[
                  { title: "Real-time Material Tracking", desc: "Access current market rates for cement, steel, and bricks from verified local suppliers." },
                  { title: "Daily Site Reporting", desc: "Get daily photo updates and progress summaries from your site engineer directly on your phone." },
                  { title: "Strict Cost Control", desc: "Our system monitors every expense against your budget, preventing overspending on resources." }
                ].map((item, i) => (
                  <div key={i} className="flex gap-6 group">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
                      <CheckCircle size={20} />
                    </div>
                    <div>
                      <h4 className="text-lg font-extrabold text-foreground mb-1">{item.title}</h4>
                      <p className="text-sm text-foreground-muted leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:w-1/2 reveal-on-scroll">
                <div className="relative group">
                    <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full -z-10 opacity-30 group-hover:opacity-100 transition-opacity duration-1000"></div>
                    
                    {/* Data Visualization Mockup instead of Photo */}
                    <div className="rounded-[3rem] bg-[#020617] p-8 sm:p-12 border border-border shadow-2xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 blur-[60px] rounded-full"></div>
                        
                        <div className="relative z-10 space-y-6">
                            <div className="flex items-center justify-between border-b border-border/50 pb-4">
                                <h4 className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">Verified Rates / Kathmandu</h4>
                                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                            </div>
                            
                            {[
                                { item: "OPC Cement (Bag)", price: "Rs. 720", change: "+1.2%", trend: "up" },
                                { item: "Fe500 Steel (Kg)", price: "Rs. 98", change: "-0.5%", trend: "down" },
                                { item: "River Sand (Trolley)", price: "Rs. 18,500", change: "0.0%", trend: "stable" },
                            ].map((row, i) => (
                                <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-foreground/[0.03] border border-border/40 hover:bg-foreground/5 transition-all">
                                    <span className="text-xs font-bold text-foreground opacity-80">{row.item}</span>
                                    <div className="text-right">
                                        <p className="text-sm font-black text-foreground">{row.price}</p>
                                        <p className={`text-[8px] font-black uppercase tracking-widest ${row.trend === 'up' ? 'text-emerald-500' : 'text-primary/70'}`}>{row.change}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Architectural Blueprint Element */}
                        <div className="mt-8 border-t border-border/50 pt-8 opacity-20">
                            <div className="grid grid-cols-6 gap-2 h-20">
                                {[...Array(24)].map((_, idx) => (
                                    <div key={idx} className="border border-border/40 rounded-sm"></div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="absolute -bottom-10 -left-10 card p-6 bg-card/80 backdrop-blur-3xl border border-primary/30 shadow-2xl animate-fade-up z-20">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500 font-black text-xs border border-emerald-500/20 shadow-xl">LIVE</div>
                            <div>
                                <p className="text-[10px] font-black uppercase text-foreground-muted tracking-widest leading-none mb-1">Status</p>
                                <p className="text-sm font-bold text-foreground">DUDBC Standards Active</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
          </div>
        </div>
      </section>

      {/* Practical Core Features */}
      <section id="features" className="py-32 bg-foreground/[0.03]">
        <div className="container mx-auto px-6 text-center">
            <h2 className="text-4xl lg:text-6xl font-black text-foreground mb-20 tracking-tighter">Tools to Build <span className="text-primary italic">Better.</span></h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {[
              { title: "Cost Estimator", desc: "Generate professional budget projections based on plot area and current Nepal market rates.", icon: <Calculator size={40} />, delay: "100ms" },
              { title: "Hire Professionals", desc: "Browse our marketplace for verified contractors, engineers, and site supervisors.", icon: <HardHat size={40} />, delay: "200ms" },
              { title: "Material Marketplace", desc: "Compare prices and order materials directly from trusted suppliers in your city.", icon: <Layers size={40} />, delay: "300ms" },
              { title: "Live Reporting", desc: "Mobile-ready dashboard for site engineers to upload reports and blueprints on the go.", icon: <Smartphone size={40} />, delay: "400ms" },
              { title: "Project Milestones", desc: "Simple visual timelines to track your construction phase-by-phase (Survey to Handover).", icon: <ClipboardCheck size={40} />, delay: "500ms" },
              { title: "Document Vault", desc: "Organize and secure all your permits, legal papers, and receipts in one digital location.", icon: <ShieldCheck size={40} />, delay: "600ms" },
            ].map((feature, i) => (
              <div key={feature.title} className="card p-10 group bg-card transition-all duration-700 hover:-translate-y-2 hover:shadow-2xl reveal-on-scroll" style={{ transitionDelay: feature.delay }}>
                <div className="w-16 h-16 rounded-2xl bg-foreground/5 flex items-center justify-center text-primary mb-8 group-hover:scale-110 group-hover:bg-primary group-hover:text-white transition-all duration-500 shadow-xl shadow-transparent group-hover:shadow-primary/20">
                  {feature.icon}
                </div>
                <h3 className="text-2xl font-black text-foreground mb-4 tracking-tight">{feature.title}</h3>
                <p className="text-sm text-foreground-muted leading-relaxed opacity-80">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Real Testimonial Focus */}
      <section id="marketplace" className="py-32 overflow-hidden">
        <div className="container mx-auto px-6">
            <div className="max-w-3xl mb-20 reveal-on-scroll text-left">
                <p className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-4">Community Impact</p>
                <h2 className="text-4xl lg:text-6xl font-black text-foreground tracking-tighter">Helping families across <span className="text-primary italic">Nepal.</span></h2>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              {[
                { name: "Kushal Sharma", role: "Homeowner, Pokhara", quote: "BuildMate gave me peace of mind. I could track my house construction from Kathmandu, overseeing every bag of cement delivered." },
                { name: "Er. Ramesh Shrestha", role: "Site Consultant", quote: "Managing multiple client sites became effortless. The reporting and photo log system is a game-changer for engineers." }
              ].map((t, idx) => (
                <div
                  key={idx}
                  className="card p-10 bg-card/60 backdrop-blur-xl border border-border transition-all duration-700 hover:-translate-y-2 hover:shadow-2xl reveal-on-scroll"
                  style={{ transitionDelay: `${idx * 150}ms` }}
                >
                  <p className="text-xl italic text-foreground/80 mb-8 font-medium">"{t.quote}"</p>
                  <div className="flex items-center gap-5">
                    <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-black uppercase text-xl">{t.name[0]}</div>
                    <div className="text-left">
                      <p className="font-bold text-foreground">{t.name}</p>
                      <p className="text-xs text-foreground-muted uppercase tracking-widest">{t.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
        </div>
      </section>

      {/* Practical CTA */}
      <section id="contact" className="py-32 relative">
        <div className="container mx-auto px-6">
            <div className="card p-16 sm:p-24 bg-gradient-to-br from-primary/10 via-card to-accent/10 border border-primary/20 shadow-2xl rounded-[3rem] relative overflow-hidden reveal-on-scroll">
                <div className="max-w-2xl relative z-10 text-left">
                    <h2 className="text-5xl lg:text-7xl font-black text-foreground mb-8 tracking-tighter leading-[0.9]">Ready to Build <br/>Your <span className="text-primary italic">Dream?</span></h2>
                    <p className="text-lg text-foreground-muted mb-12 opacity-80">Join homeowners and professionals professionalizing Nepal's construction industry.</p>
                    <div className="flex flex-wrap gap-6">
                        <button 
                          onClick={() => navigate("/register")}
                          className="btn btn-primary px-10 py-5 rounded-2xl text-xs font-black uppercase tracking-[0.2em] shadow-2xl flex items-center gap-3 transition-all hover:scale-105"
                        >
                            Sign Up Now <ArrowRight size={18} />
                        </button>
                        <button 
                            className="px-10 py-5 rounded-2xl bg-foreground/5 border border-border text-foreground font-black text-xs uppercase tracking-[0.2em] flex items-center gap-3 hover:bg-foreground/10 transition-all"
                        >
                             View Pricing
                        </button>
                    </div>
                </div>
                
                {/* Visual Flair */}
                <div className="absolute top-0 right-0 w-1/2 h-full -z-10 pointer-events-none opacity-20">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/30 blur-[120px] rounded-full"></div>
                </div>
            </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;
