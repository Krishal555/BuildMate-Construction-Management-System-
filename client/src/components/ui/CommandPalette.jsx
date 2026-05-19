import React, { useState, useEffect, useRef, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { useNotifications } from "../../context/NotificationContext";
import { 
  Search, 
  Terminal, 
  FolderPlus, 
  Bot, 
  FileText, 
  Settings, 
  ShieldAlert, 
  Calculator, 
  Sparkles, 
  ArrowRight,
  TrendingUp,
  Store,
  UserPlus
} from "lucide-react";

const CommandPalette = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  // Toggle state listeners
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handleOpenTrigger = () => {
      setIsOpen(true);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("openCommandPalette", handleOpenTrigger);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("openCommandPalette", handleOpenTrigger);
    };
  }, []);

  // Autofocus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Command items configuration based on role
  const getCommands = () => {
    const role = user?.role;
    const base = [
      { id: "dash", title: "Go to Dashboard Overview", section: "Navigation", shortcut: "G D", icon: <Sparkles size={15} className="text-primary" />, action: () => navigate("/dashboard") },
      { id: "proj", title: "View Active Construction Projects", section: "Navigation", shortcut: "G P", icon: <Sparkles size={15} className="text-blue-400" />, action: () => navigate("/dashboard/projects") },
      { id: "ai", title: "Launch AI Copilot Builder Assistant", section: "Nepal Intelligence", shortcut: "A I", icon: <Bot size={15} className="text-violet-400" />, action: () => navigate("/dashboard/ai-assistant") },
      { id: "est", title: "Run Nepal Smart Cost Estimator", section: "Nepal Intelligence", shortcut: "C E", icon: <Calculator size={15} className="text-emerald-400" />, action: () => navigate("/dashboard/estimator") },
      { id: "rates", title: "Browse District Rate Dashboards", section: "Nepal Intelligence", shortcut: "M R", icon: <TrendingUp size={15} className="text-amber-400" />, action: () => navigate("/dashboard/rates") },
      { id: "sett", title: "Open Account & Space Settings", section: "Account", shortcut: "S E", icon: <Settings size={15} className="text-slate-400" />, action: () => navigate("/dashboard/settings") }
    ];

    if (role === "admin") {
      base.unshift(
        { id: "admin-dash", title: "Admin: Platform Control Dashboard", section: "Platform Administration", shortcut: "A D", icon: <Terminal size={15} className="text-rose-500" />, action: () => navigate("/admin/dashboard") },
        { id: "admin-ver", title: "Admin: Professional Verifications Queue", section: "Platform Administration", shortcut: "A V", icon: <ShieldAlert size={15} className="text-rose-500" />, action: () => navigate("/admin/verifications") }
      );
    }

    if (["pm", "contractor", "admin"].includes(role)) {
      base.push(
        { id: "create-proj", title: "Action: Create New Project Workspace", section: "Quick Commands", shortcut: "C N", icon: <FolderPlus size={15} className="text-primary" />, action: () => navigate("/dashboard/projects/create") }
      );
    }

    if (role === "supplier") {
      base.push(
        { id: "supp-cat", title: "Action: Manage Material Catalog Prices", section: "Quick Commands", shortcut: "M C", icon: <Store size={15} className="text-amber-400" />, action: () => navigate("/dashboard/supplier-marketplace") }
      );
    }

    return base;
  };

  const filteredCommands = getCommands().filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase()) ||
    item.section.toLowerCase().includes(query.toLowerCase())
  );

  // Keyboard navigation handles
  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        filteredCommands[selectedIndex].action();
        setIsOpen(false);
      }
    }
  };

  if (!isOpen) return null;

  // Group commands by section
  const sections = {};
  filteredCommands.forEach((cmd) => {
    if (!sections[cmd.section]) {
      sections[cmd.section] = [];
    }
    sections[cmd.section].push(cmd);
  });

  let globalIndexCounter = 0;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-background/60 backdrop-blur-md transition-opacity duration-300"
        style={{ animation: "fade-in 0.2s ease" }}
      />

      {/* Palette Box */}
      <div
        ref={containerRef}
        className="w-full max-w-xl rounded-2xl border border-border bg-card shadow-[0_25px_70px_rgba(0,0,0,0.35)] overflow-hidden z-10 transition-all duration-300 scale-in"
        style={{ animation: "scale-up 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
      >
        {/* Search Input bar */}
        <div className="flex items-center gap-3 px-4 border-b border-border bg-foreground/[0.01]">
          <Search size={18} className="text-foreground-muted" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search workspace..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full py-4 bg-transparent outline-none border-none text-foreground text-sm font-medium placeholder-foreground-muted/60"
          />
          <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-foreground/5 px-1.5 font-mono text-[9px] font-black text-foreground-muted tracking-wide shadow-sm">
            ESC
          </kbd>
        </div>

        {/* Scrollable commands list */}
        <div className="max-h-[340px] overflow-y-auto p-2">
          {filteredCommands.length > 0 ? (
            Object.entries(sections).map(([sectionName, items]) => (
              <div key={sectionName} className="mb-2 last:mb-0">
                <h4 className="px-3 py-1.5 text-[9px] font-black uppercase tracking-wider text-primary">
                  {sectionName}
                </h4>
                <div className="space-y-0.5 mt-1">
                  {items.map((item) => {
                    const currentIndex = globalIndexCounter++;
                    const isSelected = currentIndex === selectedIndex;
                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() => setSelectedIndex(currentIndex)}
                        onClick={() => {
                          item.action();
                          setIsOpen(false);
                        }}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200 select-none ${
                          isSelected 
                            ? "bg-primary/10 text-primary border-l-2 border-primary" 
                            : "hover:bg-foreground/5 text-foreground-muted hover:text-foreground"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected ? "bg-primary/15 text-primary" : "bg-foreground/5"
                          }`}>
                            {item.icon}
                          </div>
                          <span className={`text-xs font-bold truncate ${
                            isSelected ? "text-primary" : "text-foreground"
                          }`}>
                            {item.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {isSelected && (
                            <span className="text-[10px] font-black uppercase tracking-wider text-primary animate-pulse flex items-center gap-1">
                              Run Action <ArrowRight size={10} />
                            </span>
                          )}
                          <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-0.5 rounded border border-border/80 bg-foreground/5 px-1.5 font-mono text-[9px] font-black text-foreground-muted tracking-widest shadow-sm">
                            {item.shortcut}
                          </kbd>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-10 px-4 gap-2">
              <div className="w-9 h-9 rounded-full bg-foreground/5 flex items-center justify-center text-foreground-muted">
                <Terminal size={16} />
              </div>
              <p className="text-xs font-bold text-foreground">No matches found for "{query}"</p>
              <p className="text-[10px] text-foreground-muted text-center max-w-xs leading-normal">
                Search names of district estimator tools, dashboards, settings, or verification rooms.
              </p>
            </div>
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="p-3 bg-foreground/[0.01] border-t border-border flex items-center justify-between text-[9px] text-foreground-muted font-bold tracking-wide select-none">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1 border border-border/80 rounded bg-foreground/5 font-mono text-[9px] shadow-sm">↓↑</kbd> Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 border border-border/80 rounded bg-foreground/5 font-mono text-[9px] shadow-sm">Enter</kbd> Select
            </span>
          </div>
          <div>
            <span>Linear Spotlight Platform Command Palette</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
