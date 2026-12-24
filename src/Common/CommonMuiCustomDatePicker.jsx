import React from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { Calendar, X } from "lucide-react";
import dayjs from "dayjs";

export default function CommonMuiCustomDatePicker({
  label,
  value = ["", ""],
  onDateChange,
  width = "280px",
  style = {},
}) {
  const startDate =
    Array.isArray(value) && value[0] && dayjs(value[0]).isValid()
      ? dayjs(value[0]).toDate()
      : null;
  const endDate =
    Array.isArray(value) && value[1] && dayjs(value[1]).isValid()
      ? dayjs(value[1]).toDate()
      : null;

  const handleChange = (dates) => {
    const [start, end] = dates || [null, null];
    if (!start && !end) {
      onDateChange && onDateChange(["", ""]);
    } else if (start && !end) {
      onDateChange && onDateChange([dayjs(start).format("YYYY-MM-DD"), ""]);
    } else {
      onDateChange &&
        onDateChange([
          dayjs(start).format("YYYY-MM-DD"),
          dayjs(end).format("YYYY-MM-DD"),
        ]);
    }
  };

  const hasValue = Boolean(startDate || endDate);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 6,
        width,
        fontFamily: "'Poppins', sans-serif",
        ...style,
      }}
    >
      {label && (
        <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <Calendar
          size={15}
          className="absolute left-3 text-primary pointer-events-none z-10"
        />
        <DatePicker
          selectsRange
          startDate={startDate}
          endDate={endDate}
          onChange={handleChange}
          dateFormat="dd MMM yyyy"
          placeholderText="Select date range"
          showMonthDropdown
          showYearDropdown
          dropdownMode="select"
          isClearable={false}
          className="w-full h-[38px] pl-9 pr-8 text-[13px] font-medium text-slate-700 bg-white border border-slate-200 rounded-[10px] outline-none transition-all hover:border-blue-300 focus:border-primary focus:ring-2 focus:ring-primary/15 cursor-pointer"
        />
        {hasValue && (
          <button
            type="button"
            onClick={() => onDateChange && onDateChange(["", ""])}
            className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-100 transition-colors"
            title="Clear date filter"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
