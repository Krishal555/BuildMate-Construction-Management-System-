import React, { useEffect, useState, useContext } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { checkInvitation, joinProjectByToken } from "../../services/dashboardService";
import { AuthContext } from "../../context/AuthContext";
import { FaKey, FaArrowRight, FaEnvelopeOpenText, FaHardHat } from "react-icons/fa";
import Loading from "../../components/ui/loading/loading";
import ErrorNotification from "../../components/ui/notification/ErrorNotification";

const JoinProjectPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");
  const { user } = useContext(AuthContext);

  const [invitation, setInvitation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle"); // idle, success, error

  useEffect(() => {
    const fetchInv = async () => {
      if (!token) {
        setError("Invalid invitation link.");
        setLoading(false);
        return;
      }

      try {
        const data = await checkInvitation(token);
        if (data.message) setError(data.message);
        else setInvitation(data);
      } catch (err) {
        setError("Failed to verify invitation.");
      } finally {
        setLoading(false);
      }
    };
    fetchInv();
  }, [token]);

  const handleJoin = async () => {
    if (!user) {
      navigate(`/login?redirect=/join-project?token=${token}`);
      return;
    }

    setLoading(true);
    try {
      const authToken = localStorage.getItem("token");
      const res = await joinProjectByToken(authToken, token);
      if (res.success) {
        setStatus("success");
      } else {
        setError(res.message);
      }
    } catch (err) {
      setError(err.message || "Failed to join project.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loading message="Verifying invitation..." />;

  if (status === "success" && invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black p-6 animate-fade-in">
        <div className="card max-w-lg w-full p-12 text-center border-emerald-500/20 shadow-emerald-500/10 shadow-2xl">
          <div className="w-20 h-20 rounded-3xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-8 shadow-inner">
            <FaKey size={32} className="animate-bounce" />
          </div>
          <h1 className="text-4xl font-black mb-4 uppercase tracking-tighter">Welcome to the Team</h1>
          <p className="text-foreground-muted mb-10 leading-relaxed font-medium">
            Project <span className="text-white font-bold italic">"{invitation.projectId.title}"</span> is now active in your dashboard.
          </p>
          <button
            onClick={() => navigate(`/dashboard/projects/${invitation.projectId._id}`)}
            className="btn btn-primary w-full py-5 text-lg font-black shadow-xl shadow-primary/20 flex items-center justify-center gap-3 uppercase"
          >
            GO TO PROJECT <FaArrowRight />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black p-6 animate-fade-in">
      <div className="card max-w-2xl w-full p-12 border-white/5 shadow-2xl bg-neutral-900/60 backdrop-blur-xl relative overflow-hidden">

        {/* Decorative elements */}
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-primary/5 rounded-full blur-3xl animate-pulse delay-1000"></div>

        {error ? (
          <div className="text-center relative z-10">
            <div className="w-20 h-20 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto mb-8">
              <FaEnvelopeOpenText size={32} />
            </div>
            <h2 className="text-3xl font-black mb-4 uppercase tracking-tighter">Link Problem</h2>
            <p className="text-foreground-muted mb-10 font-bold">{error}</p>
            <button
              onClick={() => navigate("/dashboard")}
              className="btn btn-secondary px-10 py-4 font-bold uppercase tracking-widest text-xs"
            >
              Back to Dashboard
            </button>
          </div>
        ) : (
          <div className="relative z-10">
            <div className="flex items-center gap-6 mb-12">
              <div className="w-20 h-20 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-xl">
                <FaHardHat size={40} />
              </div>
              <div>
                <p className="text-[10px] font-black text-primary uppercase tracking-[0.4em] mb-2 leading-none">Official Invitation</p>
                <h1 className="text-4xl sm:text-5xl font-black tracking-tighter leading-none mb-1 uppercase">Join Project</h1>
                <p className="text-foreground-muted font-bold text-sm tracking-widest uppercase opacity-60">BuildMate Construction Network</p>
              </div>
            </div>

            <div className="p-8 rounded-3xl bg-black/40 border border-white/5 mb-10 space-y-6">
              <div>
                <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3">Project Title</p>
                <h3 className="text-3xl font-bold text-white tracking-tight leading-tight">{invitation.projectId.title}</h3>
              </div>
              <div>
                <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3">Your Role</p>
                <div className="inline-flex px-6 py-2 bg-primary/20 border border-primary/30 rounded-xl text-primary font-black text-xs uppercase tracking-[0.2em]">
                  {invitation.role?.replace("_", " ")}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3">Project Summary</p>
                <p className="text-foreground-muted font-medium text-sm leading-relaxed line-clamp-3">
                  {invitation.projectId.description || "No project overview provided by creator."}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <button
                onClick={handleJoin}
                className="btn btn-primary w-full py-6 text-xl font-black shadow-2xl shadow-primary/30 flex items-center justify-center gap-4 transition-all hover:scale-[1.02]"
              >
                {user ? "ACCEPT & JOIN PROJECT" : "LOGIN TO JOIN PROJECT"}
                <FaArrowRight fontSize={20} />
              </button>
              {!user && (
                <p className="text-center text-[10px] text-foreground-muted uppercase tracking-widest font-bold">
                  Don't have an account? <span className="text-primary hover:underline cursor-pointer" onClick={() => navigate(`/register?role=${invitation.role}`)}>Register as {invitation.role.replace("_", " ")}</span>
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default JoinProjectPage;
