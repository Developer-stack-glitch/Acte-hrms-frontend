import React from "react";
import { Modal, Button } from "antd";
import { AlertTriangle, Trash2, X } from "lucide-react";

export default function CommonDeleteModal({
  open = false,
  title = "Confirm Delete",
  itemName,
  content,
  warningText,
  confirmText = "Yes, Delete",
  cancelText = "Cancel",
  loading = false,
  onCancel,
  onConfirm,
  onClick,
}) {
  const handleConfirm = onConfirm || onClick;

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      centered
      width={440}
      closeIcon={null}
      className="ot-delete-modal"
      styles={{
        content: {
          padding: 0,
          borderRadius: 16,
          overflow: "hidden",
          border: "1px solid #e2e8f0",
          boxShadow:
            "0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.06)",
          fontFamily: "'Poppins', ui-sans-serif, system-ui, -apple-system, sans-serif",
        },
        body: {
          padding: 0,
        },
      }}
    >
      {/* Top Content */}
      <div style={{ padding: "24px 24px 20px", position: "relative" }}>
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          aria-label="Close"
          style={{
            position: "absolute",
            top: 18,
            right: 18,
            width: 30,
            height: 30,
            borderRadius: 8,
            border: "none",
            background: "transparent",
            color: "#94a3b8",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: loading ? "not-allowed" : "pointer",
            transition: "all 0.15s ease",
          }}
          onMouseEnter={(e) => {
            if (!loading) {
              e.currentTarget.style.background = "#f1f5f9";
              e.currentTarget.style.color = "#334155";
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "#94a3b8";
          }}
        >
          <X size={17} />
        </button>

        <div style={{ display: "flex", alignItems: "flex-start", gap: 14, paddingRight: 24 }}>
          <div
            style={{
              width: 42,
              height: 42,
              minWidth: 42,
              borderRadius: 11,
              background: "#fef2f2",
              border: "1px solid #fee2e2",
              color: "#dc2626",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginTop: 1,
            }}
          >
            <Trash2 size={19} strokeWidth={2} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <h3
              style={{
                margin: 0,
                fontSize: 16,
                fontWeight: 600,
                color: "#0f172a",
                lineHeight: 1.35,
                letterSpacing: "-0.2px",
              }}
            >
              {title}
            </h3>
            {content && (
              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: 13.5,
                  color: "#64748b",
                  lineHeight: 1.55,
                }}
              >
                {content}
              </p>
            )}
          </div>
        </div>

        {itemName && (
          <div
            style={{
              marginTop: 16,
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: "10px 14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#0f172a",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {itemName}
            </span>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                color: "#b91c1c",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                padding: "2px 8px",
                borderRadius: 999,
                flexShrink: 0,
              }}
            >
              Selected
            </span>
          </div>
        )}

        {warningText && (
          <div
            style={{
              marginTop: 12,
              background: "#fff1f2",
              border: "1px solid #fecdd3",
              color: "#9f1239",
              padding: "9px 12px",
              borderRadius: 9,
              fontSize: 12.5,
              display: "flex",
              alignItems: "flex-start",
              gap: 8,
              lineHeight: 1.45,
            }}
          >
            <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{warningText}</span>
          </div>
        )}
      </div>

      {/* Footer Bar */}
      <div
        style={{
          padding: "14px 24px",
          background: "#f8fafc",
          borderTop: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: 10,
        }}
      >
        <Button
          onClick={onCancel}
          disabled={loading}
          style={{
            height: 36,
            padding: "0 16px",
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 500,
            color: "#334155",
            borderColor: "#cbd5e1",
            background: "#ffffff",
            boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
          }}
        >
          {cancelText}
        </Button>
        <Button
          danger
          type="primary"
          loading={loading}
          onClick={handleConfirm}
          style={{
            height: 36,
            padding: "0 18px",
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 500,
            background: "#dc2626",
            borderColor: "#dc2626",
            boxShadow: "0 1px 2px rgba(220, 38, 38, 0.25)",
          }}
        >
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}
