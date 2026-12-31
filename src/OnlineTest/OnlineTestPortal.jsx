import React, { useEffect, useRef, useState } from "react";
import { Button, Drawer, Switch, Space, Tooltip } from "antd";
import { RedoOutlined } from "@ant-design/icons";
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiCopy,
  FiLayers,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiAward,
  FiUsers,
  FiDownload,
  FiEye,
  FiSearch,
  FiExternalLink,
  FiClipboard,
  FiRepeat,
} from "react-icons/fi";
import { MdOutlineQuiz } from "react-icons/md";
import * as XLSX from "xlsx";
import moment from "moment";
import {
  getOnlineTestDashboardStats,
  getTestPapers,
  saveTestPaper,
  updateTestPaperStatus,
  deleteTestPaper,
  duplicateTestPaper,
  getTestAttemptsList,
  getTestAttemptDetails,
  exportTestAttemptsQA,
  grantExtraTestAttempt,
  getUsers,
} from "../ApiService/action";
import { CommonMessage } from "../Common/CommonMessage";
import CommonInputField from "../Common/CommonInputField";
import CommonSelectField from "../Common/CommonSelectField";
import CommonMultiSelectField from "../Common/CommonMultiSelectField";
import CommonTextArea from "../Common/CommonTextArea";
import CommonMuiCustomDatePicker from "../Common/CommonMuiCustomDatePicker";
import DataTable from "../Common/DataTable";
import CommonDeleteModal from "../Common/CommonDeleteModal";
import { getThisMonthDateRange } from "../Common/Validation";
import { StatsGridSkeleton, TableSkeleton } from "./OnlineTestSkeletons";
import AssessmentsSkeleton from "../Common/CommonSkeletonLoader/AssessmentsSkeleton";
import QuestionPaperBuilder from "./QuestionPaperBuilder";
import AttemptEvaluationDrawer from "./AttemptEvaluationDrawer";
import "./OnlineTest.css";

const EMPTY_PAPER_FORM = {
  id: null,
  title: "",
  test_code: "",
  category: "",
  description: "",
  instructions: "",
  audience_type: "both",
  duration_minutes: "30",
  pass_percentage: "50",
  access_code: "",
  max_attempts: "1",
  show_result_immediately: true,
  status: "draft",
};

const AUDIENCE_OPTIONS = [
  { id: "both", name: "Both HRplus & Candidates" },
  { id: "crm_user", name: "HRplus Users Only" },
  { id: "candidate", name: "Interview Candidates Only" },
];

const STATUS_FILTER_OPTIONS = [
  { id: "all", name: "All Status" },
  { id: "published", name: "Published" },
  { id: "draft", name: "Draft" },
  { id: "closed", name: "Closed" },
];

const PAPER_STATUS_OPTIONS = [
  { id: "draft", name: "Draft" },
  { id: "published", name: "Published" },
  { id: "closed", name: "Closed" },
];

const AUDIENCE_FILTER_OPTIONS = [
  { id: "all", name: "All Audiences" },
  { id: "both", name: "CRM & Candidates" },
  { id: "crm_user", name: "CRM Users Only" },
  { id: "candidate", name: "Interview Candidates" },
];

const PARTICIPANT_FILTER_OPTIONS = [
  { id: "all", name: "All Participants" },
  { id: "crm_user", name: "CRM Users" },
  { id: "candidate", name: "Interview Candidates" },
];

const EVAL_FILTER_OPTIONS = [
  { id: "all", name: "All Eval Status" },
  { id: "pending_review", name: "Pending Review" },
  { id: "evaluated", name: "Evaluated" },
  { id: "auto_evaluated", name: "Auto-Evaluated" },
];

const RESULT_FILTER_OPTIONS = [
  { id: "all", name: "All Results" },
  { id: "pass", name: "Pass" },
  { id: "fail", name: "Fail" },
  { id: "pending", name: "Pending" },
];

export default function OnlineTestPortal() {
  const rawUser = JSON.parse(
    localStorage.getItem("userInfo") ||
    sessionStorage.getItem("userInfo") ||
    "{}",
  );
  const permissions = Array.isArray(rawUser?.permissions)
    ? rawUser.permissions
    : [];
  const userRole = String(rawUser?.role || "").toLowerCase().trim();
  const userEmpId = String(rawUser?.emp_id || "").trim().toUpperCase();
  const canManageAssessments =
    userRole === "superadmin" || userEmpId === "ACTE181105002";

  const loginUser = {
    user_id: rawUser?.id ? String(rawUser.id) : "",
    user_name: rawUser?.employee_name || rawUser?.name || "Employee",
    phone: rawUser?.off_contact_no || rawUser?.per_contact_no || "",
    email: rawUser?.email || "",
  };

  const [activeTab, setActiveTab] = useState(
    canManageAssessments ? "papers" : "evaluations",
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [stats, setStats] = useState({
    available_papers: 0,
    total_papers: 0,
    published_papers: 0,
    draft_papers: 0,
    total_attempts: 0,
    crm_user_attempts: 0,
    candidate_attempts: 0,
    pending_evaluations: 0,
    pass_rate: 0,
  });

  // View modes inside portal
  const [builderPaperId, setBuilderPaperId] = useState(null);

  // Tab 1: Manage Question Papers
  const [papers, setPapers] = useState([]);
  const [papersTotal, setPapersTotal] = useState(0);
  const [allPaperOptions, setAllPaperOptions] = useState([]);
  const [papersLoading, setPapersLoading] = useState(false);
  const [papersInitialized, setPapersInitialized] = useState(false);
  const [paperPage, setPaperPage] = useState(1);
  const [paperPageSize, setPaperPageSize] = useState(10);
  const [paperFilters, setPaperFilters] = useState({
    search: "",
    status: "all",
    audience_type: "all",
  });
  const [paperDrawerOpen, setPaperDrawerOpen] = useState(false);
  const [paperSaving, setPaperSaving] = useState(false);
  const [paperForm, setPaperForm] = useState(EMPTY_PAPER_FORM);
  const [paperTitleError, setPaperTitleError] = useState("");

  // Tab 2: Attempts & Evaluations
  const [attempts, setAttempts] = useState([]);
  const [attemptsTotal, setAttemptsTotal] = useState(0);
  const [attemptsLoading, setAttemptsLoading] = useState(false);
  const [attemptsInitialized, setAttemptsInitialized] = useState(false);
  const [attemptPage, setAttemptPage] = useState(1);
  const [attemptPageSize, setAttemptPageSize] = useState(10);
  const [selectedDates, setSelectedDates] = useState(() =>
    getThisMonthDateRange(),
  );
  const [attemptFilters, setAttemptFilters] = useState(() => {
    const [start_date, end_date] = getThisMonthDateRange();
    return {
      paper_id: "all",
      participant_type: "all",
      evaluation_status: "all",
      result_status: "all",
      start_date: start_date || "",
      end_date: end_date || "",
      search: "",
    };
  });
  const paperSearchTimerRef = useRef(null);
  const attemptSearchTimerRef = useRef(null);
  const statsReqSeqRef = useRef(0);
  const papersReqSeqRef = useRef(0);
  const attemptsReqSeqRef = useRef(0);
  const [evalDrawerOpen, setEvalDrawerOpen] = useState(false);
  const [selectedAttemptId, setSelectedAttemptId] = useState(null);

  // Grant Extra Attempt / Retake Drawer
  const [crmUsersList, setCrmUsersList] = useState([]);
  const [retakeDrawerOpen, setRetakeDrawerOpen] = useState(false);
  const [retakeSaving, setRetakeSaving] = useState(false);
  const [retakeForm, setRetakeForm] = useState({
    locked: false,
    paper_id: "",
    paper_title: "",
    participant_type: "crm_user",
    crm_user_id: "",
    crm_user_ids: [],
    crm_view_user_id: "",
    participant_phone: "",
    participant_name: "",
    extra_attempts: "1",
    reason: "",
  });

  // Common Delete Modal state (for both Paper and Attempt deletion)
  const [deleteModal, setDeleteModal] = useState({
    open: false,
    type: null, // 'paper' | 'attempt'
    id: null,
    title: "",
    itemName: "",
    content: "",
    warningText: "",
    loading: false,
  });

  const loadStats = async (
    startDate = selectedDates?.[0],
    endDate = selectedDates?.[1],
  ) => {
    const reqId = ++statsReqSeqRef.current;
    setStatsLoading(true);
    try {
      const res = await getOnlineTestDashboardStats({
        ...(startDate ? { start_date: startDate } : {}),
        ...(endDate ? { end_date: endDate } : {}),
      });
      if (reqId !== statsReqSeqRef.current) return;
      if (res?.data?.data) setStats(res.data.data);
    } catch {
      // ignore initial load error before SQL migration
    } finally {
      if (reqId === statsReqSeqRef.current) {
        setStatsLoading(false);
      }
    }
  };

  const loadAllPaperOptions = async () => {
    if (!canManageAssessments) {
      setAllPaperOptions([]);
      return;
    }
    try {
      const res = await getTestPapers({ all: true });
      setAllPaperOptions(res?.data?.data || []);
    } catch {
      setAllPaperOptions([]);
    }
  };

  const loadPapers = async (
    customFilters = paperFilters,
    targetPage = paperPage,
    targetLimit = paperPageSize,
  ) => {
    if (!canManageAssessments) {
      setPapers([]);
      setPapersTotal(0);
      setPapersInitialized(true);
      return;
    }
    const reqId = ++papersReqSeqRef.current;
    setPapersLoading(true);
    try {
      const res = await getTestPapers({
        ...customFilters,
        page: targetPage,
        limit: targetLimit,
      });
      if (reqId !== papersReqSeqRef.current) return;
      const list = res?.data?.data || [];
      const total = Number(res?.data?.pagination?.total ?? list.length);
      if (targetPage > 1 && list.length === 0 && total > 0) {
        setPaperPage(1);
        loadPapers(customFilters, 1, targetLimit);
        return;
      }
      setPapers(list);
      setPapersTotal(total);
    } catch {
      if (reqId !== papersReqSeqRef.current) return;
      setPapers([]);
      setPapersTotal(0);
      setPaperPage(1);
    } finally {
      if (reqId === papersReqSeqRef.current) {
        setPapersLoading(false);
        setPapersInitialized(true);
      }
    }
  };

  const loadAttempts = async (
    customFilters = attemptFilters,
    targetPage = attemptPage,
    targetLimit = attemptPageSize,
  ) => {
    const reqId = ++attemptsReqSeqRef.current;
    setAttemptsLoading(true);
    try {
      const res = await getTestAttemptsList({
        ...customFilters,
        page: targetPage,
        limit: targetLimit,
      });
      if (reqId !== attemptsReqSeqRef.current) return;
      const list = res?.data?.data || [];
      const total = Number(res?.data?.pagination?.total ?? list.length);
      if (targetPage > 1 && list.length === 0 && total > 0) {
        setAttemptPage(1);
        loadAttempts(customFilters, 1, targetLimit);
        return;
      }
      setAttempts(list);
      setAttemptsTotal(total);
    } catch {
      if (reqId !== attemptsReqSeqRef.current) return;
      setAttempts([]);
      setAttemptsTotal(0);
      setAttemptPage(1);
    } finally {
      if (reqId === attemptsReqSeqRef.current) {
        setAttemptsLoading(false);
        setAttemptsInitialized(true);
      }
    }
  };

  const debouncedLoadPapers = (nextFilters) => {
    if (paperSearchTimerRef.current) {
      clearTimeout(paperSearchTimerRef.current);
    }
    paperSearchTimerRef.current = setTimeout(() => {
      setPaperPage(1);
      loadPapers(nextFilters, 1, paperPageSize);
    }, 400);
  };

  const debouncedLoadAttempts = (nextFilters) => {
    if (attemptSearchTimerRef.current) {
      clearTimeout(attemptSearchTimerRef.current);
    }
    attemptSearchTimerRef.current = setTimeout(() => {
      setAttemptPage(1);
      loadAttempts(nextFilters, 1, attemptPageSize);
    }, 400);
  };

  const loadCrmUsers = async () => {
    if (!canManageAssessments) {
      setCrmUsersList([]);
      return;
    }
    try {
      const res = await getUsers({ page: 1, limit: 1000 });
      setCrmUsersList(res?.data?.data?.data || []);
    } catch {
      setCrmUsersList([]);
    }
  };

  const refreshAll = async () => {
    if (paperSearchTimerRef.current) {
      clearTimeout(paperSearchTimerRef.current);
    }
    if (attemptSearchTimerRef.current) {
      clearTimeout(attemptSearchTimerRef.current);
    }
    setIsRefreshing(true);
    await Promise.all([
      loadStats(),
      canManageAssessments ? loadPapers() : Promise.resolve(),
      canManageAssessments ? loadAllPaperOptions() : Promise.resolve(),
      loadAttempts(),
    ]);
    setIsRefreshing(false);
  };

  useEffect(() => {
    refreshAll();
    if (canManageAssessments) {
      loadCrmUsers();
    } else {
      setActiveTab("evaluations");
    }
    return () => {
      if (paperSearchTimerRef.current) {
        clearTimeout(paperSearchTimerRef.current);
      }
      if (attemptSearchTimerRef.current) {
        clearTimeout(attemptSearchTimerRef.current);
      }
    };
  }, [canManageAssessments]);

  // ---------------- Paper CRUD Handlers ----------------
  const openCreatePaper = () => {
    setPaperForm({ ...EMPTY_PAPER_FORM });
    setPaperTitleError("");
    setPaperDrawerOpen(true);
  };

  const openEditPaper = (record) => {
    setPaperForm({
      id: record.id,
      title: record.title || "",
      test_code: record.test_code || "",
      category: record.category || "",
      description: record.description || "",
      instructions: record.instructions || "",
      audience_type: record.audience_type || "both",
      duration_minutes: String(record.duration_minutes || 30),
      pass_percentage: String(record.pass_percentage || 50),
      access_code: record.access_code || "",
      max_attempts: String(record.max_attempts ?? 1),
      show_result_immediately: Number(record.show_result_immediately) === 1,
      status: record.status || "draft",
    });
    setPaperTitleError("");
    setPaperDrawerOpen(true);
  };

  const handleSavePaper = async () => {
    if (!paperForm.title.trim()) {
      setPaperTitleError(" is required");
      CommonMessage("warning", "Please enter Question Paper Title");
      return;
    }
    setPaperTitleError("");
    setPaperSaving(true);
    try {
      const res = await saveTestPaper({
        ...paperForm,
        duration_minutes: Number(paperForm.duration_minutes) || 30,
        pass_percentage: Number(paperForm.pass_percentage) || 50,
        max_attempts:
          paperForm.max_attempts === "" ? 1 : Number(paperForm.max_attempts),
        created_by: loginUser?.user_id || null,
        created_by_name: loginUser?.user_name || null,
      });
      CommonMessage(
        "success",
        paperForm.id
          ? "Question paper updated!"
          : "Question paper created! Now add sections & questions.",
      );
      setPaperDrawerOpen(false);
      refreshAll();
      if (!paperForm.id && res?.data?.data?.id) {
        setBuilderPaperId(res.data.data.id);
      }
    } catch (err) {
      CommonMessage(
        "error",
        err?.response?.data?.message || "Failed to save question paper",
      );
    } finally {
      setPaperSaving(false);
    }
  };

  const handleStatusChange = async (paperId, status) => {
    try {
      await updateTestPaperStatus(paperId, status);
      CommonMessage("success", `Paper marked as ${status}`);
      refreshAll();
    } catch (err) {
      CommonMessage(
        "error",
        err?.response?.data?.message || "Failed to update status",
      );
    }
  };

  const handleDuplicatePaper = async (paperId) => {
    try {
      await duplicateTestPaper(paperId, {
        created_by: loginUser?.user_id || null,
        created_by_name: loginUser?.user_name || null,
      });
      CommonMessage("success", "Question paper duplicated as Draft");
      refreshAll();
    } catch (err) {
      CommonMessage(
        "error",
        err?.response?.data?.message || "Failed to duplicate paper",
      );
    }
  };

  const confirmDelete = async () => {
    setDeleteModal((p) => ({ ...p, loading: true }));
    try {
      if (deleteModal.type === "paper") {
        await deleteTestPaper(deleteModal.id);
        CommonMessage("success", "Question paper deleted");
      }
      setDeleteModal({
        open: false,
        type: null,
        id: null,
        title: "",
        itemName: "",
        content: "",
        warningText: "",
        loading: false,
      });
      refreshAll();
    } catch (err) {
      CommonMessage(
        "error",
        err?.response?.data?.message || "Failed to delete record",
      );
      setDeleteModal((p) => ({ ...p, loading: false }));
    }
  };

  const openRetakeFromAttempt = (record) => {
    setRetakeForm({
      locked: true,
      paper_id: String(record.paper_id),
      paper_title: record.paper_title,
      participant_type: record.participant_type,
      crm_user_id: record.crm_user_id ? String(record.crm_user_id) : "",
      crm_user_ids: record.crm_user_id ? [String(record.crm_user_id)] : [],
      crm_view_user_id: record.crm_view_user_id || "",
      participant_phone: record.participant_phone || "",
      participant_name: record.crm_user_name || record.participant_name || "",
      extra_attempts: "1",
      reason: "",
    });
    setRetakeDrawerOpen(true);
  };

  const openManualRetakeDrawer = () => {
    setRetakeForm({
      locked: false,
      paper_id: papers[0]?.id ? String(papers[0].id) : "",
      paper_title: "",
      participant_type: "crm_user",
      crm_user_id: "",
      crm_user_ids: [],
      crm_view_user_id: "",
      participant_phone: "",
      participant_name: "",
      extra_attempts: "1",
      reason: "",
    });
    setRetakeDrawerOpen(true);
  };

  const handleGrantExtraAttempt = async () => {
    if (!retakeForm.paper_id) {
      CommonMessage("warning", "Please select a Question Paper");
      return;
    }

    const selectedCrmUserIds = retakeForm.locked
      ? retakeForm.crm_user_id
        ? [retakeForm.crm_user_id]
        : []
      : retakeForm.crm_user_ids || [];

    if (
      retakeForm.participant_type === "crm_user" &&
      selectedCrmUserIds.length === 0
    ) {
      CommonMessage("warning", "Please select at least one CRM User");
      return;
    }
    if (
      retakeForm.participant_type === "candidate" &&
      !retakeForm.participant_phone.trim()
    ) {
      CommonMessage("warning", "Please enter the Candidate Mobile Number");
      return;
    }

    setRetakeSaving(true);
    try {
      const res = await grantExtraTestAttempt({
        paper_id: Number(retakeForm.paper_id),
        participant_type: retakeForm.participant_type,
        crm_user_id:
          retakeForm.participant_type === "crm_user" &&
            selectedCrmUserIds.length === 1
            ? selectedCrmUserIds[0]
            : null,
        crm_user_ids:
          retakeForm.participant_type === "crm_user"
            ? selectedCrmUserIds
            : null,
        participant_phone:
          retakeForm.participant_type === "candidate"
            ? retakeForm.participant_phone.trim()
            : null,
        extra_attempts: Math.max(1, Number(retakeForm.extra_attempts) || 1),
        reason: retakeForm.reason.trim() || "Manager approved retake",
        granted_by: loginUser?.user_id || null,
        granted_by_name: loginUser?.user_name || "Manager",
      });
      const count =
        res?.data?.data?.granted_count || selectedCrmUserIds.length || 1;
      CommonMessage(
        "success",
        count > 1
          ? `Extra attempt granted for ${count} participants!`
          : "Extra attempt granted! User can now take the test again.",
      );
      setRetakeDrawerOpen(false);
      refreshAll();
    } catch (err) {
      CommonMessage(
        "error",
        err?.response?.data?.message || "Failed to grant extra attempt",
      );
    } finally {
      setRetakeSaving(false);
    }
  };

  const formatDuration = (secs = 0, startAt = null, submitAt = null) => {
    let total = Math.max(0, Number(secs || 0));
    if (total === 0 && startAt && submitAt) {
      const diff = Math.floor(
        (new Date(submitAt).getTime() - new Date(startAt).getTime()) / 1000,
      );
      if (Number.isFinite(diff) && diff > 0) total = diff;
    }
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const rem = total % 60;
    if (hrs > 0) return `${hrs}h ${mins}m ${rem}s`;
    return `${mins}m ${rem}s`;
  };

  const copyLink = (url, label = "Link") => {
    navigator.clipboard.writeText(url);
    CommonMessage("success", `${label} copied to clipboard!`);
  };

  const buildFallbackQAList = async (attemptList) => {
    const detailsList = await Promise.all(
      attemptList.map((a) => getTestAttemptDetails(a.id)),
    );
    const fallbackRows = [];
    detailsList.forEach((res) => {
      const payload = res?.data?.data;
      const att = payload?.attempt;
      const secs = payload?.sections || [];
      if (!att) return;
      let qCounter = 0;
      secs.forEach((sec) => {
        (sec.questions || []).forEach((q) => {
          qCounter += 1;
          const opts = q.options || [];
          let userAnswer = "Not Answered";
          let expectedAnswer = "-";
          let answerStatus = "Not Answered";

          if (q.question_type === "mcq") {
            const selOpt = opts.find(
              (o) => Number(o.id) === Number(q.selected_option_id),
            );
            userAnswer = selOpt ? selOpt.option_text : "Not Answered";
            expectedAnswer =
              opts
                .filter((o) => Number(o.is_correct) === 1)
                .map((o) => o.option_text)
                .join(", ") || "-";
            if (q.selected_option_id) {
              answerStatus =
                Number(q.is_correct) === 1 ? "Correct" : "Incorrect";
            }
          } else {
            const writtenText = q.written_answer
              ? String(q.written_answer).trim()
              : "";
            userAnswer = writtenText || "Not Answered";
            expectedAnswer = q.answer_guideline || "-";
            if (writtenText) {
              answerStatus =
                Number(q.is_evaluated) === 1 ? "Evaluated" : "Pending Review";
            }
          }

          fallbackRows.push({
            attempt_id: att.id,
            attempt_code: att.attempt_code,
            paper_title: att.paper_title,
            test_code: att.test_code,
            participant_type:
              att.participant_type === "crm_user"
                ? "CRM User"
                : "Interview Candidate",
            user_id:
              att.participant_type === "crm_user"
                ? att.crm_view_user_id || "-"
                : "-",
            participant_name:
              att.participant_type === "crm_user"
                ? att.crm_user_name || att.participant_name
                : att.participant_name,
            branch_name: att.branch_name || "-",
            mobile_number: att.participant_phone || "-",
            section_title: sec.title,
            question_no: `Q${qCounter}`,
            question_type: q.question_type === "mcq" ? "MCQ" : "Written",
            question_text: q.question_text,
            user_answer: userAnswer,
            correct_or_key: expectedAnswer,
            answer_status: answerStatus,
            marks_awarded: Number(q.marks_awarded || 0),
            max_marks: Number(q.marks || 0),
            evaluator_comment: q.evaluator_comment || "-",
          });
        });
      });
    });
    return fallbackRows;
  };

  const exportAttemptsToExcel = async () => {
    if (!attemptsTotal && (!attempts || attempts.length === 0)) {
      CommonMessage("warning", "No submissions to export");
      return;
    }
    setExportingExcel(true);
    try {
      const allAttemptsRes = await getTestAttemptsList({
        ...attemptFilters,
        all: true,
      });
      const allAttempts = allAttemptsRes?.data?.data || [];
      if (allAttempts.length === 0) {
        CommonMessage("warning", "No submissions to export");
        return;
      }

      const attemptIds = allAttempts.map((a) => a.id);
      let qaList = [];
      try {
        const qaRes = await exportTestAttemptsQA({ attempt_ids: attemptIds });
        qaList = qaRes?.data?.data || [];
      } catch (qaErr) {
        if (qaErr?.response?.status === 404) {
          qaList = await buildFallbackQAList(allAttempts);
        } else {
          throw qaErr;
        }
      }

      const qaByAttemptId = new Map();
      let maxQuestionsInAnyAttempt = 0;
      qaList.forEach((item) => {
        const list = qaByAttemptId.get(item.attempt_id) || [];
        list.push(item);
        qaByAttemptId.set(item.attempt_id, list);
        if (list.length > maxQuestionsInAnyAttempt) {
          maxQuestionsInAnyAttempt = list.length;
        }
      });

      const rows = allAttempts.map((a, idx) => {
        const baseRow = {
          "SI.NO": idx + 1,
          "Attempt Code": a.attempt_code,
          "Question Paper": a.paper_title,
          "Test Code": a.test_code,
          "Participant Type":
            a.participant_type === "crm_user"
              ? "CRM User"
              : "Interview Candidate",
          "User ID":
            a.participant_type === "crm_user" ? a.crm_view_user_id || "-" : "-",
          Name:
            a.participant_type === "crm_user"
              ? a.crm_user_name || a.participant_name
              : a.participant_name,
          Branch: a.branch_name || "-",
          "Mobile Number": a.participant_phone || "-",
          "Applied Position": a.applied_position || "-",
          Experience: a.experience_years || "-",
          Answered: `${a.answered_count || 0}/${a.total_questions || 0}`,
          Unanswered: Math.max(
            0,
            Number(a.total_questions || 0) - Number(a.answered_count || 0),
          ),
          "Duration Taken":
            a.status === "in_progress"
              ? "-"
              : formatDuration(
                a.time_taken_seconds,
                a.started_at,
                a.submitted_at,
              ),
          "MCQ Score": Number(a.mcq_score),
          "Written Score": Number(a.written_score),
          "Obtained Marks": Number(a.obtained_marks),
          "Total Marks": Number(a.total_marks),
          "Percentage (%)": Number(a.percentage),
          "Evaluation Status": a.evaluation_status,
          Result: String(a.result_status).toUpperCase(),
          "Tab Switches": a.tab_switch_count,
          "Submitted At": a.submitted_at
            ? moment(a.submitted_at).format("DD-MM-YYYY hh:mm A")
            : "-",
        };

        const attemptQAs = qaByAttemptId.get(a.id) || [];
        for (let i = 0; i < maxQuestionsInAnyAttempt; i += 1) {
          const qa = attemptQAs[i];
          const qNum = i + 1;
          baseRow[`Q${qNum} Question`] = qa ? qa.question_text : "-";
          baseRow[`Q${qNum} User Answer`] = qa ? qa.user_answer : "-";
          baseRow[`Q${qNum} Mark`] = qa ? Number(qa.marks_awarded || 0) : "-";
          baseRow[`Q${qNum} Max Mark`] = qa ? Number(qa.max_marks || 0) : "-";
          baseRow[`Q${qNum} Evaluator Comment`] = qa
            ? qa.evaluator_comment || "-"
            : "-";
        }
        return baseRow;
      });

      const summaryCols = [
        { wch: 8 },
        { wch: 18 },
        { wch: 30 },
        { wch: 18 },
        { wch: 20 },
        { wch: 14 },
        { wch: 22 },
        { wch: 18 },
        { wch: 16 },
        { wch: 20 },
        { wch: 12 },
        { wch: 12 },
        { wch: 14 },
        { wch: 12 },
        { wch: 12 },
        { wch: 14 },
        { wch: 15 },
        { wch: 13 },
        { wch: 15 },
        { wch: 18 },
        { wch: 12 },
        { wch: 14 },
        { wch: 22 },
      ];
      for (let i = 0; i < maxQuestionsInAnyAttempt; i += 1) {
        summaryCols.push(
          { wch: 42 },
          { wch: 42 },
          { wch: 12 },
          { wch: 14 },
          { wch: 28 },
        );
      }

      const wsSummary = XLSX.utils.json_to_sheet(rows);
      wsSummary["!cols"] = summaryCols;

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, wsSummary, "Assessment Results");

      XLSX.writeFile(
        wb,
        `ACTE_Assessment_Results_${moment().format("YYYYMMDD_HHmm")}.xlsx`,
      );
      CommonMessage("success", "Assessment results exported!");
    } catch (err) {
      CommonMessage(
        "error",
        err?.response?.data?.message || "Failed to export assessment results",
      );
    } finally {
      setExportingExcel(false);
    }
  };

  // ---------------- Question Paper Builder Mode ----------------
  if (builderPaperId && canManageAssessments) {
    return (
      <QuestionPaperBuilder
        paperId={builderPaperId}
        onBack={() => {
          setBuilderPaperId(null);
          refreshAll();
        }}
        onUpdated={refreshAll}
      />
    );
  }

  // ---------------- Table Columns (Users Page DataTable Style) ----------------
  const paperTableColumns = [
    {
      header: "S. No.",
      key: "si_no",
      align: "center",
      headerClassName: "w-16",
      render: (_, __, index) => (
        <span className="text-[13px] font-medium text-gray-500">
          {(paperPage - 1) * paperPageSize + index + 1}
        </span>
      ),
    },
    {
      header: "Question Paper",
      key: "title",
      className: "min-w-[230px]",
      render: (text, record) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-[13px] shrink-0 uppercase">
            {(text || "Q").charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold text-gray-800 leading-snug">
              {text}
            </div>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className="ot-test-code-badge">{record.test_code}</span>
              {record.category && (
                <span className="ot-badge ot-badge-sky">{record.category}</span>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: "Audience",
      key: "audience_type",
      render: (val) =>
        val === "both" ? (
          <span className="ot-badge ot-badge-violet">
            <span className="ot-badge-dot" />
            CRM & Candidates
          </span>
        ) : val === "crm_user" ? (
          <span className="ot-badge ot-badge-teal">
            <span className="ot-badge-dot" />
            CRM Users
          </span>
        ) : (
          <span className="ot-badge ot-badge-sky">
            <span className="ot-badge-dot" />
            Candidates
          </span>
        ),
    },
    {
      header: "Structure",
      key: "structure",
      render: (_, r) => (
        <div className="text-[12.5px] leading-snug">
          <div className="text-gray-800 font-medium">
            {r.section_count} Sections • {r.question_count} Qs
          </div>
          <div className="text-[11.5px] text-gray-500 mt-0.5">
            MCQ: {r.mcq_count} | Written: {r.written_count} | {Number(r.total_marks || 0)} Marks
          </div>
        </div>
      ),
    },
    {
      header: "Config",
      key: "config",
      render: (_, r) => (
        <div className="text-[12.5px] leading-snug">
          <div className="text-gray-700 font-medium">
            {r.duration_minutes} Mins
          </div>
          <div className="text-[11.5px] text-gray-500 mt-0.5">
            Pass: {Number(r.pass_percentage || 0)}%
          </div>
        </div>
      ),
    },
    {
      header: "Status",
      key: "status",
      render: (val, r) => {
        const statusStyles =
          val === "published"
            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
            : val === "closed"
              ? "bg-rose-50 text-rose-700 border-rose-200"
              : "bg-slate-50 text-slate-600 border-slate-200";
        return (
          <select
            value={val}
            onChange={(e) => handleStatusChange(r.id, e.target.value)}
            className={`text-[12px] font-semibold px-2.5 py-1.5 rounded-lg border outline-none cursor-pointer transition-colors ${statusStyles}`}
            aria-label={`Change status for ${r.title}`}
          >
            {PAPER_STATUS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.name}
              </option>
            ))}
          </select>
        );
      },
    },
    {
      header: "Attempts",
      key: "attempt_count",
      align: "center",
      render: (val, r) => (
        <div className="flex flex-col items-center gap-1">
          <span className="text-[13.5px] font-semibold text-gray-800">
            {val || 0}
          </span>
          {Number(r.pending_review_count) > 0 && (
            <span className="ot-badge ot-badge-amber">
              <span className="ot-badge-dot" />
              {r.pending_review_count} Pending
            </span>
          )}
        </div>
      ),
    },
  ];

  const attemptTableColumns = [
    {
      header: "S. No.",
      key: "si_no",
      align: "center",
      headerClassName: "w-16",
      render: (_, __, index) => (
        <span className="text-[13px] font-medium text-gray-500">
          {(attemptPage - 1) * attemptPageSize + index + 1}
        </span>
      ),
    },
    ...(canManageAssessments
      ? [
        {
          header: "Participant",
          key: "participant",
          className: "min-w-[230px]",
          render: (_, r) => {
            const displayName =
              r.participant_type === "crm_user"
                ? r.crm_view_user_id
                  ? `${r.crm_view_user_id} - ${r.crm_user_name || r.participant_name}`
                  : r.crm_user_name || r.participant_name
                : r.participant_name;
            const initialSource =
              r.participant_type === "crm_user"
                ? r.crm_user_name || r.participant_name
                : r.participant_name;
            return (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-[13px] shrink-0 uppercase">
                  {(initialSource || "U").charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-gray-800 leading-snug">
                    {displayName}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span
                      className={`ot-badge ${r.participant_type === "crm_user"
                        ? "ot-badge-teal"
                        : "ot-badge-violet"
                        }`}
                    >
                      <span className="ot-badge-dot" />
                      {r.participant_type === "crm_user"
                        ? "CRM User"
                        : "Candidate"}
                    </span>
                    {r.applied_position && (
                      <span className="ot-badge ot-badge-slate">
                        {r.applied_position}
                      </span>
                    )}
                    {Number(r.extra_attempts_granted) > 0 && (
                      <span className="ot-badge ot-badge-indigo">
                        +{r.extra_attempts_granted} Retake
                      </span>
                    )}
                  </div>
                  {r.participant_phone && (
                    <div className="text-[11.5px] text-gray-500 mt-0.5">
                      {r.participant_phone}
                    </div>
                  )}
                </div>
              </div>
            );
          },
        },
      ]
      : [
        {
          header: "User",
          key: "participant_user",
          render: (_, r) => {
            const displayName = r.crm_view_user_id
              ? `${r.crm_view_user_id} - ${r.crm_user_name || r.participant_name}`
              : r.crm_user_name || r.participant_name;
            return (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-[13px] shrink-0 uppercase">
                  {(r.crm_user_name || r.participant_name || "U").charAt(0)}
                </div>
                <div>
                  <div className="text-[13.5px] font-semibold text-gray-800">
                    {displayName}
                  </div>
                  {r.participant_phone && (
                    <div className="text-[11.5px] text-gray-500 mt-0.5">
                      {r.participant_phone}
                    </div>
                  )}
                </div>
              </div>
            );
          },
        },
      ]),
    {
      header: "Branch",
      key: "branch_name",
      render: (val) =>
        val ? (
          <span className="ot-badge ot-badge-slate">{val}</span>
        ) : (
          <span className="text-[12.5px] text-gray-400">-</span>
        ),
    },
    {
      header: "Question Paper",
      key: "paper",
      render: (_, r) => (
        <div className="text-[12.5px] leading-snug">
          <div className="font-semibold text-gray-800">{r.paper_title}</div>
          <div className="text-[11.5px] text-gray-500 mt-0.5">
            {r.attempt_code} • {r.test_code}
          </div>
        </div>
      ),
    },
    {
      header: "Score Breakdown",
      key: "score",
      render: (_, r) => {
        const formatNum = (val) => {
          const n = Number(val || 0);
          return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
        };
        const obtained = Number(r.obtained_marks || 0);
        const total = Number(r.total_marks || 0);
        const pct = Math.min(100, Math.max(0, Number(r.percentage || 0)));
        const totalQs = Number(r.total_questions || 0);
        const answeredQs = Number(r.answered_count || 0);
        const unansweredQs = Math.max(0, totalQs - answeredQs);

        const isPass = r.result_status === "pass";
        const isFail = r.result_status === "fail";
        const pctBadgeClass = isPass
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : isFail
            ? "bg-rose-50 text-rose-700 border-rose-200"
            : "bg-indigo-50 text-indigo-700 border-indigo-200";
        const barColor = isPass
          ? "#10b981"
          : isFail
            ? "#f43f5e"
            : "#6366f1";

        return (
          <div className="min-w-[190px] py-0.5 flex flex-col gap-1.5">
            {/* Total score & percentage */}
            <div className="flex items-center justify-between gap-2">
              <div className="text-[13px] leading-none">
                <span className="font-bold text-gray-900">
                  {formatNum(obtained)}
                </span>
                <span className="text-gray-400 font-medium">
                  {" "}/ {formatNum(total)}
                </span>
                <span className="text-[11px] text-gray-400 ml-1">marks</span>
              </div>
              <span
                className={`text-[11px] font-semibold px-1.5 py-0.5 rounded border leading-none ${pctBadgeClass}`}
              >
                {formatNum(pct)}%
              </span>
            </div>

            {/* Visual score bar */}
            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${pct}%`, backgroundColor: barColor }}
              />
            </div>

            {/* MCQ & Written marks pills */}
            <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
              <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-100 font-medium">
                MCQ: <b>{formatNum(r.mcq_score)}</b>
              </span>
              <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-100 font-medium">
                Written: <b>{formatNum(r.written_score)}</b>
              </span>
            </div>

            {/* Plain-English question counts */}
            <div className="text-[11px] text-gray-500 flex items-center gap-1.5 flex-wrap">
              <span>
                <b className="text-emerald-700">{answeredQs}</b> answered
              </span>
              <span className="text-gray-300">•</span>
              <span>
                <b className={unansweredQs > 0 ? "text-amber-600" : "text-gray-500"}>
                  {unansweredQs}
                </b>{" "}
                skipped
              </span>
              <span className="text-gray-400">of {totalQs}</span>
            </div>
          </div>
        );
      },
    },
    {
      header: "Evaluation",
      key: "evaluation_status",
      render: (val, r) =>
        r.status === "in_progress" ? (
          <span className="ot-badge ot-badge-amber">
            <span className="ot-badge-dot" />
            In Progress
          </span>
        ) : val === "pending_review" ? (
          <span className="ot-badge ot-badge-amber">
            <span className="ot-badge-dot" />
            Pending Review
          </span>
        ) : val === "evaluated" ? (
          <span className="ot-badge ot-badge-sky">
            <span className="ot-badge-dot" />
            Evaluated
          </span>
        ) : (
          <span className="ot-badge ot-badge-emerald">
            <span className="ot-badge-dot" />
            Auto-Evaluated
          </span>
        ),
    },
    {
      header: "Result",
      key: "result_status",
      align: "center",
      render: (val) =>
        val === "pass" ? (
          <span className="ot-badge ot-badge-emerald">PASS</span>
        ) : val === "fail" ? (
          <span className="ot-badge ot-badge-rose">FAIL</span>
        ) : (
          <span className="ot-badge ot-badge-slate">PENDING</span>
        ),
    },
    {
      header: "Submitted",
      key: "submitted_at",
      render: (_, r) => {
        const isAutoTabLimit =
          r.status === "auto_submitted" && Number(r.tab_switch_count) >= 3;
        return (
          <div className="text-[12px] text-gray-600 leading-snug">
            <div>
              {r.submitted_at
                ? moment(r.submitted_at).format("DD MMM YYYY, hh:mm A")
                : "-"}
            </div>
            {r.status !== "in_progress" && (
              <div className="text-[11.5px] text-gray-500 mt-0.5">
                Duration:{" "}
                <span className="font-medium text-gray-700">
                  {formatDuration(
                    r.time_taken_seconds,
                    r.started_at,
                    r.submitted_at,
                  )}
                </span>
              </div>
            )}
            {Number(r.tab_switch_count) > 0 && (
              <div className="mt-1">
                <Tooltip
                  title={
                    isAutoTabLimit
                      ? `Auto-Submitted due to ${r.tab_switch_count} tab switches`
                      : `${r.tab_switch_count} tab switch(es) recorded`
                  }
                >
                  <span
                    className={`ot-badge ${isAutoTabLimit ? "ot-badge-rose" : "ot-badge-amber"
                      }`}
                  >
                    {isAutoTabLimit
                      ? `Auto · ${r.tab_switch_count} Tab Switches`
                      : `${r.tab_switch_count} Tab Switches`}
                  </span>
                </Tooltip>
              </div>
            )}
          </div>
        );
      },
    },
  ];

  const paperSourceForDropdowns =
    allPaperOptions.length > 0 ? allPaperOptions : papers;

  const myPaperOptionsSource = canManageAssessments
    ? paperSourceForDropdowns.map((p) => ({ id: String(p.id), name: p.title }))
    : Array.from(
      new Map(
        attempts.map((a) => [String(a.paper_id), a.paper_title]),
      ).entries(),
    ).map(([id, name]) => ({ id, name }));

  const paperFilterOptions = [
    { id: "all", name: "All Question Papers" },
    ...myPaperOptionsSource,
  ];

  const publicPortalUrl = `${window.location.origin}/online-test`;

  const isInitialPageLoading =
    statsLoading &&
    (canManageAssessments ? !papersInitialized : !attemptsInitialized);

  if (isInitialPageLoading) {
    return <AssessmentsSkeleton />;
  }

  return (
    <div className="ot-container">
      {/* Executive Header Card (NewReports Style) */}
      <div className="ot-header-card">
        <div className="ot-header-left">
          <div className="ot-header-icon-box">
            <MdOutlineQuiz />
          </div>
          <div>
            <h2 className="ot-header-title">
              {canManageAssessments
                ? "Online Assessments & Interview Tests"
                : "My Assessment Results"}
            </h2>
            <p className="ot-header-subtitle">
              {canManageAssessments
                ? "Build section-wise question papers (MCQ & Written)."
                : "Track your assessment evaluation results and score breakdown"}
            </p>
          </div>
        </div>

        <div className="ot-header-actions">
          {canManageAssessments && (
            <div className="ot-portal-link-pill">
              <span>Candidate Portal</span>
              <strong>/online-test</strong>
              <Tooltip title="Copy Candidate Portal Link">
                <Button
                  size="small"
                  className="ot-hero-icon-btn"
                  icon={<FiCopy size={13} />}
                  onClick={() =>
                    copyLink(publicPortalUrl, "Public Candidate Portal Link")
                  }
                />
              </Tooltip>
              <Tooltip title="Open Candidate Portal">
                <Button
                  size="small"
                  className="ot-hero-icon-btn"
                  icon={<FiExternalLink size={13} />}
                  onClick={() => window.open(publicPortalUrl, "_blank")}
                />
              </Tooltip>
            </div>
          )}

          <Tooltip title="Refresh Data">
            <Button
              className="ot-hero-icon-btn"
              style={{ width: 38, height: 38, minWidth: 38 }}
              onClick={refreshAll}
              icon={<RedoOutlined spin={isRefreshing} />}
            />
          </Tooltip>

          {canManageAssessments && (
            <Button
              type="primary"
              icon={<FiPlus />}
              className="ot-btn-hero-white"
              style={{ height: 38, padding: "0 16px" }}
              onClick={openCreatePaper}
            >
              Create Question Paper
            </Button>
          )}
        </div>
      </div>

      {/* Overview Header & Date Range Filter */}
      <div className="ot-overview-bar">
        <div>
          <h3 className="ot-overview-heading">Overview</h3>
          <p className="ot-overview-caption">
            {canManageAssessments
              ? "Assessment summary and attempt metrics for the selected period"
              : "Your personal assessment activity for the selected period"}
          </p>
        </div>
        <CommonMuiCustomDatePicker
          label="Filter by Attempt Date"
          width="270px"
          value={selectedDates}
          onDateChange={(dates) => {
            const nextDates = Array.isArray(dates) ? dates : ["", ""];
            const nextStart = nextDates[0] || "";
            const nextEnd = nextDates[1] || "";
            setSelectedDates([nextStart, nextEnd]);
            if (attemptSearchTimerRef.current) {
              clearTimeout(attemptSearchTimerRef.current);
            }
            const nextFilters = {
              ...attemptFilters,
              start_date: nextStart,
              end_date: nextEnd,
            };
            setAttemptFilters(nextFilters);
            setAttemptPage(1);
            loadStats(nextStart, nextEnd);
            loadAttempts(nextFilters, 1, attemptPageSize);
          }}
        />
      </div>

      {/* KPI Summary Cards (Global for Managers, Own-Data for Regular Users) */}
      {statsLoading ? (
        <StatsGridSkeleton count={canManageAssessments ? 4 : 3} />
      ) : (
        <div className="ot-stats-grid">
          {canManageAssessments ? (
            <>
              <div className="ot-kpi-card ot-theme-indigo">
                <div className="ot-kpi-top">
                  <div>
                    <div className="ot-kpi-label">Question Papers</div>
                    <div className="ot-kpi-value">{stats.total_papers}</div>
                  </div>
                  <div className="ot-kpi-icon">
                    <FiFileText />
                  </div>
                </div>
                <div className="ot-kpi-bottom">
                  <span className="ot-kpi-pill">
                    {stats.published_papers} Published
                  </span>
                  <span>{stats.draft_papers} Draft</span>
                </div>
              </div>

              <div className="ot-kpi-card ot-theme-sky">
                <div className="ot-kpi-top">
                  <div>
                    <div className="ot-kpi-label">Total Test Attempts</div>
                    <div className="ot-kpi-value">{stats.total_attempts}</div>
                  </div>
                  <div className="ot-kpi-icon">
                    <FiUsers />
                  </div>
                </div>
                <div className="ot-kpi-bottom">
                  <span className="ot-kpi-pill">
                    {stats.candidate_attempts} Candidates
                  </span>
                  <span>{stats.crm_user_attempts} CRM Users</span>
                </div>
              </div>

              <div className="ot-kpi-card ot-theme-amber">
                <div className="ot-kpi-top">
                  <div>
                    <div className="ot-kpi-label">Pending Evaluations</div>
                    <div className="ot-kpi-value">
                      {stats.pending_evaluations}
                    </div>
                  </div>
                  <div className="ot-kpi-icon">
                    <FiClock />
                  </div>
                </div>
                <div className="ot-kpi-bottom">
                  <span className="ot-kpi-pill">Written Review</span>
                  <span>Manual grading queue</span>
                </div>
              </div>

              <div className="ot-kpi-card ot-theme-emerald">
                <div className="ot-kpi-top">
                  <div>
                    <div className="ot-kpi-label">Overall Pass Rate</div>
                    <div className="ot-kpi-value">{stats.pass_rate}%</div>
                  </div>
                  <div className="ot-kpi-icon">
                    <FiAward />
                  </div>
                </div>
                <div className="ot-kpi-bottom">
                  <span className="ot-kpi-pill">Evaluated</span>
                  <span>Qualified percentage</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="ot-kpi-card ot-theme-sky">
                <div className="ot-kpi-top">
                  <div>
                    <div className="ot-kpi-label">My Attempts</div>
                    <div className="ot-kpi-value">{stats.total_attempts}</div>
                  </div>
                  <div className="ot-kpi-icon">
                    <FiUsers />
                  </div>
                </div>
                <div className="ot-kpi-bottom">
                  <span className="ot-kpi-pill">Personal</span>
                  <span>Total tests taken</span>
                </div>
              </div>

              <div className="ot-kpi-card ot-theme-amber">
                <div className="ot-kpi-top">
                  <div>
                    <div className="ot-kpi-label">Pending Reviews</div>
                    <div className="ot-kpi-value">
                      {stats.pending_evaluations}
                    </div>
                  </div>
                  <div className="ot-kpi-icon">
                    <FiClock />
                  </div>
                </div>
                <div className="ot-kpi-bottom">
                  <span className="ot-kpi-pill">Written Answers</span>
                  <span>Awaiting evaluation</span>
                </div>
              </div>

              <div className="ot-kpi-card ot-theme-emerald">
                <div className="ot-kpi-top">
                  <div>
                    <div className="ot-kpi-label">My Pass Rate</div>
                    <div className="ot-kpi-value">{stats.pass_rate}%</div>
                  </div>
                  <div className="ot-kpi-icon">
                    <FiAward />
                  </div>
                </div>
                <div className="ot-kpi-bottom">
                  <span className="ot-kpi-pill">Evaluated</span>
                  <span>Personal score rate</span>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Main Content Card with NewReports Segmented Pill Tabs */}
      <div className="ot-main-card">
        <div className="ot-tabs-toolbar">
          <div className="ot-preset-tabs">
            {canManageAssessments && (
              <button
                type="button"
                className={`ot-preset-tab ${activeTab === "papers" ? "active" : ""
                  }`}
                onClick={() => setActiveTab("papers")}
              >
                <FiLayers size={14} />
                <span>Question Papers</span>
                <span className="ot-tab-count-badge">{papersTotal}</span>
              </button>
            )}

            <button
              type="button"
              className={`ot-preset-tab ${activeTab === "evaluations" ? "active" : ""
                }`}
              onClick={() => setActiveTab("evaluations")}
            >
              <FiCheckCircle size={14} />
              <span>
                {canManageAssessments ? "Results & Evaluations" : "My Results"}
              </span>
              <span
                className={`ot-tab-count-badge ${canManageAssessments && stats.pending_evaluations > 0
                  ? "amber"
                  : ""
                  }`}
              >
                {canManageAssessments && stats.pending_evaluations > 0
                  ? `${stats.pending_evaluations} Pending`
                  : attemptsTotal}
              </span>
            </button>
          </div>

          {canManageAssessments && activeTab === "evaluations" && (
            <Space>
              <Button
                icon={<FiRepeat />}
                className="ot-btn-outline"
                onClick={openManualRetakeDrawer}
              >
                Grant Retake
              </Button>
              <Button
                icon={<FiDownload />}
                className="ot-btn-outline"
                loading={exportingExcel}
                onClick={exportAttemptsToExcel}
              >
                Export Excel
              </Button>
            </Space>
          )}
        </div>

        {/* TAB 1: QUESTION PAPERS (Admin / Assessment Manager Only) */}
        {canManageAssessments && activeTab === "papers" && (
          <div>
            <div className="ot-filter-bar">
              <div className="ot-filter-group">
                <div style={{ width: 250 }}>
                  <CommonInputField
                    label="Search Papers"
                    placeholder="Title, code, category..."
                    disableAutoCapitalize={true}
                    startAdornment={
                      <FiSearch color="#94a3b8" style={{ marginRight: 6 }} />
                    }
                    value={paperFilters.search}
                    onChange={(e) => {
                      const next = {
                        ...paperFilters,
                        search: e.target.value,
                      };
                      setPaperFilters(next);
                      debouncedLoadPapers(next);
                    }}
                  />
                </div>
                <CommonSelectField
                  label="Status"
                  width="160px"
                  showLabelStatus="Name"
                  value={paperFilters.status}
                  options={STATUS_FILTER_OPTIONS}
                  onChange={(e) => {
                    if (paperSearchTimerRef.current) {
                      clearTimeout(paperSearchTimerRef.current);
                    }
                    const next = { ...paperFilters, status: e.target.value };
                    setPaperFilters(next);
                    setPaperPage(1);
                    loadPapers(next, 1, paperPageSize);
                  }}
                />
                <CommonSelectField
                  label="Audience"
                  width="200px"
                  showLabelStatus="Name"
                  value={paperFilters.audience_type}
                  options={AUDIENCE_FILTER_OPTIONS}
                  onChange={(e) => {
                    if (paperSearchTimerRef.current) {
                      clearTimeout(paperSearchTimerRef.current);
                    }
                    const next = {
                      ...paperFilters,
                      audience_type: e.target.value,
                    };
                    setPaperFilters(next);
                    setPaperPage(1);
                    loadPapers(next, 1, paperPageSize);
                  }}
                />
              </div>

              {(paperFilters.search ||
                paperFilters.status !== "all" ||
                paperFilters.audience_type !== "all") && (
                  <Button
                    className="ot-clear-btn"
                    onClick={() => {
                      if (paperSearchTimerRef.current) {
                        clearTimeout(paperSearchTimerRef.current);
                      }
                      const reset = {
                        search: "",
                        status: "all",
                        audience_type: "all",
                      };
                      setPaperFilters(reset);
                      setPaperPage(1);
                      loadPapers(reset, 1, paperPageSize);
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
            </div>

            <div className="rounded-xl border border-gray-100 overflow-hidden bg-white">
              <DataTable
                columns={paperTableColumns}
                data={papers}
                isLoading={papersLoading}
                emptyMessage="No question papers found"
                extraActions={(r) => (
                  <>
                    <Tooltip title="Manage Questions">
                      <button
                        type="button"
                        onClick={() => setBuilderPaperId(r.id)}
                        className="h-8 w-8 hover:bg-indigo-50 rounded-lg text-indigo-600 flex items-center justify-center transition-colors"
                      >
                        <FiLayers size={15} />
                      </button>
                    </Tooltip>
                    <Tooltip title="Copy Candidate Link">
                      <button
                        type="button"
                        onClick={() =>
                          copyLink(
                            `${window.location.origin}/online-test/${r.test_code}`,
                            "Candidate Test Link",
                          )
                        }
                        className="h-8 w-8 hover:bg-slate-100 rounded-lg text-slate-600 flex items-center justify-center transition-colors"
                      >
                        <FiCopy size={15} />
                      </button>
                    </Tooltip>
                    <Tooltip title="Duplicate Paper">
                      <button
                        type="button"
                        onClick={() => handleDuplicatePaper(r.id)}
                        className="h-8 w-8 hover:bg-teal-50 rounded-lg text-teal-600 flex items-center justify-center transition-colors"
                      >
                        <FiClipboard size={15} />
                      </button>
                    </Tooltip>
                  </>
                )}
                onEdit={(r) => openEditPaper(r)}
                onDelete={(r) =>
                  setDeleteModal({
                    open: true,
                    type: "paper",
                    id: r.id,
                    title: "Delete Question Paper",
                    itemName: r.title,
                    content:
                      "Permanently delete this paper, its sections, questions, and attempts?",
                    warningText: "",
                    loading: false,
                  })
                }
                pagination={{
                  current: paperPage,
                  pageSize: paperPageSize,
                  total: papersTotal,
                  onChange: (page) => {
                    setPaperPage(page);
                    loadPapers(paperFilters, page, paperPageSize);
                  },
                  onPageSizeChange: (limit) => {
                    setPaperPage(1);
                    setPaperPageSize(limit);
                    loadPapers(paperFilters, 1, limit);
                  },
                }}
              />
            </div>
          </div>
        )}

        {/* TAB 2: RESULTS & EVALUATIONS */}
        {activeTab === "evaluations" && (
          <div>
            <div className="ot-filter-bar">
              <div className="ot-filter-group">
                <div style={{ width: 220 }}>
                  <CommonInputField
                    label="Search Submissions"
                    placeholder="Name, mobile, ID, code..."
                    disableAutoCapitalize={true}
                    startAdornment={
                      <FiSearch color="#94a3b8" style={{ marginRight: 6 }} />
                    }
                    value={attemptFilters.search}
                    onChange={(e) => {
                      const next = {
                        ...attemptFilters,
                        search: e.target.value,
                      };
                      setAttemptFilters(next);
                      debouncedLoadAttempts(next);
                    }}
                  />
                </div>
                <CommonSelectField
                  label="Question Paper"
                  width="210px"
                  showLabelStatus="Name"
                  value={String(attemptFilters.paper_id)}
                  options={paperFilterOptions}
                  onChange={(e) => {
                    if (attemptSearchTimerRef.current) {
                      clearTimeout(attemptSearchTimerRef.current);
                    }
                    const next = {
                      ...attemptFilters,
                      paper_id: e.target.value,
                    };
                    setAttemptFilters(next);
                    setAttemptPage(1);
                    loadAttempts(next, 1, attemptPageSize);
                  }}
                />
                {canManageAssessments && (
                  <CommonSelectField
                    label="Participant Type"
                    width="180px"
                    showLabelStatus="Name"
                    value={attemptFilters.participant_type}
                    options={PARTICIPANT_FILTER_OPTIONS}
                    onChange={(e) => {
                      if (attemptSearchTimerRef.current) {
                        clearTimeout(attemptSearchTimerRef.current);
                      }
                      const next = {
                        ...attemptFilters,
                        participant_type: e.target.value,
                      };
                      setAttemptFilters(next);
                      setAttemptPage(1);
                      loadAttempts(next, 1, attemptPageSize);
                    }}
                  />
                )}
                <CommonSelectField
                  label="Evaluation Status"
                  width="175px"
                  showLabelStatus="Name"
                  value={attemptFilters.evaluation_status}
                  options={EVAL_FILTER_OPTIONS}
                  onChange={(e) => {
                    if (attemptSearchTimerRef.current) {
                      clearTimeout(attemptSearchTimerRef.current);
                    }
                    const next = {
                      ...attemptFilters,
                      evaluation_status: e.target.value,
                    };
                    setAttemptFilters(next);
                    setAttemptPage(1);
                    loadAttempts(next, 1, attemptPageSize);
                  }}
                />
                <CommonSelectField
                  label="Result"
                  width="140px"
                  showLabelStatus="Name"
                  value={attemptFilters.result_status}
                  options={RESULT_FILTER_OPTIONS}
                  onChange={(e) => {
                    if (attemptSearchTimerRef.current) {
                      clearTimeout(attemptSearchTimerRef.current);
                    }
                    const next = {
                      ...attemptFilters,
                      result_status: e.target.value,
                    };
                    setAttemptFilters(next);
                    setAttemptPage(1);
                    loadAttempts(next, 1, attemptPageSize);
                  }}
                />
              </div>

              {(attemptFilters.search ||
                attemptFilters.paper_id !== "all" ||
                attemptFilters.participant_type !== "all" ||
                attemptFilters.evaluation_status !== "all" ||
                attemptFilters.result_status !== "all") && (
                  <Button
                    className="ot-clear-btn"
                    onClick={() => {
                      if (attemptSearchTimerRef.current) {
                        clearTimeout(attemptSearchTimerRef.current);
                      }
                      const reset = {
                        ...attemptFilters,
                        paper_id: "all",
                        participant_type: "all",
                        evaluation_status: "all",
                        result_status: "all",
                        search: "",
                      };
                      setAttemptFilters(reset);
                      setAttemptPage(1);
                      loadAttempts(reset, 1, attemptPageSize);
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
            </div>

            <div className="rounded-xl border border-gray-100 overflow-hidden bg-white">
              <DataTable
                columns={attemptTableColumns}
                data={attempts}
                isLoading={attemptsLoading}
                emptyMessage="No submissions found"
                extraActions={(r) => {
                  const isInProgress = r.status === "in_progress";
                  const isPendingReview =
                    canManageAssessments &&
                    r.evaluation_status === "pending_review" &&
                    !isInProgress;
                  return (
                    <>
                      <Tooltip
                        title={
                          isInProgress
                            ? "Active (In Progress)"
                            : canManageAssessments
                              ? isPendingReview
                                ? "Evaluate Submission"
                                : "Review Submission"
                              : "View Result"
                        }
                      >
                        <button
                          type="button"
                          disabled={isInProgress}
                          onClick={() => {
                            setSelectedAttemptId(r.id);
                            setEvalDrawerOpen(true);
                          }}
                          className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${isInProgress
                            ? "text-gray-300 cursor-not-allowed"
                            : isPendingReview
                              ? "hover:bg-blue-50 text-blue-600"
                              : "hover:bg-orange-50 text-orange-500"
                            }`}
                        >
                          <FiEye size={16} />
                        </button>
                      </Tooltip>
                      {canManageAssessments && (
                        <Tooltip title="Grant Extra Attempt / Retake">
                          <button
                            type="button"
                            onClick={() => openRetakeFromAttempt(r)}
                            className="h-8 w-8 hover:bg-indigo-50 rounded-lg text-indigo-600 flex items-center justify-center transition-colors"
                          >
                            <FiRepeat size={15} />
                          </button>
                        </Tooltip>
                      )}
                    </>
                  );
                }}
                pagination={{
                  current: attemptPage,
                  pageSize: attemptPageSize,
                  total: attemptsTotal,
                  onChange: (page) => {
                    setAttemptPage(page);
                    loadAttempts(attemptFilters, page, attemptPageSize);
                  },
                  onPageSizeChange: (limit) => {
                    setAttemptPage(1);
                    setAttemptPageSize(limit);
                    loadAttempts(attemptFilters, 1, limit);
                  },
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Question Paper Drawer */}
      <Drawer
        title={
          paperForm.id
            ? "Edit Question Paper Settings"
            : "Create New Question Paper"
        }
        open={paperDrawerOpen}
        onClose={() => setPaperDrawerOpen(false)}
        width={650}
        className="ot-drawer"
        destroyOnClose
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button
              className="ot-btn-outline"
              onClick={() => setPaperDrawerOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              loading={paperSaving}
              className="ot-btn-primary"
              onClick={handleSavePaper}
            >
              {paperForm.id ? "Update Paper" : "Create & Add Questions"}
            </Button>
          </div>
        }
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
            marginTop: 6,
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.6fr 1fr",
              gap: 14,
            }}
          >
            <CommonInputField
              label="Question Paper Title"
              required
              placeholder="e.g., Full Stack Developer Technical Test"
              value={paperForm.title}
              error={paperTitleError}
              disableAutoCapitalize={true}
              onChange={(e) => {
                setPaperForm((p) => ({ ...p, title: e.target.value }));
                if (paperTitleError && e.target.value.trim()) {
                  setPaperTitleError("");
                }
              }}
            />
            <CommonInputField
              label="Category / Role"
              placeholder="e.g., React JS / HR / Sales"
              disableAutoCapitalize={true}
              value={paperForm.category}
              onChange={(e) =>
                setPaperForm((p) => ({ ...p, category: e.target.value }))
              }
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.3fr 1fr 1fr",
              gap: 14,
            }}
          >
            <CommonSelectField
              label="Who Can Take This Test?"
              required
              showLabelStatus="Name"
              value={paperForm.audience_type}
              options={AUDIENCE_OPTIONS}
              onChange={(e) =>
                setPaperForm((p) => ({ ...p, audience_type: e.target.value }))
              }
            />
            <CommonInputField
              label="Duration (Minutes)"
              type="number"
              placeholder="30"
              value={paperForm.duration_minutes}
              onChange={(e) =>
                setPaperForm((p) => ({
                  ...p,
                  duration_minutes: e.target.value,
                }))
              }
            />
            <CommonInputField
              label="Pass Percentage (%)"
              type="number"
              placeholder="50"
              value={paperForm.pass_percentage}
              onChange={(e) =>
                setPaperForm((p) => ({
                  ...p,
                  pass_percentage: e.target.value,
                }))
              }
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 14,
            }}
          >
            <CommonInputField
              label="Test Code (Auto if blank)"
              placeholder="e.g., REACT-2026"
              disableAutoCapitalize={true}
              value={paperForm.test_code}
              onChange={(e) =>
                setPaperForm((p) => ({ ...p, test_code: e.target.value }))
              }
            />
            <CommonInputField
              label="Access PIN (Optional)"
              placeholder="Blank for open access"
              disableAutoCapitalize={true}
              value={paperForm.access_code}
              onChange={(e) =>
                setPaperForm((p) => ({ ...p, access_code: e.target.value }))
              }
            />
            <CommonInputField
              label="Max Attempts (0 = Unlimited)"
              type="number"
              placeholder="1"
              value={paperForm.max_attempts}
              onChange={(e) =>
                setPaperForm((p) => ({ ...p, max_attempts: e.target.value }))
              }
            />
          </div>

          <CommonTextArea
            label="Description"
            placeholder={"Type Description"}
            disableAutoCapitalize={true}
            value={paperForm.description}
            onChange={(e) =>
              setPaperForm((p) => ({ ...p, description: e.target.value }))
            }
          />

          <CommonTextArea
            label="Additional Instructions for Test Takers (Optional)"
            placeholder={"Type Additional Instructions"}
            disableAutoCapitalize={true}
            value={paperForm.instructions}
            onChange={(e) =>
              setPaperForm((p) => ({ ...p, instructions: e.target.value }))
            }
          />

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 24,
              background: "#f8fafc",
              padding: "14px 16px",
              borderRadius: 10,
              border: "1px solid #eef0f6",
            }}
          >
            <Space>
              <Switch
                checked={paperForm.show_result_immediately}
                onChange={(chk) =>
                  setPaperForm((p) => ({ ...p, show_result_immediately: chk }))
                }
              />
              <span style={{ fontSize: 13 }}>
                Show Score Immediately After Submit
              </span>
            </Space>
          </div>
        </div>
      </Drawer>

      {/* Evaluation & Answer Sheet Drawer */}
      <AttemptEvaluationDrawer
        attemptId={selectedAttemptId}
        open={evalDrawerOpen}
        onClose={() => setEvalDrawerOpen(false)}
        onEvaluated={refreshAll}
        readOnly={!canManageAssessments}
      />

      {/* Grant Extra Attempt / Retake Drawer */}
      <Drawer
        title="Grant Extra Attempt / Retake"
        open={retakeDrawerOpen}
        onClose={() => setRetakeDrawerOpen(false)}
        width={480}
        className="ot-drawer"
        destroyOnClose
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button
              className="ot-btn-outline"
              onClick={() => setRetakeDrawerOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              icon={<FiRepeat />}
              loading={retakeSaving}
              className="ot-btn-primary"
              onClick={handleGrantExtraAttempt}
            >
              Grant Extra Attempt
            </Button>
          </div>
        }
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 18,
            marginTop: 6,
          }}
        >
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: "12px 14px",
              fontSize: 12.5,
              color: "#475569",
              lineHeight: 1.55,
            }}
          >
            Granting a retake increases the allowed attempts for this specific
            user/candidate without altering the paper limit for others. Any
            stuck in-progress session will be closed so they can start fresh.
          </div>

          {retakeForm.locked ? (
            <div
              style={{
                background: "#f5f7ff",
                border: "1px solid #bfdbfe",
                borderRadius: 12,
                padding: "14px 16px",
              }}
            >
              <div style={{ fontWeight: 700, color: "#0f172a", fontSize: 14 }}>
                {retakeForm.participant_name}
              </div>
              <div
                style={{
                  fontSize: 12.5,
                  color: "#475569",
                  marginTop: 4,
                }}
              >
                {retakeForm.participant_type === "crm_user"
                  ? `CRM User: ${retakeForm.crm_view_user_id
                    ? `${retakeForm.crm_view_user_id} - `
                    : ""
                  }${retakeForm.participant_name || retakeForm.crm_user_id}`
                  : `Candidate Mobile: ${retakeForm.participant_phone}`}
              </div>
              <div
                style={{
                  fontSize: 12.5,
                  color: "#1d4ed8",
                  fontWeight: 600,
                  marginTop: 4,
                }}
              >
                Paper: {retakeForm.paper_title}
              </div>
            </div>
          ) : (
            <>
              <CommonSelectField
                label="Question Paper"
                required
                showLabelStatus="Name"
                value={String(retakeForm.paper_id)}
                options={paperSourceForDropdowns.map((p) => ({
                  id: String(p.id),
                  name: `${p.title} (${p.test_code})`,
                }))}
                onChange={(e) =>
                  setRetakeForm((p) => ({ ...p, paper_id: e.target.value }))
                }
              />

              <CommonSelectField
                label="Participant Type"
                required
                showLabelStatus="Name"
                value={retakeForm.participant_type}
                options={[
                  { id: "crm_user", name: "CRM User" },
                  { id: "candidate", name: "Interview Candidate" },
                ]}
                onChange={(e) =>
                  setRetakeForm((p) => ({
                    ...p,
                    participant_type: e.target.value,
                  }))
                }
                height={"35px"}
                labelFontSize={"11px"}
              />

              {retakeForm.participant_type === "crm_user" ? (
                <CommonMultiSelectField
                  label="Select CRM Users"
                  required
                  value={retakeForm.crm_user_ids}
                  options={crmUsersList}
                  onChange={(e) =>
                    setRetakeForm((p) => ({
                      ...p,
                      crm_user_ids: e.target.value,
                    }))
                  }
                  height={"35px"}
                  labelFontSize={"11px"}
                />
              ) : (
                <CommonInputField
                  label="Candidate Mobile Number(s)"
                  required
                  disableAutoCapitalize={true}
                  placeholder="Enter mobile number (comma-separated for multiple)"
                  value={retakeForm.participant_phone}
                  onChange={(e) =>
                    setRetakeForm((p) => ({
                      ...p,
                      participant_phone: e.target.value,
                    }))
                  }
                  height={"35px"}
                  labelFontSize={"11px"}
                />
              )}
            </>
          )}

          <CommonInputField
            label="Extra Attempts to Grant"
            required
            type="number"
            placeholder="1"
            value={retakeForm.extra_attempts}
            onChange={(e) =>
              setRetakeForm((p) => ({ ...p, extra_attempts: e.target.value }))
            }
            height={"35px"}
            labelFontSize={"11px"}
          />

          <CommonTextArea
            label="Reason (Optional)"
            disableAutoCapitalize={true}
            value={retakeForm.reason}
            onChange={(e) =>
              setRetakeForm((p) => ({ ...p, reason: e.target.value }))
            }
          />
        </div>
      </Drawer>

      {/* CRM Common Delete Confirmation Modal */}
      <CommonDeleteModal
        open={deleteModal.open}
        title={deleteModal.title}
        itemName={deleteModal.itemName}
        content={deleteModal.content}
        warningText={deleteModal.warningText}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        loading={deleteModal.loading}
        onCancel={() =>
          setDeleteModal({
            open: false,
            type: null,
            id: null,
            title: "",
            itemName: "",
            content: "",
            warningText: "",
            loading: false,
          })
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
