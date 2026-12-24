import toast from "react-hot-toast";

export const CommonMessage = (type, content) => {
  if (!content) return;
  const msg = String(content);
  if (type === "success") {
    toast.success(msg);
  } else if (type === "error") {
    toast.error(msg);
  } else if (type === "warning" || type === "warn") {
    toast(msg, { icon: "⚠️" });
  } else {
    toast(msg);
  }
};

export default CommonMessage;
