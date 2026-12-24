import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import OnlineTestRunner from "./OnlineTestRunner";

export default function CrmUserTestPage() {
  const { testCode } = useParams();
  const navigate = useNavigate();

  const rawUser = JSON.parse(
    localStorage.getItem("userInfo") ||
      sessionStorage.getItem("userInfo") ||
      "{}",
  );
  const loginUser = {
    user_id: rawUser?.id ? String(rawUser.id) : "",
    user_name: rawUser?.employee_name || rawUser?.name || "Employee",
    phone: rawUser?.off_contact_no || rawUser?.per_contact_no || "",
    email: rawUser?.email || "",
  };

  return (
    <OnlineTestRunner
      testCode={testCode}
      participantType="crm_user"
      crmUser={loginUser}
      embedded={false}
      onExit={() => navigate("/assessments")}
    />
  );
}
