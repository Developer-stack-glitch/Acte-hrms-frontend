import React from "react";
import { Input } from "antd";

export default function CommonInputField({
  label,
  required = false,
  value,
  onChange,
  placeholder,
  error,
  type = "text",
  disabled = false,
  startAdornment,
  endAdornment,
  size = "middle",
  className = "",
  style = {},
  disableAutoCapitalize = false,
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
      <Input
        type={type}
        size={size}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        prefix={startAdornment}
        suffix={endAdornment}
        status={error ? "error" : undefined}
        autoCapitalize={disableAutoCapitalize ? "none" : undefined}
        style={{
          height: 38,
          borderRadius: 10,
          fontFamily: "'Poppins', sans-serif",
          fontSize: 13,
        }}
        {...rest}
      />
    </div>
  );
}
