import React, { useState, useEffect, useContext } from "react";
import {
    FaUser,
    FaBell,
    FaShieldAlt,
    FaUniversalAccess,
    FaSave,
    FaMoon,
    FaSun,
    FaAdjust,
    FaLock,
    FaEnvelope,
    FaPhone,
    FaCamera
} from "react-icons/fa";
import { updateProfile, getProfile, updatePassword } from "../../services/authService";
import { AccessibilityContext } from "../../context/AccessibilityContext";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import { AuthContext } from "../../context/AuthContext.jsx";

const Settings = () => {
    const { user, setUser } = useContext(AuthContext);
    const [token] = useState(localStorage.getItem("token"));
    const [loading, setLoading] = useState(false); // AuthContext already has user, so we might not need this loading for initial mount if we have user
    const [saving, setSaving] = useState(false);
    const [notification, setNotification] = useState({ message: "", type: "" });
    const [activeSection, setActiveSection] = useState("profile");

    const { settings, updateSettings } = useContext(AccessibilityContext);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        company: "",
        phoneNumber: "",
        countryCode: "+977",
        profilePicture: "",
        licenseNumber: ""
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const [notificationSettings, setNotificationSettings] = useState({
        emailAlerts: true,
        orderUpdates: true,
        marketing: false,
        securityAlerts: true,
    });

    useEffect(() => {
        if (user) {
            setFormData({
                name: user.name || "",
                email: user.email || "",
                company: user.company || "",
                phoneNumber: user.phoneNumber || user.phone || "",
                countryCode: user.countryCode || "+977",
                profilePicture: user.profilePicture || "",
                licenseNumber: user.licenseNumber || ""
            });
            if (user.notificationSettings) {
                setNotificationSettings(user.notificationSettings);
            }
        }
    }, [user]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                setNotification({ message: "Image must be under 2MB", type: "error" });
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({ ...prev, profilePicture: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await updateProfile(token, formData);
            if (res.success) {
                setNotification({ message: "Profile updated successfully", type: "success" });
                setUser(res.user);
                // Update local storage user data
                localStorage.setItem("user", JSON.stringify(res.user));
            } else {
                setNotification({ message: res.message, type: "error" });
            }
        } catch (err) {
            setNotification({ message: "Update failed", type: "error" });
        } finally {
            setSaving(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setNotification({ message: "Passwords do not match", type: "error" });
            return;
        }
        setSaving(true);
        try {
            const res = await updatePassword(token, passwordData.currentPassword, passwordData.newPassword);
            if (res.success) {
                setNotification({ message: "Password updated successfully", type: "success" });
                setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
            } else {
                setNotification({ message: res.message, type: "error" });
            }
        } catch (err) {
            setNotification({ message: "Update failed", type: "error" });
        } finally {
            setSaving(false);
        }
    };

    const handleNotificationSubmit = async () => {
        setSaving(true);
        try {
            const res = await updateProfile(token, { notificationSettings });
            if (res.success) {
                setNotification({ message: "Notification preferences saved", type: "success" });
                setUser(res.user);
                localStorage.setItem("user", JSON.stringify(res.user));
            } else {
                setNotification({ message: res.message, type: "error" });
            }
        } catch (err) {
            setNotification({ message: "Update failed", type: "error" });
        } finally {
            setSaving(false);
        }
    };

    const handleAccessibilitySubmit = async () => {
        setSaving(true);
        try {
            const res = await updateProfile(token, { accessibilitySettings: settings });
            if (res.success) {
                setNotification({ message: "Accessibility preferences synced to cloud", type: "success" });
                setUser(res.user);
                localStorage.setItem("user", JSON.stringify(res.user));
            } else {
                setNotification({ message: res.message, type: "error" });
            }
        } catch (err) {
            setNotification({ message: "Sync failed", type: "error" });
        } finally {
            setSaving(false);
        }
    };

    const toggleNotification = (key) => {
        setNotificationSettings(prev => ({ ...prev, [key]: !prev[key] }));
    };

    if (loading) return <Loading message="Syncing Preferences..." />;

    return (
        <div className="min-h-screen bg-background text-foreground animate-fade-in font-sans p-4 md:p-10">
            <div className="max-w-5xl mx-auto">
                <header className="mb-12">
                    <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-2 uppercase text-foreground">Settings</h1>
                    <p className="text-foreground-muted font-medium italic">Manage your profile, security and workspace preferences</p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    {/* Navigation Sidebar */}
                    <div className="lg:col-span-1 space-y-2">
                        {[
                            { id: "profile", label: "Profile Settings", icon: <FaUser /> },
                            { id: "accessibility", label: "Accessibility", icon: <FaUniversalAccess /> },
                            { id: "privacy", label: "Privacy & Security", icon: <FaShieldAlt /> },
                            { id: "notifications", label: "Notifications", icon: <FaBell /> },
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveSection(tab.id)}
                                className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl font-bold transition-all border ${activeSection === tab.id ? 'bg-primary/10 text-primary border-primary/20 shadow-lg' : 'text-foreground-muted border-transparent hover:bg-overlay hover:text-foreground'}`}
                            >
                                <span className={activeSection === tab.id ? "text-primary scale-110 transition-transform" : ""}>
                                    {tab.icon}
                                </span>
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Settings Panels */}
                    <div className="lg:col-span-2 space-y-10 animate-slide-up text-foreground">

                        {activeSection === 'profile' && (
                            <section className="card p-8 bg-card border-border space-y-8">
                                <div className="flex items-center gap-4 border-b border-border pb-6">
                                    <div className="w-16 h-16 rounded-3xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                        <FaUser size={28} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black uppercase tracking-tight text-foreground">Public Profile</h2>
                                        <p className="text-xs text-foreground-muted italic uppercase font-bold tracking-widest mt-1">Marketplace visibility settings</p>
                                    </div>
                                </div>

                                <form onSubmit={handleProfileSubmit} className="space-y-8">
                                    {/* Profile Image Section */}
                                    <div className="flex flex-col md:flex-row items-center gap-8 bg-overlay p-6 rounded-3xl border border-border">
                                        <div className="relative group">
                                            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-primary/20 shadow-xl bg-background flex items-center justify-center">
                                                {formData.profilePicture ? (
                                                    <img src={formData.profilePicture} alt="Profile" className="w-full h-full object-cover" />
                                                ) : (
                                                    <FaUser className="text-foreground-muted text-5xl" />
                                                )}
                                            </div>
                                            <label className="absolute bottom-0 right-0 w-10 h-10 bg-primary text-foreground rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:scale-110 transition-transform">
                                                <FaCamera size={18} />
                                                <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                                            </label>
                                        </div>
                                        <div className="text-center md:text-left">
                                            <h3 className="font-black uppercase tracking-tight text-foreground">Profile Avatar</h3>
                                            <p className="text-xs text-foreground-muted uppercase font-black tracking-widest mt-1">PNG or JPG, Max 2MB</p>
                                            <button
                                                type="button"
                                                onClick={() => setFormData({ ...formData, profilePicture: "" })}
                                                className="text-[10px] font-black uppercase tracking-widest text-rose-500 mt-4 hover:underline"
                                            >
                                                Remove Current
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest ml-1">Full Name</label>
                                            <div className="relative">
                                                <FaUser className="absolute left-5 top-1/2 -translate-y-1/2 text-primary/40" />
                                                <input
                                                    type="text"
                                                    value={formData.name}
                                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                    className="w-full pl-14 pr-5 py-4 bg-overlay border border-border rounded-2xl outline-none focus:border-primary transition-all font-bold text-foreground"
                                                    placeholder="Your Name"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest ml-1">Contact Number</label>
                                            <div className="flex gap-4">
                                                <select
                                                    value={formData.countryCode}
                                                    onChange={(e) => setFormData({ ...formData, countryCode: e.target.value })}
                                                    className="select-compact w-28 px-4 py-4 bg-overlay border border-border rounded-2xl outline-none focus:border-primary transition-all font-bold text-foreground text-xs"
                                                >
                                                    <option value="+977" className="bg-background">+977 (NP)</option>
                                                    <option value="+1" className="bg-background">+1 (US)</option>
                                                    <option value="+91" className="bg-background">+91 (IN)</option>
                                                    <option value="+44" className="bg-background">+44 (UK)</option>
                                                </select>
                                                <div className="relative flex-1">
                                                    <FaPhone className="absolute left-5 top-1/2 -translate-y-1/2 text-primary/40" />
                                                    <input
                                                        type="text"
                                                        value={formData.phoneNumber}
                                                        onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                                                        className="w-full pl-14 pr-5 py-4 bg-overlay border border-border rounded-2xl outline-none focus:border-primary transition-all font-bold text-foreground"
                                                        placeholder="98XXXXXXXX"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest ml-1">Email Identifier</label>
                                            <div className="relative">
                                                <FaEnvelope className="absolute left-5 top-1/2 -translate-y-1/2 text-primary/40" />
                                                <input
                                                    type="email"
                                                    value={formData.email}
                                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                    className="w-full pl-14 pr-5 py-4 bg-overlay border border-border rounded-2xl outline-none focus:border-primary transition-all font-bold text-foreground"
                                                    placeholder="name@buildmate.com"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest ml-1">Associated Entity</label>
                                            <input
                                                type="text"
                                                value={formData.company}
                                                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                                                className="w-full px-5 py-4 bg-overlay border border-border rounded-2xl outline-none focus:border-primary transition-all font-bold text-foreground"
                                                placeholder="Construction Ltd."
                                            />
                                        </div>
                                        {(user.role === "supplier" || user.role === "engineer") && (
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest ml-1">
                                                    {user.role === "supplier" ? "PAN Identification" : "Professional License ID"}
                                                </label>
                                                <input
                                                    type="text"
                                                    value={formData.licenseNumber}
                                                    onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                                                    className="w-full px-5 py-4 bg-overlay border border-border rounded-2xl outline-none focus:border-primary transition-all font-bold text-foreground"
                                                    placeholder="Credential Identifier"
                                                />
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="btn btn-primary px-10 py-4 font-black uppercase tracking-widest text-[10px] flex items-center gap-2 shadow-xl shadow-primary/20 hover:scale-105 transition-transform"
                                    >
                                        <FaSave /> {saving ? "Syncing..." : "Commit Changes"}
                                    </button>
                                </form>
                            </section>
                        )}

                        {activeSection === 'accessibility' && (
                            <section className="card p-8 bg-card border-border space-y-8">
                                <div className="flex items-center gap-4 border-b border-border pb-6">
                                    <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20 shadow-inner">
                                        <FaUniversalAccess size={28} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black uppercase tracking-tight text-foreground">Accessibility</h2>
                                        <p className="text-xs text-foreground-muted italic uppercase font-bold tracking-widest mt-1">Interface core customization</p>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div className="flex items-center justify-between p-6 bg-overlay rounded-2xl border border-border hover:border-primary/20 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-xl bg-background border border-border flex items-center justify-center text-primary shadow-lg">
                                                {settings.darkMode ? <FaMoon size={20} /> : <FaSun size={20} />}
                                            </div>
                                            <div>
                                                <p className="font-black text-sm uppercase tracking-tight text-foreground">Interface Theme</p>
                                                <p className="text-[10px] text-foreground-muted uppercase font-black tracking-widest">{settings.darkMode ? "Dark Mode Active" : "Light Mode Active"}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => updateSettings({ darkMode: !settings.darkMode })}
                                            className={`w-14 h-7 rounded-full relative p-1 transition-all ${settings.darkMode ? 'bg-primary shadow-lg shadow-primary/20' : 'bg-foreground/20'}`}
                                        >
                                            <div className={`w-5 h-5 bg-white rounded-full transition-all transform ${settings.darkMode ? 'translate-x-7' : 'translate-x-0'}`}></div>
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between p-6 bg-overlay rounded-2xl border border-border hover:border-emerald-500/20 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-xl bg-background border border-border flex items-center justify-center text-emerald-500 shadow-lg"><FaAdjust size={20} /></div>
                                            <div>
                                                <p className="font-black text-sm uppercase tracking-tight text-foreground">High Contrast</p>
                                                <p className="text-[10px] text-foreground-muted uppercase font-black tracking-widest">Enhanced readability</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => updateSettings({ highContrast: !settings.highContrast })}
                                            className={`w-14 h-7 rounded-full relative p-1 transition-all ${settings.highContrast ? 'bg-primary shadow-lg shadow-primary/20' : 'bg-foreground/20'}`}
                                        >
                                            <div className={`w-5 h-5 bg-white rounded-full transition-all transform ${settings.highContrast ? 'translate-x-7' : 'translate-x-0'}`}></div>
                                        </button>
                                    </div>

                                    <div className="space-y-4">
                                        <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest ml-1">Universal Font Scaling</label>
                                        <div className="flex gap-4">
                                            {["Small", "Medium", "Large"].map(size => (
                                                <button
                                                    key={size}
                                                    onClick={() => updateSettings({ fontSize: size.toLowerCase() })}
                                                    className={`flex-1 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all border ${settings.fontSize === size.toLowerCase() ? 'bg-primary text-foreground border-primary shadow-xl shadow-primary/20 scale-105' : 'bg-overlay text-foreground-muted border-border hover:border-border'}`}
                                                >
                                                    {size}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <button
                                        onClick={handleAccessibilitySubmit}
                                        disabled={saving}
                                        className="btn btn-primary px-10 py-4 font-black uppercase tracking-widest text-[10px] flex items-center gap-2 shadow-xl shadow-primary/20 mt-4"
                                    >
                                        <FaSave /> {saving ? "Syncing..." : "Sync Preferences to Cloud"}
                                    </button>
                                </div>
                            </section>
                        )}

                        {activeSection === 'privacy' && (
                            <section className="card p-8 bg-card border-border space-y-8">
                                <div className="flex items-center gap-4 border-b border-border pb-6">
                                    <div className="w-16 h-16 rounded-3xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                        <FaShieldAlt size={28} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black uppercase tracking-tight text-foreground">Privacy & Security</h2>
                                        <p className="text-xs text-foreground-muted italic uppercase font-bold tracking-widest mt-1">Credential & Access management</p>
                                    </div>
                                </div>

                                <form onSubmit={handlePasswordSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest ml-1">Current Security Phrase</label>
                                        <div className="relative">
                                            <FaLock className="absolute left-5 top-1/2 -translate-y-1/2 text-primary/40" />
                                            <input
                                                type="password"
                                                value={passwordData.currentPassword}
                                                onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                                className="w-full pl-14 pr-5 py-4 bg-overlay border border-border rounded-2xl outline-none focus:border-primary transition-all font-bold text-foreground"
                                                placeholder="••••••••"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest ml-1">New Security Phrase</label>
                                            <input
                                                type="password"
                                                value={passwordData.newPassword}
                                                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                                className="w-full px-5 py-4 bg-overlay border border-border rounded-2xl outline-none focus:border-primary transition-all font-bold text-foreground"
                                                placeholder="••••••••"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-foreground-muted uppercase tracking-widest ml-1">Confirm New Phrase</label>
                                            <input
                                                type="password"
                                                value={passwordData.confirmPassword}
                                                onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                                className="w-full px-5 py-4 bg-overlay border border-border rounded-2xl outline-none focus:border-primary transition-all font-bold text-foreground"
                                                placeholder="••••••••"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="btn btn-primary px-10 py-4 font-black uppercase tracking-widest text-[10px] flex items-center gap-2 shadow-xl shadow-primary/20 hover:scale-105 transition-transform"
                                    >
                                        <FaShieldAlt /> {saving ? "Securing..." : "Update Credentials"}
                                    </button>
                                </form>
                            </section>
                        )}

                        {activeSection === 'notifications' && (
                            <section className="card p-8 bg-card border-border space-y-8">
                                <div className="flex items-center gap-4 border-b border-border pb-6">
                                    <div className="w-16 h-16 rounded-3xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner">
                                        <FaBell size={28} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black uppercase tracking-tight text-foreground">Notifications</h2>
                                        <p className="text-xs text-foreground-muted italic uppercase font-bold tracking-widest mt-1">Alert & Communication logic</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    {[
                                        { key: "emailAlerts", label: "Email Manifests", desc: "Weekly summaries of procurement data" },
                                        { key: "orderUpdates", label: "Transaction Alerts", desc: "Instant notifications for order status shifts" },
                                        { key: "securityAlerts", label: "Security Protocols", desc: "Alerts for new device logins or password shifts" },
                                        { key: "marketing", label: "Ecosystem Updates", desc: "News on new marketplace features and suppliers" },
                                    ].map(item => (
                                        <div key={item.key} className="flex items-center justify-between p-6 bg-overlay rounded-2xl border border-border hover:border-primary/20 transition-colors">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-background flex items-center justify-center text-primary/60 border border-border"><FaEnvelope size={16} /></div>
                                                <div>
                                                    <p className="font-black text-sm uppercase tracking-tight text-foreground">{item.label}</p>
                                                    <p className="text-[10px] text-foreground-muted uppercase font-black tracking-widest">{item.desc}</p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => toggleNotification(item.key)}
                                                className={`w-12 h-6 rounded-full relative p-1 transition-all ${notificationSettings[item.key] ? 'bg-primary' : 'bg-foreground/20'}`}
                                            >
                                                <div className={`w-4 h-4 bg-white rounded-full transition-all transform ${notificationSettings[item.key] ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                            </button>
                                        </div>
                                    ))}

                                    <button
                                        onClick={handleNotificationSubmit}
                                        disabled={saving}
                                        className="btn btn-primary px-10 py-4 font-black uppercase tracking-widest text-[10px] flex items-center gap-2 shadow-xl shadow-primary/20 mt-4"
                                    >
                                        <FaSave /> {saving ? "Saving..." : "Save Communication Logic"}
                                    </button>
                                </div>
                            </section>
                        )}

                    </div>
                </div>
            </div>

            {notification.message && (
                <>
                    {notification.type === "success" ? (
                        <SuccessNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
                    ) : (
                        <ErrorNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
                    )}
                </>
            )}
        </div>
    );
};

export default Settings;
