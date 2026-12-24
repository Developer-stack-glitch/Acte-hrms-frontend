import moment from "moment";

export const getThisMonthDateRange = () => {
  const start = moment().startOf("month").format("YYYY-MM-DD");
  const end = moment().endOf("month").format("YYYY-MM-DD");
  return [start, end];
};
