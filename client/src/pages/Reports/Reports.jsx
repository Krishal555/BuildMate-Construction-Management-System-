import React, { useEffect, useState, useContext, useCallback } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getReports } from "../../services/reportsService.js";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { ClipboardList, Receipt, FileText, BarChart, Download, X } from "lucide-react";
import { FaStar, FaQuoteLeft } from "react-icons/fa";
import { generateReportPdf } from "../../utils/reportGenerator.js";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import ClientFeedback from "../../components/projects/ClientFeedback.jsx";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";

const Reports = ({ projectId }) => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedReport, setSelectedReport] = useState(null); // { data, type }
  const [msg, setMsg] = useState({ type: "", text: "" });

  const [reportsData, setReportsData] = useState({
    siteReports: [],
    billReports: [],
    paymentReports: [],
    purchaseReports: []
  });

  const [activeTab, setActiveTab] = useState("site");
  const [downloading, setDownloading] = useState(false);

  const fetchReportData = useCallback(async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    try {
      const res = await getReports(token);
      if (res.success && res.data) {
        let data = res.data;
        if (projectId) {
          data = {
            siteReports: (data.siteReports || []).filter(r => (r.projectId?._id || r.projectId || r.project?._id || r.project) === projectId),
            billReports: (data.billReports || []).filter(r => r._id === projectId),
            paymentReports: (data.paymentReports || []).filter(r => (r.projectId?._id || r.projectId) === projectId),
            purchaseReports: (data.purchaseReports || []).filter(r => (r.projectId?._id || r.projectId) === projectId),
          };
        }
        setReportsData(data);
      } else {
        setError(res.message || "Failed to fetch reports");
      }
    } catch (err) {
      setError("Error occurring while fetching reports");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  const tabs = [
    { id: "site", label: "Site Reports", icon: <ClipboardList size={18} /> },
    { id: "bill", label: "Bill Reports", icon: <FileText size={18} /> },
    { id: "payment", label: "Payment Reports", icon: <Receipt size={18} /> },
    { id: "purchase", label: "Purchase Reports", icon: <BarChart size={18} /> },
  ];

  if (loading) return <Loading message="Generating reports data..." />;

  const handleOpenReport = (data, type) => {
    setSelectedReport({ data, type });
  };

  const handleDownload = () => {
    if (selectedReport) {
      setDownloading(true);
      generateReportPdf(selectedReport.data, selectedReport.type);
      setTimeout(() => setDownloading(false), 2000);
    }
  };

  const renderSiteReports = () => (
    <div className="space-y-4">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><ClipboardList className="text-primary" /> Site Reports (Daily Logs)</h2>
      {reportsData.siteReports.length === 0 ? (
        <p className="text-foreground-muted">No site reports available.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reportsData.siteReports.map((log) => (
            <div key={log._id} onClick={() => handleOpenReport(log, 'site')} className="card p-6 border-border hover:border-primary/30 transition-all bg-card cursor-pointer group">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">{log.project?.title || "Unknown Project"}</h3>
                <span className="text-xs text-foreground-muted bg-foreground/5 px-2 py-1 rounded">{new Date(log.date).toLocaleDateString()}</span>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-gray-300"><strong>Materials Used:</strong> {log.materials?.length || 0}</p>
                <p className="text-sm text-gray-300"><strong>Total Daily Cost:</strong> NPR {log.materials?.reduce((sum, m) => sum + (m.cost || 0), 0).toLocaleString()}</p>
                {log.notes && <p className="text-xs text-foreground-muted italic max-h-16 overflow-hidden">"{log.notes}"</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderBillReports = () => (
    <div className="space-y-4">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><FileText className="text-emerald-500" /> Project Bill Reports</h2>
      {reportsData.billReports.length === 0 ? (
        <p className="text-foreground-muted">No bill reports available.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reportsData.billReports.map((project) => (
            <div key={project._id} onClick={() => handleOpenReport(project, 'bill')} className="card p-6 border-border hover:border-emerald-500/30 transition-all bg-card cursor-pointer group">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-bold text-foreground group-hover:text-emerald-500 transition-colors">{project.title}</h3>
                <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded ${project.status === 'Completed' ? 'bg-blue-500/10 text-blue-500' : 'bg-emerald-500/10 text-emerald-500'}`}>{project.status || 'Active'}</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between"><span className="text-sm text-foreground-muted">Budget:</span><span className="text-sm font-bold text-emerald-400">NPR {project.budget?.toLocaleString() || 0}</span></div>
                <div className="flex justify-between"><span className="text-sm text-foreground-muted">Total Cost:</span><span className="text-sm text-foreground">NPR {project.totalCost?.toLocaleString() || 0}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderPaymentReports = () => (
    <div className="space-y-4">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Receipt className="text-amber-500" /> Payment Reports</h2>
      {reportsData.paymentReports.length === 0 ? (<p className="text-foreground-muted">No payment records available.</p>) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-foreground/5 uppercase text-xs font-bold text-foreground-muted tracking-wider">
              <tr><th className="px-6 py-4">Date</th><th className="px-6 py-4">Project</th><th className="px-6 py-4">Supplier</th><th className="px-6 py-4">Amount</th><th className="px-6 py-4">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-white/5 bg-background/50">
              {reportsData.paymentReports.map(pr => (
                <tr key={pr._id} onClick={() => handleOpenReport(pr, 'payment')} className="hover:bg-foreground/5 transition-colors cursor-pointer">
                  <td className="px-6 py-4">{new Date(pr.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4 font-semibold text-foreground">{pr.projectId?.title || "N/A"}</td>
                  <td className="px-6 py-4">{pr.supplierId?.name || "N/A"}</td>
                  <td className="px-6 py-4 font-bold text-amber-500">NPR {pr.totalAmount?.toLocaleString() || 0}</td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${pr.paymentStatus === 'Paid' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>{pr.paymentStatus}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderPurchaseReports = () => (
    <div className="space-y-4">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><BarChart className="text-blue-500" /> Purchase Reports</h2>
      {reportsData.purchaseReports.length === 0 ? (<p className="text-foreground-muted">No purchase reports available.</p>) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-foreground/5 uppercase text-xs font-bold text-foreground-muted tracking-wider">
              <tr><th className="px-6 py-4">Date</th><th className="px-6 py-4">Material</th><th className="px-6 py-4">Project</th><th className="px-6 py-4">Amount</th><th className="px-6 py-4">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-white/5 bg-background/50">
              {reportsData.purchaseReports.map(pr => (
                <tr key={pr._id} onClick={() => handleOpenReport(pr, 'purchase')} className="hover:bg-foreground/5 transition-colors cursor-pointer">
                  <td className="px-6 py-4">{new Date(pr.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4 font-semibold text-foreground">{pr.material || "N/A"}</td>
                  <td className="px-6 py-4">{pr.projectId?.title || "N/A"}</td>
                  <td className="px-6 py-4 font-bold text-blue-400">NPR {pr.totalAmount?.toLocaleString() || 0}</td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${pr.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>{pr.status || "Pending"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="animate-fade-in p-2 md:p-6 lg:ml-0 overflow-x-hidden relative">
      <main className="max-w-7xl mx-auto w-full">
        {!projectId && <Breadcrumbs />}
        <header className="mb-10 w-full">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-foreground uppercase break-words w-full">Reporting <span className="text-primary hidden sm:inline">&</span> Analytics</h1>
          <p className="text-foreground-muted mt-3 text-base md:text-lg max-w-2xl bg-foreground/5 p-4 rounded-xl border border-border italic">View project site reports, bills, payments, and purchase logs centrally.</p>
        </header>

        <div className="flex overflow-x-auto gap-2 mb-8 pb-2 scrollbar-hide">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${activeTab === tab.id ? "bg-primary text-foreground shadow-lg" : "bg-foreground/5 text-foreground-muted hover:bg-foreground/5 hover:text-foreground"}`}>{tab.icon} {tab.label}</button>
          ))}
        </div>

        <div className="bg-foreground/5 border border-border p-6 rounded-3xl min-h-[400px]">
          {activeTab === "site" && renderSiteReports()}
          {activeTab === "bill" && renderBillReports()}
          {activeTab === "payment" && renderPaymentReports()}
          {activeTab === "purchase" && renderPurchaseReports()}
        </div>
      </main>

      {selectedReport && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-[#121212] border border-border w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-scale-in flex flex-col max-h-[90vh]">
            <div className="p-8 md:p-10 relative overflow-y-auto">
              <button onClick={() => setSelectedReport(null)} className="absolute top-8 right-8 p-3 rounded-full bg-foreground/5 text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all z-10"><X size={20} /></button>
              <div className="flex items-center gap-6 mb-8 mt-2">
                <div className="w-16 h-16 rounded-[1.5rem] bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shrink-0">
                  {selectedReport.type === 'site' ? <ClipboardList size={32} /> : selectedReport.type === 'bill' ? <FileText size={32} /> : selectedReport.type === 'payment' ? <Receipt size={32} /> : <BarChart size={32} />}
                </div>
                <div><h2 className="text-2xl md:text-3xl font-black text-foreground tracking-tight uppercase">{selectedReport.type === 'site' ? 'Site Report Details' : selectedReport.type === 'bill' ? 'Project Bill Details' : 'Record Details'}</h2></div>
              </div>

              <div className="space-y-6">
                {selectedReport.type === 'site' && (
                  <>
                    <div className="bg-foreground/5 p-6 rounded-2xl border border-border grid grid-cols-2 gap-4">
                      <div><p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">Project</p><p className="text-foreground font-bold">{selectedReport.data.project?.title || "N/A"}</p></div>
                      <div><p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">Date</p><p className="text-foreground font-bold">{new Date(selectedReport.data.date).toLocaleDateString()}</p></div>
                    </div>
                    {/* Feedback section for Site Reports */}
                    {(selectedReport.data.feedback || selectedReport.data.rating) && (
                      <div className="p-6 bg-amber-500/5 border border-amber-500/10 rounded-2xl relative overflow-hidden animate-fade-in mb-6">
                        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none"><FaQuoteLeft size={48} /></div>
                        <div className="flex items-center justify-between mb-4"><p className="text-[10px] font-black text-amber-500 uppercase tracking-widest flex items-center gap-2"><FaStar size={10} /> Site Review</p>
                          <div className="flex gap-1">{[...Array(5)].map((_, i) => (<FaStar key={i} size={10} className={i < selectedReport.data.rating ? "text-amber-500" : "text-gray-700"} />))}</div></div>
                        <p className="text-gray-300 text-sm leading-relaxed font-semibold italic">"{selectedReport.data.feedback || "Approved."}"</p>
                      </div>
                    )}
                    {/* Feedback Form */}
                    {(selectedReport.data.project?.client === user?._id || selectedReport.data.project?.client?._id === user?._id) && !selectedReport.data.feedback && (
                      <div className="mb-6"><ClientFeedback type="log" id={selectedReport.data._id} onSuccess={() => fetchReportData()} /></div>
                    )}
                  </>
                )}

                {(selectedReport.type === 'payment' || selectedReport.type === 'purchase') && (
                  <>
                    <div className="space-y-4">
                      <div className="bg-foreground/5 p-6 rounded-2xl border border-border"><p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">Material / Amount</p><p className="text-xl font-black text-foreground">{selectedReport.data.material} - NPR {selectedReport.data.totalAmount?.toLocaleString()}</p></div>
                    </div>
                    {/* Feedback section */}
                    {(selectedReport.data.feedback || selectedReport.data.rating) && (
                      <div className="p-6 bg-amber-500/5 border border-amber-500/10 rounded-2xl relative overflow-hidden animate-fade-in mb-6">
                        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none"><FaQuoteLeft size={48} /></div>
                        <div className="flex items-center justify-between mb-4"><p className="text-[10px] font-black text-amber-500 uppercase tracking-widest flex items-center gap-2"><FaStar size={10} /> Client Evaluation</p>
                          <div className="flex gap-1">{[...Array(5)].map((_, i) => (<FaStar key={i} size={10} className={i < selectedReport.data.rating ? "text-amber-500" : "text-gray-700"} />))}</div></div>
                        <p className="text-gray-300 text-sm leading-relaxed font-semibold italic">"{selectedReport.data.feedback || "Satisfied."}"</p>
                      </div>
                    )}
                    {/* Feedback Form */}
                    {(selectedReport.data.projectId?.client === user?._id || selectedReport.data.projectId?.client?._id === user?._id) && !selectedReport.data.feedback && (
                      <div className="mb-6"><ClientFeedback type="request" id={selectedReport.data._id} onSuccess={() => fetchReportData()} /></div>
                    )}
                  </>
                )}
              </div>

              <div className="flex gap-4 mt-10">
                <button onClick={handleDownload} className="flex-1 btn btn-primary py-4 font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 shadow-xl shadow-primary/20"><Download size={18} /> Download Detailed PDF</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {downloading && (
        <div className="fixed bottom-8 right-8 z-[300]">
          <SuccessNotification message="Compiling & Downloading PDF Metadata..." onClose={() => setDownloading(false)} />
        </div>
      )}
    </div>
  );
};

export default Reports;
