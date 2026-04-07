import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export const generateReceipt = (req) => {
    try {
        console.log("Generating premium receipt for:", req);
        const doc = new jsPDF();

        // --- PRESETS & COLORS ---
        const primaryColor = [249, 115, 22]; // BuildMate Orange (#f97316)
        const darkSlate = [30, 41, 59];     // Slate 800
        const lightGray = [248, 250, 252];   // Slate 50
        const accentEmerald = [16, 185, 129]; // Emerald 500

        // --- HEADER DESIGN ---
        // Side Accent Bar
        doc.setFillColor(...primaryColor);
        doc.rect(0, 0, 5, 297, "F");

        // Logo / Title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(28);
        doc.setTextColor(...darkSlate);
        doc.text("BUILD", 15, 25);
        doc.setTextColor(...primaryColor);
        doc.text("MATE", 52, 25);

        // Subtitle / Tagline
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("CONSTRUCTION MANAGEMENT SYSTEM • SECURE PROCUREMENT", 15, 32);

        // Transaction Info Box
        doc.setFillColor(...lightGray);
        doc.roundedRect(140, 15, 55, 25, 3, 3, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("INVOICE ID", 145, 22);
        doc.setTextColor(...darkSlate);
        doc.setFontSize(10);
        doc.text(`BM-${req._id?.slice(-8).toUpperCase() || 'NEW'}`, 145, 27);

        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("DATE", 145, 33);
        doc.setTextColor(...darkSlate);
        doc.setFontSize(9);
        doc.text(new Date(req.createdAt || new Date()).toLocaleDateString(), 145, 38);

        // --- SECTION 1: ENTITIES ---
        doc.setFontSize(10);
        doc.setTextColor(...darkSlate);
        doc.setFont("helvetica", "bold");
        doc.text("PROCUREMENT PARTIES", 15, 55);
        doc.setDrawColor(226, 232, 240);
        doc.line(15, 57, 195, 57);

        // Requester & Supplier
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("REQUESTER", 15, 65);
        doc.text("SUPPLIER", 105, 65);

        doc.setFontSize(11);
        doc.setTextColor(...darkSlate);
        doc.setFont("helvetica", "bold");
        const requesterName = req.requesterName || req.requesterId?.name || "Verified BuildMate User";
        const supplierName = req.supplierName || req.supplierId?.name || "Global Network Partner";

        doc.text(requesterName, 15, 71);
        doc.text(supplierName, 105, 71);

        // --- CASH STAMP (if applicable) ---
        if (req.paymentMethod === 'Cash') {
            doc.setFillColor(16, 185, 129, 0.1); // emerald tint
            doc.setDrawColor(16, 185, 129);
            doc.setFontSize(14);
            doc.setFont("helvetica", "bold");
            
            const stampText = req.paymentStatus === 'Paid' ? "CASH RECEIVED" : "CASH PENDING VERIFICATION";
            const sWidth = doc.getTextWidth(stampText);
            
            doc.roundedRect(190 - sWidth - 10, 45, sWidth + 6, 10, 2, 2, "FD");
            doc.setTextColor(...accentEmerald);
            doc.text(stampText, 190 - sWidth - 7, 52);
        }

        // --- SECTION 2: TABLE DATA ---
        const details = [
            ["Material / Resource", req.material || "Bulk Procurement"],
            ["Quantity / Volume", `${req.quantity || "N/A"} Units`],
            ["Project Association", req.projectId?.title || req.projectName || "Internal Inventory"],
            ["Payment Method", req.paymentMethod || "Pending Selection"],
            ["Payment Status", req.paymentStatus || "Unverified"],
        ];

        autoTable(doc, {
            startY: 85,
            head: [["DESCRIPTION", "DETAILS"]],
            body: details,
            theme: 'striped',
            headStyles: {
                fillColor: darkSlate,
                textColor: [255, 255, 255],
                fontSize: 9,
                fontStyle: 'bold',
                halign: 'left'
            },
            columnStyles: {
                0: { cellWidth: 60, fontStyle: 'bold', textColor: [100, 116, 139] },
                1: { fontStyle: 'bold', textColor: darkSlate }
            },
            styles: {
                fontSize: 10,
                cellPadding: 5,
            },
            alternateRowStyles: {
                fillColor: [248, 250, 252]
            }
        });

        // --- SECTION 3: SUMMARY ---
        const finalY = doc.lastAutoTable?.finalY || 150;

        doc.setFillColor(...lightGray);
        doc.roundedRect(120, finalY + 10, 75, 20, 2, 2, "F");

        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text("TOTAL CONTRACT VALUE", 125, finalY + 18);

        doc.setFontSize(14);
        doc.setTextColor(...accentEmerald);
        doc.setFont("helvetica", "bold");
        const totalText = `NPR ${req.totalAmount?.toLocaleString() || '0'}.00`;
        const textWidth = doc.getTextWidth(totalText);
        doc.text(totalText, 190 - textWidth, finalY + 25);

        // --- FOOTER ---
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.setFont("helvetica", "normal");
        doc.text("This is a computer-generated document. No signature required.", 105, 280, { align: "center" });
        doc.text("BuildMate ™ - Professional Construction Ecosystem", 105, 285, { align: "center" });

        // Save File
        const fileName = `Receipt_BM_${req._id?.slice(-8).toUpperCase() || 'NEW'}.pdf`;
        doc.save(fileName);
        console.log("Premium PDF saved as:", fileName);

    } catch (error) {
        console.error("Critical error generating Premium PDF:", error);
        alert("Failed to generate PDF. Check console for details.");
    }
};
