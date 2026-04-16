import React, { useEffect, useState, useCallback, useContext } from "react";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getPurchaseRequests } from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { FaFileInvoiceDollar, FaDownload, FaSearch, FaCalendarAlt, FaUser, FaBuilding, FaBox, FaTimes, FaStar, FaQuoteLeft } from "react-icons/fa";
import { generateReceipt } from "../../utils/receiptGenerator.js";
import { FileText } from "lucide-react";
import ClientFeedback from "../../components/projects/ClientFeedback.jsx";

import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";

const Receipts = ({ projectId, highlightId }) => {
    const { user } = useContext(AuthContext);
    const token = localStorage.getItem("token");

    const [receipts, setReceipts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedReceipt, setSelectedReceipt] = useState(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await getPurchaseRequests(token);
            const rArr = res.data || (Array.isArray(res) ? res : (res.purchaseRequests || []));

            // Filter for PAID requests relevant to the user (as requester or supplier)
            // Admins see everything
            const filtered = rArr.filter(r => {
                const isPaid = r.paymentStatus === 'Paid';
                const isCashPending = r.paymentMethod === 'Cash' && r.paymentStatus === 'Pending Verification';

                if (!isPaid && !isCashPending) return false;

                // Project filter
                if (projectId && (r.projectId?._id || r.projectId) !== projectId) return false;

                if (user?.role === 'admin') return true;

                const sId = r.supplierId?._id || r.supplierId;
                const rId = r.requesterId?._id || r.requesterId;
                const clients = r.projectId?.clients || [];
                const clientIds = clients.map(c => c?._id || c);

                // Professional roles (PM, Engineer) can see all project-related receipts
                // since the backend already filters by their projects.
                if (user?.role === 'project_manager' || user?.role === 'engineer') return true;

                return String(sId) === String(user?._id) ||
                    String(rId) === String(user?._id) ||
                    clientIds.some(id => String(id) === String(user?._id));
            });

            setReceipts(filtered);
        } catch (err) {
            setError("Failed to fetch receipt archives.");
        } finally {
            setLoading(false);
        }
    }, [token, user?._id, user?.role, projectId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Handle scroll to highlight
    useEffect(() => {
        if (!loading && highlightId && receipts.length > 0) {
            const el = document.getElementById(`receipt-${highlightId}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [loading, highlightId, receipts]);

    const handleDownloadReceipt = (req) => {
        generateReceipt(req);
    };

    const filteredReceipts = receipts.filter(r =>
        r.material?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r._id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.requesterId?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.supplierId?.name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized Access</p>;
    if (loading) return <Loading message="Accessing Financial Archives..." />;

    return (
        <div className="animate-fade-in">
            <main className="max-w-7xl mx-auto py-4">


                {/* Header */}
                <header className="mb-12">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 mb-10">
                        <div>
                            <h1 className="text-4xl lg:text-5xl font-bold tracking-tight flex items-center gap-4">
                                Payment Receipts
                                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-lg shadow-emerald-500"></div>
                            </h1>
                            <p className="text-foreground-muted mt-2 text-lg font-medium">
                                View and download your historical procurement records
                            </p>
                        </div>
                    </div>

                    {/* Financial Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
                        <div className="card p-6 border-emerald-500/20 bg-emerald-500/[0.03]">
                            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-2">Total Project Spend</p>
                            <p className="text-3xl font-black text-emerald-500 font-mono">
                                NPR {receipts.reduce((sum, r) => sum + (r.totalAmount || 0), 0).toLocaleString()}
                            </p>
                        </div>
                        <div className="card p-6 border-primary/20 bg-primary/[0.03]">
                            <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-2">Verified Transactions</p>
                            <p className="text-3xl font-black text-foreground font-mono">
                                {receipts.length} <span className="text-xs font-bold text-foreground-muted uppercase">Invoices</span>
                            </p>
                        </div>
                        <div className="card p-6 border-indigo-500/20 bg-indigo-500/[0.03]">
                            <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-2">Latest Record</p>
                            <p className="text-xl font-black text-foreground">
                                {receipts[0] ? new Date(receipts[0].createdAt).toLocaleDateString() : 'N/A'}
                            </p>
                        </div>
                    </div>

                    <div className="relative">
                        {!searchQuery && (
                            <FaSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none" />
                        )}
                        <input
                            type="text"
                            placeholder="       Search by material, ID, or company..."
                            className={`w-full ${!searchQuery ? 'pl-14' : 'pl-6'} pr-6 py-5 bg-foreground/5 border border-border rounded-2xl outline-none focus:border-primary transition-all font-semibold`}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </header>

                {error && <ErrorNotification message={error} onClose={() => setError("")} />}

                {filteredReceipts.length === 0 ? (
                    <div className="py-40 card border-dashed border-border text-center bg-foreground/5 flex flex-col items-center justify-center">
                        <div className="mb-4 opacity-10 text-primary">
                            <FileText size={64} />
                        </div>
                        <h3 className="text-xl font-bold text-foreground-muted italic">No paid receipts found</h3>
                        <p className="text-gray-600 mt-2 text-sm uppercase tracking-tighter font-bold">Historical data will appear here after successful payments</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto card p-0 border-border shadow-2xl bg-card">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-foreground/5 border-b border-border">
                                <tr>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Date</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Material</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Value</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Method</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Participants</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted text-right">Receipt</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {filteredReceipts.map((req) => (
                                    <tr
                                        key={req._id}
                                        id={`receipt-${req._id}`}
                                        className={`hover:bg-foreground/5 transition-colors group cursor-pointer ${req._id === highlightId ? "bg-primary/10 border-y border-primary/30" : ""}`}
                                        onClick={() => setSelectedReceipt(req)}
                                    >
                                        <td className="px-6 py-5">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20">
                                                    <FaCalendarAlt size={14} />
                                                </div>
                                                <span className="text-xs font-bold text-gray-300">{new Date(req.createdAt).toLocaleString()}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div>
                                                <p className="text-sm font-bold text-foreground uppercase">{req.material}</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <span className="text-sm font-black text-emerald-500">NPR {req.totalAmount?.toLocaleString()}</span>
                                        </td>
                                        <td className="px-6 py-5">
                                            <span className={`px-2 py-1 rounded-md text-[8px] font-black uppercase tracking-widest border ${req.paymentMethod === 'Khalti' ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' :
                                                req.paymentMethod === 'Cash' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                                                    'bg-foreground/5 text-foreground-muted border-border'
                                                }`}>
                                                {req.paymentMethod || "N/A"}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-1.5 text-[10px] text-foreground-muted">
                                                    <FaUser className="text-primary/40" size={8} /> {req.requesterId?.name}
                                                </div>
                                                <div className="flex items-center gap-1.5 text-[10px] text-foreground-muted">
                                                    <FaBuilding className="text-primary/40" size={8} /> {req.supplierId?.name}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 text-right">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDownloadReceipt(req);
                                                }}
                                                className="p-3 rounded-xl bg-primary text-foreground hover:scale-110 transition-transform shadow-lg shadow-primary/20"
                                                title="Download PDF Receipt"
                                            >
                                                <FaDownload size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </main>

            {/* Receipt Details Modal */}
            {selectedReceipt && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
                    <div className="bg-[#121212] border border-border w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-scale-in">
                        <div className="p-10 relative">
                            <button
                                onClick={() => setSelectedReceipt(null)}
                                className="absolute top-8 right-8 p-3 rounded-full bg-foreground/5 text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all"
                            >
                                <FaTimes size={20} />
                            </button>

                            <div className="flex items-center gap-6 mb-10">
                                <div className="w-20 h-20 rounded-[1.5rem] bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                                    <FaFileInvoiceDollar size={32} />
                                </div>
                                <div>
                                    <h2 className="text-3xl font-black text-foreground tracking-tight uppercase">Invoice Details</h2>
                                    <p className="text-foreground-muted font-bold tracking-widest text-[10px] uppercase mt-1">Transaction ID: BM-{selectedReceipt._id.slice(-12).toUpperCase()}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-8 mb-10">
                                <div className="space-y-6">
                                    <div>
                                        <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-2">Procurement Material</p>
                                        <p className="text-foreground font-black text-xl uppercase">{selectedReceipt.material}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-2">Quantity</p>
                                        <p className="text-foreground font-black text-xl">{selectedReceipt.quantity} Units</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-2">Transaction Date</p>
                                        <p className="text-foreground font-bold">{new Date(selectedReceipt.createdAt).toLocaleString()}</p>
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <div>
                                        <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-2">Total Value</p>
                                        <p className="text-3xl font-black text-emerald-500 font-mono">NPR {selectedReceipt.totalAmount?.toLocaleString()}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-2">Payment Status</p>
                                        <span className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border ${selectedReceipt.paymentStatus === 'Paid' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                                            }`}>
                                            {selectedReceipt.paymentStatus}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-2">Payment Method</p>
                                        <span className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border ${selectedReceipt.paymentMethod === 'Khalti' ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                            }`}>
                                            {selectedReceipt.paymentMethod || "N/A"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-foreground/5 rounded-3xl p-8 border border-border grid grid-cols-2 gap-8 mb-10">
                                <div>
                                    <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3">Requester Party</p>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-foreground/5 flex items-center justify-center text-primary/60 border border-border">
                                            <FaUser size={14} />
                                        </div>
                                        <p className="text-sm font-bold text-foreground">{selectedReceipt.requesterId?.name}</p>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3">Supplier Party</p>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-foreground/5 flex items-center justify-center text-primary/60 border border-border">
                                            <FaBuilding size={14} />
                                        </div>
                                        <p className="text-sm font-bold text-foreground">{selectedReceipt.supplierId?.name}</p>
                                    </div>
                                </div>
                            </div>

                            {/* FEEDBACK SECTION */}
                            {(selectedReceipt.feedback || selectedReceipt.rating) && (
                                <section className="mb-10 p-6 bg-amber-500/5 border border-amber-500/10 rounded-[2rem] relative overflow-hidden animate-fade-in shadow-inner">
                                    <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
                                        <FaQuoteLeft size={56} />
                                    </div>
                                    <div className="flex items-center justify-between mb-4">
                                        <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest flex items-center gap-2">
                                            <FaStar size={10} /> Procurement Quality Review
                                        </p>
                                        <div className="flex gap-1">
                                            {[...Array(5)].map((_, i) => (
                                                <FaStar key={i} size={10} className={i < selectedReceipt.rating ? "text-amber-500" : "text-gray-700"} />
                                            ))}
                                        </div>
                                    </div>
                                    <p className="text-gray-300 text-sm leading-relaxed font-semibold italic">
                                        "{selectedReceipt.feedback || "Automated satisfaction protocol confirmed."}"
                                    </p>
                                </section>
                            )}

                            {/* Client Feedback Input */}
                            {((selectedReceipt.projectId?.clients || []).some(c => (c?._id || c) === user?._id)) && !selectedReceipt.feedback && (
                                <section className="mb-10">
                                    <ClientFeedback
                                        type="request"
                                        id={selectedReceipt._id}
                                        onSuccess={() => {
                                            fetchData();
                                        }}
                                    />
                                </section>
                            )}

                            <div className="flex gap-4">
                                <button
                                    onClick={() => handleDownloadReceipt(selectedReceipt)}
                                    className="flex-1 btn btn-primary py-5 font-black uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3 shadow-2xl shadow-primary/20"
                                >
                                    <FaDownload /> Download PDF Invoice
                                </button>
                                <button
                                    onClick={() => setSelectedReceipt(null)}
                                    className="px-8 bg-foreground/5 text-foreground hover:bg-foreground/5 rounded-2xl font-bold transition-all border border-border"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Receipts;
