import React, { useState, useEffect } from "react";
import { useToast } from "../../context/ToastContext.jsx";
import { Settings, Save, Mail, Lock, Building2, Zap } from "lucide-react";
import * as adminService from "../../services/adminService.js";

const Section = ({ icon: Icon, title, description, children }) => (
  <div className="card p-6 space-y-5">
    <div className="flex items-start gap-3 pb-4 border-b border-border">
      <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
        <Icon size={16} className="text-primary" />
      </div>
      <div>
        <p className="text-foreground font-black">{title}</p>
        <p className="text-foreground-muted text-xs mt-0.5">{description}</p>
      </div>
    </div>
    {children}
  </div>
);

const Field = ({ label, ...props }) => (
  <div>
    <label className="data-label mb-1.5 block">{label}</label>
    <input {...props} className="w-full px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors" />
  </div>
);

const SystemSettings = () => {
  const { addToast } = useToast();
  const token = localStorage.getItem("token");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    siteName: "BuildMate", siteUrl: "", maintenanceMode: false, maxFileSize: 50,
    smtpHost: "", smtpPort: 587, smtpUser: "", smtpFrom: "", smtpSecure: false,
    brandPrimary: "#f97316", brandLogo: "", companyName: "", companyEmail: "", companyPhone: "",
  });

  useEffect(() => { fetchSettings(); }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await adminService.getSystemSettings(token);
      if (res.settings) setSettings(prev => ({ ...prev, ...res.settings }));
    } catch { /* settings may not exist yet */ }
    finally { setLoading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await adminService.updateSystemSettings(token, settings);
      addToast("Settings saved successfully", "success");
    } catch { addToast("Failed to save settings", "error"); }
    finally { setSaving(false); }
  };

  const set = (key, val) => setSettings(prev => ({ ...prev, [key]: val }));

  if (loading) return (
    <div className="p-6 max-w-4xl mx-auto space-y-6 animate-fade-in">
      {[...Array(3)].map((_, i) => <div key={i} className="card p-6 animate-pulse"><div className="h-5 bg-foreground/10 rounded w-1/3 mb-4" /><div className="space-y-3">{[...Array(3)].map((__, j) => <div key={j} className="h-10 bg-foreground/10 rounded" />)}</div></div>)}
    </div>
  );

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div>
        <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Settings size={12} /> System Settings</p>
        <h1 className="text-3xl font-black text-foreground">Platform Configuration</h1>
        <p className="text-foreground-muted mt-1 text-sm">Configure global platform settings, email, and branding</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* General */}
        <Section icon={Zap} title="General Settings" description="Core platform configuration and behaviour">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Site Name" value={settings.siteName} onChange={e => set("siteName", e.target.value)} placeholder="BuildMate" />
            <Field label="Site URL" value={settings.siteUrl} onChange={e => set("siteUrl", e.target.value)} placeholder="https://buildmate.com" />
            <Field label="Max File Size (MB)" type="number" value={settings.maxFileSize} onChange={e => set("maxFileSize", e.target.value)} />
            <div className="flex items-center gap-3 pt-6">
              <label className="relative flex items-center cursor-pointer">
                <input type="checkbox" checked={settings.maintenanceMode} onChange={e => set("maintenanceMode", e.target.checked)} className="sr-only peer" />
                <div className="w-11 h-6 bg-foreground/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                <span className="ml-3 text-sm font-semibold text-foreground">Maintenance Mode</span>
              </label>
            </div>
          </div>
        </Section>

        {/* Company */}
        <Section icon={Building2} title="Company Information" description="Your organization details shown across the platform">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Company Name" value={settings.companyName} onChange={e => set("companyName", e.target.value)} placeholder="Your Company Ltd." />
            <Field label="Company Email" type="email" value={settings.companyEmail} onChange={e => set("companyEmail", e.target.value)} placeholder="contact@company.com" />
            <Field label="Phone Number" value={settings.companyPhone} onChange={e => set("companyPhone", e.target.value)} placeholder="+977 ..." />
          </div>
        </Section>

        {/* SMTP */}
        <Section icon={Mail} title="SMTP / Email Settings" description="Configure outgoing email delivery for platform notifications">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="SMTP Host" value={settings.smtpHost} onChange={e => set("smtpHost", e.target.value)} placeholder="smtp.gmail.com" />
            <Field label="SMTP Port" type="number" value={settings.smtpPort} onChange={e => set("smtpPort", e.target.value)} placeholder="587" />
            <Field label="SMTP Username" value={settings.smtpUser} onChange={e => set("smtpUser", e.target.value)} placeholder="user@gmail.com" />
            <Field label="From Address" value={settings.smtpFrom} onChange={e => set("smtpFrom", e.target.value)} placeholder="noreply@buildmate.com" />
          </div>
        </Section>

        {/* Branding */}
        <Section icon={Lock} title="Branding" description="Customize the platform's visual identity">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="data-label mb-1.5 block">Brand Color</label>
              <div className="flex items-center gap-3">
                <input type="color" value={settings.brandPrimary} onChange={e => set("brandPrimary", e.target.value)} className="w-12 h-12 rounded-xl border border-border cursor-pointer bg-transparent" />
                <span className="text-foreground font-mono text-sm">{settings.brandPrimary}</span>
              </div>
            </div>
            <Field label="Logo URL" value={settings.brandLogo} onChange={e => set("brandLogo", e.target.value)} placeholder="https://..." />
          </div>
        </Section>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn btn-primary flex items-center gap-2 px-8 disabled:opacity-50">
            <Save size={15} /> {saving ? "Saving..." : "Save All Settings"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SystemSettings;
