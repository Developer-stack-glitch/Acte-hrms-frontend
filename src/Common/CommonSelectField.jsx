import React from "react";
import { Select } from "antd";

export default function CommonSelectField({
  label,
  required = false,
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  error,
  disabled = false,
  loading = false,
  allowClear = false,
  showSearch = true,
  size = "middle",
  style = {},
  width,
  height,
  className = "",
  optionValueKey = "id",
  optionLabelKey = "name",
  showLabelStatus,
  ...rest
}) {
  const normalizedOptions = (options || []).map((opt) => {
    if (typeof opt === "string" || typeof opt === "number") {
      return { value: opt, label: String(opt) };
    }
    const val = opt.value ?? opt[optionValueKey] ?? opt.id;
    const lbl = opt.label ?? opt[optionLabelKey] ?? opt.name ?? String(val ?? "");
    return { value: val, label: lbl };
  });

  const handleChange = (val) => {
    if (onChange) {
      onChange({ target: { value: val ?? "" } });
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 6,
        width: width || undefined,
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
        size={size}
        value={value === "" || value === undefined ? undefined : value}
        onChange={handleChange}
        options={normalizedOptions}
        placeholder={placeholder}
        disabled={disabled}
        loading={loading}
        allowClear={allowClear}
        showSearch={showSearch}
        optionFilterProp="label"
        status={error ? "error" : undefined}
        style={{
          width: "100%",
          height: height || 38,
          fontFamily: "'Poppins', sans-serif",
          fontSize: 13,
        }}
        {...rest}
      />
    </div>
  );
}
