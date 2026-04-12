import { FaTwitter, FaLinkedin, FaFacebook, FaInstagram } from "react-icons/fa";
import { useLocation } from "react-router-dom";

const Footer = () => {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith("/dashboard");

  return (
    <footer className="bg-background border-t border-border pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
        {/* About Section */}
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="text-white font-bold text-sm">BM</span>
            </div>
            <span className="text-2xl font-bold text-foreground tracking-tight">BuildMate</span>
          </div>
          <p className="text-foreground-muted text-sm leading-relaxed max-w-sm">
            Revolutionizing construction management with a focus on efficiency,
            transparency, and real-time collaboration.
          </p>
        </div>

        {/* Social Media */}
        <div className="space-y-6">
          {/* <h3 className="text-sm font-bold uppercase tracking-widest text-primary">Connect</h3> */}
          <div className="flex gap-4 md:justify-end">
            {[
              { icon: <FaTwitter />, label: "Twitter" },
              { icon: <FaLinkedin />, label: "LinkedIn" },
              { icon: <FaFacebook />, label: "Facebook" },
              { icon: <FaInstagram />, label: "Instagram" }
            ].map((social, idx) => (
              <a
                key={idx}
                href="#"
                className="w-10 h-10 rounded-xl bg-foreground/5 border border-border flex items-center justify-center text-foreground-muted hover:bg-primary hover:text-white hover:border-primary transition-all shadow-inner"
                aria-label={social.label}
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pt-10 border-t border-border flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex flex-col gap-1">
          <p className="text-foreground-muted text-xs font-bold uppercase tracking-widest">
            &copy; 2025 BuildMate. Modernizing Construction.
          </p>
          {isDashboard && (
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50"></div>
              <span className="text-[10px] font-bold text-foreground-muted uppercase tracking-[0.2em]">All Systems Operational</span>
            </div>
          )}
        </div>
        <div className="flex gap-8">
          <a href="#privacy" className="text-foreground-muted opacity-60 hover:text-primary transition-colors text-xs font-bold uppercase tracking-widest">Privacy Policy</a>
          <a href="#terms" className="text-foreground-muted opacity-60 hover:text-primary transition-colors text-xs font-bold uppercase tracking-widest">Terms of Service</a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
