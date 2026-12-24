import React from "react";
import { Input } from "antd";

export default function CommonTextArea({
  label,
  required = false,
  value,
  onChange,
  placeholder,
  error,
  rows = 3,
  disabled = false,
  style = {},
  className = "",
  ...rest
}) {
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
      <Input.TextArea
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        disabled={disabled}
        status={error ? "error" : undefined}
        style={{
          borderRadius: 10,
          fontFamily: "'Poppins', sans-serif",
          fontSize: 13,
        }}
        {...rest}
      />
    </div>
  );
}
