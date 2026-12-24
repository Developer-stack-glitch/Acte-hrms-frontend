import React from "react";
import { Select } from "antd";

export default function CommonMultiSelectField({
  label,
  required = false,
  value = [],
  onChange,
  options = [],
  placeholder = "Select...",
  error,
  disabled = false,
  loading = false,
  size = "middle",
  style = {},
  className = "",
}) {
  const normalizedOptions = (options || []).map((opt) => {
    const val = opt.value ?? opt.id ?? opt.user_id;
    const lbl = opt.label ?? opt.name ?? opt.user_name ?? String(val ?? "");
    return { value: String(val), label: lbl };
  });

  const handleChange = (vals) => {
    if (onChange) {
      onChange({ target: { value: vals } });
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 6,
        fontFamily: "'Poppins', sans-serif",
        ...style,
      }}
      className={className}
    >
      {label && (
        <label className="text-[12px] font-semibold text-slate-700">
          {label}
          {required && <span className="text-rose-600 ml-1">*</span>}
          {error && (
            <span className="text-rose-600 text-[11px] font-medium ml-1.5">
              {error}
            </span>
          )}
        </label>
      )}
      <Select
        mode="multiple"
        size={size}
        value={Array.isArray(value) ? value.map(String) : []}
        onChange={handleChange}
        options={normalizedOptions}
        placeholder={placeholder}
        disabled={disabled}
        loading={loading}
        showSearch
        allowClear
        optionFilterProp="label"
        status={error ? "error" : undefined}
        style={{
          width: "100%",
          minHeight: 38,
          fontFamily: "'Poppins', sans-serif",
          fontSize: 13,
        }}
      />
    </div>
  );
}
