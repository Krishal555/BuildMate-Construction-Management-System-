import React from "react";
import {
  XMarkIcon,
  BuildingOfficeIcon,
  PhoneIcon,
  EnvelopeIcon,
  CheckBadgeIcon,
  IdentificationIcon,
  MapPinIcon
} from "@heroicons/react/24/outline";

const BACKEND_URL = import.meta.env.VITE_API_URL || "";

const UserProfileModal = ({ user, onClose }) => {
  if (!user) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-8 animate-in fade-in duration-300">
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm shadow-2xl"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl bg-[#0f172a] border border-border rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        {/* Header Background */}
        <div className="h-32 bg-gradient-to-r from-primary/20 via-primary/5 to-accent/20" />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-foreground/5 hover:bg-foreground/10 text-foreground-muted hover:text-foreground rounded-full transition-all"
        >
          <XMarkIcon className="w-5 h-5" />
        </button>

        <div className="px-8 pb-8 -mt-16">
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-end mb-8">
            <div className="relative group">
              <div className="w-32 h-32 rounded-3xl border-4 border-background bg-card overflow-hidden shadow-xl shadow-primary/10">
                {user.profilePicture ? (
                  <img src={user.profilePicture} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl font-black text-primary/40 uppercase">
                    {user.name?.charAt(0)}
                  </div>
                )}
              </div>
              {user.verified && (
                <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-1.5 rounded-xl border-4 border-background shadow-lg shadow-emerald-500/20">
                  <CheckBadgeIcon className="w-5 h-5" />
                </div>
              )}
            </div>

            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-black text-foreground tracking-tight">{user.name}</h2>
                <span className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider">
                  {user.role?.replace('_', ' ')}
                </span>
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-foreground-muted font-medium">
                <span className="flex items-center gap-1.5">
                  <EnvelopeIcon className="w-4 h-4" />
                  {user.email}
                </span>
                {user.company && (
                  <span className="flex items-center gap-1.5">
                    <BuildingOfficeIcon className="w-4 h-4" />
                    {user.company}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-border/50">
            {/* Contact Information */}
            <div className="space-y-6">
              <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-muted/70">Contact Information</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-4 group">
                  <div className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-primary group-hover:bg-primary/10 transition-colors">
                    <PhoneIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-foreground-muted uppercase">Phone Number</p>
                    <p className="text-sm font-semibold text-foreground">{(user.countryCode || "") + " " + (user.phoneNumber || user.phone || "N/A")}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 group">
                  <div className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-primary group-hover:bg-primary/10 transition-colors">
                    <MapPinIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-foreground-muted uppercase">Address</p>
                    <p className="text-sm font-semibold text-foreground">{user.address || "No address provided"}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Verification & Credentials */}
            <div className="space-y-6">
              <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground-muted/70">Credentials & Verification</h3>
              <div className="space-y-4">
                {user.role === "supplier" || user.role === "engineer" ? (
                  <>
                    <div className="flex items-center gap-4 group">
                      <div className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-primary group-hover:bg-primary/10 transition-colors">
                        <IdentificationIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-foreground-muted uppercase">License Number</p>
                        <p className="text-sm font-semibold text-foreground">{user.licenseNumber || "Not Provided"}</p>
                      </div>
                    </div>
                    {user.certificationPhoto && (
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold text-foreground-muted uppercase">Certification Document</p>
                        <div className="relative group/photo border border-border rounded-xl overflow-hidden aspect-video bg-card">
                          <img
                            src={`${BACKEND_URL.replace(/\/+$/, "")}${user.certificationPhoto}`}
                            alt="Certification"
                            className="w-full h-full object-cover group-hover/photo:scale-110 transition-transform duration-500"
                          />
                          <a
                            href={`${BACKEND_URL.replace(/\/+$/, "")}${user.certificationPhoto}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute inset-0 bg-primary/20 opacity-0 group-hover/photo:opacity-100 flex items-center justify-center text-xs font-bold text-white transition-opacity"
                          >
                            View Full Document
                          </a>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4">
                    <p className="text-xs text-primary/70 font-medium">This user is registered as a regular {user.role?.replace('_', ' ')}. No specialized certification is required.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfileModal;
