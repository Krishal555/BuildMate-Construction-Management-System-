import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export const generateReportPdf = (report, type) => {
    try {
        const doc = new jsPDF();

        // --- PRESETS & COLORS ---
        const primaryColor = [249, 115, 22]; // BuildMate Orange
        const darkSlate = [30, 41, 59];     // Slate 800
        const lightGray = [248, 250, 252];   // Slate 50
        const accentEmerald = [16, 185, 129]; // Emerald 500

        // Context Setup
        let title = "REPORT DOCUMENT";
        let subtitle = "CONSTRUCTION MANAGEMENT SYSTEM";
        let dateStr = new Date().toLocaleDateString();
        let reportId = `BM-RPT-${Math.floor(Math.random() * 10000)}`;

        let details = [];
        let subTableHeaders = [];
        let subTableBody = [];
        let totalVal = null;
        let totalLabel = "TOTAL AMOUNT";

        if (type === "site") {
            title = "SITE REPORT";
            subtitle = "DAILY MATERIAL TRACKING LOG";
            dateStr = new Date(report.date).toLocaleDateString();
            reportId = `BM-LOG-${report._id?.slice(-8).toUpperCase()}`;
            
            details = [
                ["Project Title", report.project?.title || "N/A"],
                ["Log Date", dateStr],
                ["Notes", report.notes || "No notes provided"]
            ];

            subTableHeaders = ["MATERIAL", "USED QTY", "LEFT QTY", "COST"];
            if (report.materials && report.materials.length > 0) {
                subTableBody = report.materials.map(m => [
                    m.materialName,
                    m.usedQuantity,
                    m.leftQuantity,
                    `NPR ${m.cost?.toLocaleString() || 0}`
                ]);
                totalVal = `NPR ${report.materials.reduce((sum, m) => sum + (m.cost || 0), 0).toLocaleString()}`;
                totalLabel = "TOTAL DAILY COST";
            }
        } 
        else if (type === "bill") {
            title = "BILL REPORT";
            subtitle = "PROJECT FINANCIAL SUMMARY";
            dateStr = new Date(report.createdAt || Date.now()).toLocaleDateString();
            reportId = `BM-PRJ-${report._id?.slice(-8).toUpperCase()}`;

            details = [
                ["Project Title", report.title],
                ["Status", report.status || "Active"],
                ["Budget Set", `NPR ${report.budget?.toLocaleString() || 0}`]
            ];

            subTableHeaders = ["COST COMPONENT", "AMOUNT"];
            subTableBody = [
                ["Material Cost", `NPR ${report.materialCost?.toLocaleString() || 0}`],
                ["Labor Cost", `NPR ${report.laborCost?.toLocaleString() || 0}`],
                ["Equipment Cost", `NPR ${report.equipmentCost?.toLocaleString() || 0}`]
            ];
            
            totalVal = `NPR ${report.totalCost?.toLocaleString() || 0}`;
            totalLabel = "TOTAL PROJECT COST";
        }
        else if (type === "payment" || type === "purchase") {
            title = type === "payment" ? "PAYMENT REPORT" : "PURCHASE REPORT";
            subtitle = type === "payment" ? "TRANSACTION RECORD" : "PROCUREMENT RECORD";
            dateStr = new Date(report.createdAt).toLocaleDateString();
            reportId = `BM-REQ-${report._id?.slice(-8).toUpperCase()}`;

            details = [
                ["Project", report.projectId?.title || "N/A"],
                ["Material", report.material],
                ["Quantity", `${report.quantity} Units`],
                ["Requester", report.requesterId?.name || "N/A"],
                ["Supplier", report.supplierId?.name || "N/A"],
                ["Payment Status", report.paymentStatus],
                ["Payment Method", report.paymentMethod || "N/A"],
                ["Request Status", report.status]
            ];

            totalVal = `NPR ${report.totalAmount?.toLocaleString() || 0}`;
            totalLabel = "TOTAL AMOUNT";
        }

        // --- HEADER DESIGN ---
        doc.setFillColor(...primaryColor);
        doc.rect(0, 0, 5, 297, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(28);
        doc.setTextColor(...darkSlate);
        doc.text("BUILD", 15, 25);
        doc.setTextColor(...primaryColor);
        doc.text("MATE", 52, 25);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(subtitle, 15, 32);

        // Box
        doc.setFillColor(...lightGray);
        doc.roundedRect(140, 15, 55, 25, 3, 3, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("REPORT ID", 145, 22);
        doc.setTextColor(...darkSlate);
        doc.setFontSize(10);
        doc.text(reportId, 145, 27);

        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("DATE", 145, 33);
        doc.setTextColor(...darkSlate);
        doc.setFontSize(9);
        doc.text(dateStr, 145, 38);

        // --- OVERVIEW SECTION ---
        doc.setFontSize(14);
        doc.setTextColor(...darkSlate);
        doc.setFont("helvetica", "bold");
        doc.text(title, 15, 55);
        doc.setDrawColor(226, 232, 240);
        doc.line(15, 57, 195, 57);

        autoTable(doc, {
            startY: 65,
            head: [["PROPERTY", "VALUE"]],
            body: details,
            theme: 'striped',
            headStyles: { fillColor: darkSlate, textColor: [255, 255, 255], fontSize: 9, fontStyle: 'bold' },
            columnStyles: { 0: { cellWidth: 50, fontStyle: 'bold', textColor: [100, 116, 139] }, 1: { fontStyle: 'bold', textColor: darkSlate } },
            styles: { fontSize: 10, cellPadding: 5 },
            alternateRowStyles: { fillColor: [248, 250, 252] }
        });

        // --- SUB TABLE (IF ANY) ---
        let finalY = doc.lastAutoTable?.finalY || 100;

        if (subTableHeaders.length > 0) {
            autoTable(doc, {
                startY: finalY + 15,
                head: [subTableHeaders],
                body: subTableBody,
                theme: 'grid',
                headStyles: { fillColor: primaryColor, textColor: [255, 255, 255], fontSize: 9, fontStyle: 'bold' },
                styles: { fontSize: 9, cellPadding: 4 }
            });
            finalY = doc.lastAutoTable?.finalY || finalY;
        }

        // --- SUMMARY ---
        if (totalVal) {
            doc.setFillColor(...lightGray);
            doc.roundedRect(120, finalY + 15, 75, 20, 2, 2, "F");

            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139);
            doc.text(totalLabel, 125, finalY + 23);

            doc.setFontSize(14);
            doc.setTextColor(...accentEmerald);
            doc.setFont("helvetica", "bold");
            const textWidth = doc.getTextWidth(totalVal);
            doc.text(totalVal, 190 - textWidth, finalY + 30);
        }

        // --- FOOTER ---
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.setFont("helvetica", "normal");
        doc.text("BuildMate ™ - Professional Construction Ecosystem", 105, 285, { align: "center" });

        doc.save(`${title.replace(" ", "_")}_${reportId}.pdf`);

    } catch (error) {
        console.error("Critical error generating PDF:", error);
        alert("Failed to generate PDF.");
    }
};
