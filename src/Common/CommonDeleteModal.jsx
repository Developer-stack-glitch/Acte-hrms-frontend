import React from "react";
import { Modal, Button } from "antd";
import { AlertTriangle } from "lucide-react";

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
}) {
  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      centered
      width={440}
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <AlertTriangle size={20} color="#dc2626" />
          <span style={{ fontWeight: 700, color: "#0f172a" }}>{title}</span>
        </div>
      }
    >
      <div style={{ padding: "8px 0 18px", color: "#475569", fontSize: 13.5, lineHeight: 1.6 }}>
        {content && <div>{content}</div>}
        {itemName && (
          <div style={{ marginTop: 6, fontWeight: 600, color: "#0f172a" }}>
            {itemName}
          </div>
        )}
        {warningText && (
          <div
            style={{
              marginTop: 12,
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#991b1b",
              padding: "8px 12px",
              borderRadius: 8,
              fontSize: 12.5,
            }}
          >
            {warningText}
          </div>
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <Button onClick={onCancel} disabled={loading}>
          {cancelText}
        </Button>
        <Button danger type="primary" loading={loading} onClick={onConfirm}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}
