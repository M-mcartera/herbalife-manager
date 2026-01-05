"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import jsPDF from "jspdf";

interface ShoppingListItem {
  productId: string;
  productName: string;
  currentStock: number;
  required: number;
  needed: number;
  unit: string;
}

interface ShoppingListData {
  shoppingList: ShoppingListItem[];
  period: {
    startDate: string;
    endDate: string;
    startDateFormatted: string;
    endDateFormatted: string;
  };
  totalMeals: number;
}

export default function ShoppingListPage() {
  const router = useRouter();
  const [data, setData] = useState<ShoppingListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    fetchShoppingList();
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const fetchShoppingList = async () => {
    try {
      const res = await fetch("/api/shopping-list");
      const data = await res.json();
      setData(data);
    } catch (error) {
      console.error("Error fetching shopping list:", error);
    } finally {
      setLoading(false);
    }
  };

  const exportToPDF = () => {
    if (!data) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    let yPosition = margin;

    // Helper function to add a new page if needed
    const checkPageBreak = (requiredHeight: number) => {
      if (yPosition + requiredHeight > pageHeight - margin) {
        doc.addPage();
        yPosition = margin;
      }
    };

    // Title
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("Shopping List", pageWidth / 2, yPosition, { align: "center" });
    yPosition += 15;

    // Period information
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Period: ${data.period.startDateFormatted} - ${data.period.endDateFormatted}`,
      margin,
      yPosition
    );
    yPosition += 8;
    doc.setFontSize(10);
    doc.text(
      `Based on ${data.totalMeals} meal${
        data.totalMeals !== 1 ? "s" : ""
      } planned`,
      margin,
      yPosition
    );
    yPosition += 15;

    if (data.shoppingList.length === 0) {
      // All stocked up message
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("✅ All stocked up!", pageWidth / 2, yPosition, {
        align: "center",
      });
      yPosition += 10;
      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");
      doc.text(
        "You have enough products for all planned meals.",
        pageWidth / 2,
        yPosition,
        { align: "center" }
      );
    } else {
      // Items to purchase
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("Items to Purchase", margin, yPosition);
      yPosition += 12;

      // Table header
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      const col1X = margin;
      const col2X = pageWidth - margin - 60;
      const col3X = pageWidth - margin - 20;

      doc.text("Product", col1X, yPosition);
      doc.text("Quantity", col2X, yPosition);
      doc.text("Unit", col3X, yPosition);
      yPosition += 8;

      // Draw line under header
      doc.setLineWidth(0.5);
      doc.line(margin, yPosition - 2, pageWidth - margin, yPosition - 2);
      yPosition += 5;

      // Items
      doc.setFont("helvetica", "normal");
      data.shoppingList.forEach((item, index) => {
        checkPageBreak(10);

        // Product name (with wrapping if too long)
        const productName = item.productName;
        const maxWidth = col2X - col1X - 5;
        const lines = doc.splitTextToSize(productName, maxWidth);

        lines.forEach((line: string, lineIndex: number) => {
          checkPageBreak(8);
          doc.text(line, col1X, yPosition + lineIndex * 5);
        });

        // Quantity and unit on the right
        const quantityY = yPosition;
        doc.text(item.needed.toString(), col2X, quantityY, { align: "right" });
        doc.text(item.unit, col3X, quantityY, { align: "right" });
        // Move to next item (use the max height of product name lines)
        yPosition += Math.max(8, lines.length * 5) + 3;
      });

      // Total items
      yPosition += 5;
      checkPageBreak(10);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(
        `Total items to purchase: ${data.shoppingList.length}`,
        margin,
        yPosition
      );
    }

    // Footer with date
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      const dateStr = new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      doc.text(
        `Generated on ${dateStr} - Page ${i} of ${totalPages}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: "center" }
      );
    }

    // Save the PDF
    const fileName = `shopping-list-${data.period.startDate}-${data.period.endDate}.pdf`;
    doc.save(fileName);
  };

  if (loading) {
    return (
      <div className="container">
        <div>Loading shopping list...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container">
        <div className="card">Error loading shopping list</div>
      </div>
    );
  }

  return (
    <div className="container">
      <header
        style={{
          marginBottom: "2rem",
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          justifyContent: "space-between",
          alignItems: isMobile ? "stretch" : "center",
          gap: "1rem",
        }}
      >
        <h1 style={{ margin: 0 }}>Shopping List</h1>
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            width: isMobile ? "100%" : "auto",
          }}
        >
          {data && data.shoppingList.length > 0 && (
            <button
              onClick={exportToPDF}
              style={{
                flex: isMobile ? "1" : "none",
                minWidth: isMobile ? "0" : "auto",
                backgroundColor: "#28a745",
              }}
            >
              📄 Export to PDF
            </button>
          )}
          <button
            onClick={fetchShoppingList}
            style={{
              flex: isMobile ? "1" : "none",
              minWidth: isMobile ? "0" : "auto",
            }}
          >
            Refresh
          </button>
          <button
            onClick={() => router.push("/")}
            style={{
              flex: isMobile ? "1" : "none",
              minWidth: isMobile ? "0" : "auto",
            }}
            className="btn-secondary"
          >
            Back to Calendar
          </button>
        </div>
      </header>

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ marginBottom: "1rem" }}>
          <h2 style={{ marginBottom: "0.5rem", fontSize: "1.1rem" }}>Period</h2>
          <p style={{ color: "#666", margin: 0 }}>
            {data.period.startDateFormatted} - {data.period.endDateFormatted}
          </p>
          <p
            style={{ color: "#666", marginTop: "0.5rem", fontSize: "0.875rem" }}
          >
            Based on {data.totalMeals} meal{data.totalMeals !== 1 ? "s" : ""}{" "}
            planned for current and next week
          </p>
        </div>
      </div>

      {data.shoppingList.length === 0 ? (
        <div
          className="card"
          style={{ textAlign: "center", padding: "2rem", color: "#999" }}
        >
          <h2 style={{ marginBottom: "0.5rem" }}>✅ All stocked up!</h2>
          <p>You have enough products for all planned meals.</p>
        </div>
      ) : (
        <div className="card">
          <h2 style={{ marginBottom: "1rem" }}>Items to Purchase</h2>
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {data.shoppingList.map((item) => (
              <div
                key={item.productId}
                style={{
                  padding: "1rem",
                  border: "1px solid #eee",
                  borderRadius: "6px",
                  backgroundColor: "#f9f9f9",
                  display: "flex",
                  flexDirection: isMobile ? "column" : "row",
                  justifyContent: "space-between",
                  alignItems: isMobile ? "flex-start" : "center",
                  gap: "1rem",
                }}
              >
                <div style={{ flex: 1 }}>
                  <h3
                    style={{
                      margin: 0,
                      marginBottom: "0.25rem",
                      fontSize: "1rem",
                    }}
                  >
                    {item.productName}
                  </h3>
                  <div style={{ fontSize: "0.875rem", color: "#666" }}>
                    Current stock: {item.currentStock} {item.unit} | Required:{" "}
                    {item.required} {item.unit}
                  </div>
                </div>
                <div
                  style={{
                    padding: "0.75rem 1.25rem",
                    backgroundColor: "#0070f3",
                    color: "white",
                    borderRadius: "6px",
                    fontWeight: "600",
                    fontSize: "1.1rem",
                    minWidth: isMobile ? "100%" : "120px",
                    textAlign: "center",
                  }}
                >
                  Buy: {item.needed} {item.unit}
                </div>
              </div>
            ))}
          </div>
          <div
            style={{
              marginTop: "1.5rem",
              padding: "1rem",
              backgroundColor: "#e7f3ff",
              borderRadius: "6px",
              textAlign: "center",
            }}
          >
            <strong>Total items to purchase: {data.shoppingList.length}</strong>
          </div>
        </div>
      )}
    </div>
  );
}
