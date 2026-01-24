import { FaTwitter, FaLinkedin, FaFacebook, FaInstagram } from "react-icons/fa";

const Footer = () => {
  return (
    <footer className="bg-background border-t border-white/5 pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-12 mb-16">
        {/* About Section */}
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="text-white font-bold text-sm">BM</span>
            </div>
            <span className="text-2xl font-bold text-white tracking-tight">BuildMate</span>
          </div>
          <p className="text-gray-500 text-sm leading-relaxed max-w-sm">
            Revolutionizing construction management with a focus on efficiency,
            transparency, and real-time collaboration.
          </p>
        </div>

        {/* Quick Links */}
        <div className="space-y-6">
          <h3 className="text-sm font-bold uppercase tracking-widest text-primary">Navigation</h3>
          <ul className="space-y-3">
            <li><a href="#home" className="text-gray-400 hover:text-white transition-colors text-sm font-medium">Home</a></li>
            <li><a href="#features" className="text-gray-400 hover:text-white transition-colors text-sm font-medium">Features</a></li>
            <li><a href="#testimonials" className="text-gray-400 hover:text-white transition-colors text-sm font-medium">Testimonials</a></li>
            <li><a href="#contact" className="text-gray-400 hover:text-white transition-colors text-sm font-medium">Contact</a></li>
          </ul>
        </div>

        {/* Social Media */}
        <div className="space-y-6">
          <h3 className="text-sm font-bold uppercase tracking-widest text-primary">Connect</h3>
          <div className="flex gap-4">
            {[
              { icon: <FaTwitter />, label: "Twitter" },
              { icon: <FaLinkedin />, label: "LinkedIn" },
              { icon: <FaFacebook />, label: "Facebook" },
              { icon: <FaInstagram />, label: "Instagram" }
            ].map((social, idx) => (
              <a
                key={idx}
                href="#"
                className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:bg-primary hover:text-white hover:border-primary transition-all shadow-inner"
                aria-label={social.label}
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
        <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">
          &copy; 2025 BuildMate. Modernizing Construction.
        </p>
        <div className="flex gap-8">
          <a href="#privacy" className="text-gray-600 hover:text-primary transition-colors text-xs font-bold uppercase tracking-widest">Privacy Policy</a>
          <a href="#terms" className="text-gray-600 hover:text-primary transition-colors text-xs font-bold uppercase tracking-widest">Terms of Service</a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
