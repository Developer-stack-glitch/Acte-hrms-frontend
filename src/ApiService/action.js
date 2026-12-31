import api from "../Action/api";

// Dashboard & Stats
export const getOnlineTestDashboardStats = (params = {}) =>
  api.get("/online-test/dashboard-stats", { params });

// Papers
export const getTestPapers = (params = {}) =>
  api.get("/online-test/papers", { params });

export const saveTestPaper = (payload) =>
  api.post("/online-test/papers", payload);

export const getTestPaperDetails = (paperId) =>
  api.get(`/online-test/papers/${paperId}`);

export const updateTestPaperStatus = (paperId, status) =>
  api.put(`/online-test/papers/${paperId}/status`, { status });

export const deleteTestPaper = (paperId) =>
  api.delete(`/online-test/papers/${paperId}`);

export const duplicateTestPaper = (paperId, payload = {}) =>
  api.post(`/online-test/papers/${paperId}/duplicate`, payload);

// Sections
export const saveTestSection = (payload) =>
  api.post("/online-test/sections", payload);

export const reorderTestSections = (payload) =>
  api.put("/online-test/sections/reorder", payload);

export const deleteTestSection = (sectionId) =>
  api.delete(`/online-test/sections/${sectionId}`);

// Questions
export const saveTestQuestion = (payload) =>
  api.post("/online-test/questions", payload);

export const reorderTestQuestions = (payload) =>
  api.put("/online-test/questions/reorder", payload);

export const deleteTestQuestion = (questionId) =>
  api.delete(`/online-test/questions/${questionId}`);

// Employee Available Assessments
export const getAvailableTestPapersForUser = (crm_user_id) =>
  api.get("/online-test/available-for-user", {
    params: crm_user_id ? { crm_user_id } : {},
  });

// Attempts & Evaluation
export const getTestAttemptsList = (payload = {}) =>
  api.post("/online-test/attempts/list", payload);

export const getTestAttemptDetails = (attemptId) =>
  api.get(`/online-test/attempts/${attemptId}`);

export const exportTestAttemptsQA = (attempt_ids = []) =>
  api.post("/online-test/attempts/export-qa", { attempt_ids });

export const autoEvaluateTestAttempt = (attemptId, payload = {}) =>
  api.post(`/online-test/attempts/${attemptId}/auto-evaluate`, payload);

export const evaluateTestAttempt = (attemptId, payload) =>
  api.post(`/online-test/attempts/${attemptId}/evaluate`, payload);

export const grantExtraTestAttempt = (payload) =>
  api.post("/online-test/attempts/grant-extra", payload);

// Public / Candidate & Test-Taking
export const getPublicPaperByCode = (testCode) =>
  api.get(`/online-test/public/paper/${encodeURIComponent(testCode)}`);

export const getPublicAllBranches = () =>
  api.get("/online-test/public/branches");

export const startOnlineTestAttempt = (payload) =>
  api.post("/online-test/attempts/start", payload);

export const saveOnlineTestAnswer = (payload) =>
  api.post("/online-test/attempts/save-answer", payload);

export const trackOnlineTestTabSwitch = (attempt_id) =>
  api.post("/online-test/attempts/track-tab-switch", { attempt_id });

export const submitOnlineTestAttempt = (payload) =>
  api.post("/online-test/attempts/submit", payload);

// Normalized Users list for Extra Attempt granting dropdown
export const getUsers = async (params = {}) => {
  const res = await api.get("/users", { params });
  const raw = res?.data?.data || res?.data?.users || res?.data || [];
  const list = Array.isArray(raw) ? raw : [];
  const normalized = list.map((u) => ({
    ...u,
    user_id: String(u.id),
    view_user_id: u.emp_id || String(u.id),
    user_name: u.employee_name || u.name || u.email || "Employee",
    phone: u.off_contact_no || u.per_contact_no || "",
    branch_name: u.branch || "",
  }));
  return {
    ...res,
    data: {
      ...res?.data,
      data: {
        data: normalized,
      },
    },
  };
};
