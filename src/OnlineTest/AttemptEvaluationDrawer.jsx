import React, { useEffect, useState } from "react";
import { Drawer, Button, Alert, Space } from "antd";
import {
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiUser,
  FiAlertTriangle,
  FiSave,
  FiZap,
} from "react-icons/fi";
import {
  getTestAttemptDetails,
  evaluateTestAttempt,
  autoEvaluateTestAttempt,
} from "../ApiService/action";
import { CommonMessage } from "../Common/CommonMessage";
import CommonInputField from "../Common/CommonInputField";
import CommonTextArea from "../Common/CommonTextArea";
import { EvaluationDrawerSkeleton } from "./OnlineTestSkeletons";
import "./OnlineTest.css";

export default function AttemptEvaluationDrawer({
  attemptId,
  open,
  onClose,
  onEvaluated,
  readOnly = false,
}) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autoEvaluating, setAutoEvaluating] = useState(false);
  const [data, setData] = useState(null);
  const [writtenScores, setWrittenScores] = useState({});
  const [autoEvalDetails, setAutoEvalDetails] = useState({});
  const [overallRemarks, setOverallRemarks] = useState("");

  useEffect(() => {
    if (open && attemptId) {
      loadAttemptDetails();
    }
  }, [open, attemptId]);

  const loadAttemptDetails = async () => {
    setLoading(true);
    setAutoEvalDetails({});
    try {
      const res = await getTestAttemptDetails(attemptId);
      const payload = res?.data?.data;
      setData(payload);
      setOverallRemarks(payload?.attempt?.evaluator_remarks || "");

      const initialWritten = {};
      (payload?.sections || []).forEach((sec) => {
        (sec.questions || []).forEach((q) => {
          if (q.question_type === "written") {
            initialWritten[q.id] = {
              marks_awarded: String(Number(q.marks_awarded || 0)),
              evaluator_comment: q.evaluator_comment || "",
            };
          }
        });
      });
      setWrittenScores(initialWritten);
    } catch (err) {
      CommonMessage(
        "error",
        err?.response?.data?.message || "Failed to load answer sheet",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAutoEvaluate = async () => {
    if (!data?.attempt) return;
    setAutoEvaluating(true);
    try {
      const loginDetails = JSON.parse(
        localStorage.getItem("loginUserDetails") || "{}",
      );
      const res = await autoEvaluateTestAttempt(attemptId, {
        save: true,
        evaluated_by: loginDetails?.user_id || null,
        evaluated_by_name: loginDetails?.user_name || "Auto Evaluator",
      });
      const result = res?.data?.data;
      const evals = result?.evaluations || [];

      if (result?.details) {
        setData(result.details);
      }

      const nextScores = { ...writtenScores };
      const nextDetails = {};

      evals.forEach((item) => {
        nextDetails[item.question_id] = item;
        if (item.auto_evaluated) {
          nextScores[item.question_id] = {
            marks_awarded: String(Number(item.marks_awarded || 0)),
            evaluator_comment: item.evaluator_comment || "",
          };
        }
      });

      setWrittenScores(nextScores);
      setAutoEvalDetails(nextDetails);

      if (result?.auto_evaluated_count > 0) {
        CommonMessage(
          "success",
          `Auto-evaluated & saved ${result.auto_evaluated_count} of ${result.total_written} written answer(s)!`,
        );
        onEvaluated && onEvaluated();
      } else {
        CommonMessage(
          "warning",
          "No matching answer key found for these written questions.",
        );
      }
    } catch (err) {
      CommonMessage(
        "error",
        err?.response?.data?.message || "Failed to auto-evaluate answers",
      );
    } finally {
      setAutoEvaluating(false);
    }
  };

  const handleSaveEvaluation = async () => {
    if (!data?.attempt) return;
    setSaving(true);
    try {
      const loginDetails = JSON.parse(
        localStorage.getItem("loginUserDetails") || "{}",
      );
      const evaluations = Object.entries(writtenScores).map(([qId, val]) => ({
        question_id: Number(qId),
        marks_awarded: Number(val.marks_awarded || 0),
        evaluator_comment: val.evaluator_comment || "",
      }));

      await evaluateTestAttempt(attemptId, {
        evaluations,
        evaluator_remarks: overallRemarks,
        evaluated_by: loginDetails?.user_id || null,
        evaluated_by_name: loginDetails?.user_name || "Reviewer",
      });

      CommonMessage("success", "Evaluation saved & score recalculated!");
      await loadAttemptDetails();
      onEvaluated && onEvaluated();
    } catch (err) {
      CommonMessage(
        "error",
        err?.response?.data?.message || "Failed to save evaluation",
      );
    } finally {
      setSaving(false);
    }
  };

  const attempt = data?.attempt;
  const sections = data?.sections || [];
  const hasWritten = sections.some((s) =>
    (s.questions || []).some((q) => q.question_type === "written"),
  );

  const allQuestions = sections.flatMap((s) => s.questions || []);
  const totalQuestions =
    allQuestions.length || Number(attempt?.total_questions || 0);
  const answeredCount =
    allQuestions.length > 0
      ? allQuestions.filter((q) =>
        q.question_type === "mcq"
          ? Boolean(q.selected_option_id)
          : Boolean(String(q.written_answer || "").trim()),
      ).length
      : Number(attempt?.answered_count || 0);
  const unansweredCount = Math.max(0, totalQuestions - answeredCount);

  const getResolvedDurationSeconds = () => {
    const recorded = Number(attempt?.time_taken_seconds || 0);
    if (recorded > 0) return recorded;
    if (attempt?.started_at && attempt?.submitted_at) {
      const diff = Math.floor(
        (new Date(attempt.submitted_at).getTime() -
          new Date(attempt.started_at).getTime()) /
        1000,
      );
      if (Number.isFinite(diff) && diff > 0) return diff;
    }
    return 0;
  };

  const formatTime = (secs = 0) => {
    const safeSecs = Math.max(0, Number(secs || 0));
    const hrs = Math.floor(safeSecs / 3600);
    const mins = Math.floor((safeSecs % 3600) / 60);
    const rem = safeSecs % 60;
    if (hrs > 0) return `${hrs}h ${mins}m ${rem}s`;
    return `${mins}m ${rem}s`;
  };

  const getKeywordMatchInfo = (q) => {
    if (readOnly) return null;
    const live = autoEvalDetails[q.id];
    if (live?.auto_evaluated) return live;

    const comment = String(q.evaluator_comment || "").trim();
    const headerMatch = comment.match(
      /^Auto-evaluated:\s*(\d+)\/(\d+)\s*keywords?\s*matched\s*\((\d+)%\)\.?/i,
    );
    if (!headerMatch) return null;

    const matchedMatch = comment.match(/Matched:\s*([^.]+)\.?/i);
    const missingMatch = comment.match(/Missing:\s*([^.]+)\.?/i);

    const parseList = (raw) =>
      raw
        ? raw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    return {
      auto_evaluated: true,
      matched_keywords: parseList(matchedMatch?.[1]),
      missing_keywords: parseList(missingMatch?.[1]),
      matched_count: Number(headerMatch[1]),
      total_keywords: Number(headerMatch[2]),
      match_percentage: Number(headerMatch[3]),
      marks_awarded: Number(q.marks_awarded || 0),
      max_marks: Number(q.marks || 0),
    };
  };

  return (
    <Drawer
      title={
        attempt
          ? `Answer Sheet: ${attempt.participant_type === "crm_user" &&
            attempt.crm_view_user_id
            ? `${attempt.crm_view_user_id} - ${attempt.crm_user_name || attempt.participant_name}`
            : attempt.participant_name
          } (${attempt.attempt_code})`
          : "Answer Sheet & Evaluation"
      }
      open={open}
      onClose={onClose}
      width={860}
      destroyOnClose
      className="ot-drawer"
      extra={
        !readOnly &&
        hasWritten && (
          <Space>
            <Button
              icon={<FiZap />}
              loading={autoEvaluating}
              onClick={handleAutoEvaluate}
            >
              Auto Evaluate
            </Button>
            <Button
              type="primary"
              icon={<FiSave />}
              loading={saving}
              onClick={handleSaveEvaluation}
              className="ot-btn-primary"
            >
              Save Evaluation
            </Button>
          </Space>
        )
      }
    >
      {loading || !attempt ? (
        <EvaluationDrawerSkeleton />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Participant & Score Header */}
          {(() => {
            const fmtNum = (val) => {
              const n = Number(val || 0);
              return Number.isInteger(n)
                ? String(n)
                : n.toFixed(1).replace(/\.0$/, "");
            };
            const obtained = Number(attempt.obtained_marks || 0);
            const total = Number(attempt.total_marks || 0);
            const pct = Math.min(100, Math.max(0, Number(attempt.percentage || 0)));
            const isPass = attempt.result_status === "pass";
            const isFail = attempt.result_status === "fail";
            const accentColor = isPass
              ? "#10b981"
              : isFail
                ? "#e11d48"
                : "#f59e0b";
            const tabCount = Number(attempt.tab_switch_count || 0);

            const displayName =
              attempt.participant_type === "crm_user" && attempt.crm_view_user_id
                ? `${attempt.crm_view_user_id} - ${attempt.crm_user_name || attempt.participant_name}`
                : attempt.participant_name;

            const statLabelStyle = {
              fontSize: 11.5,
              color: "#64748b",
              fontWeight: 500,
              marginTop: 4,
              whiteSpace: "nowrap",
            };

            const statValueStyle = {
              fontSize: 18,
              fontWeight: 700,
              color: "#0f172a",
              lineHeight: 1.2,
              whiteSpace: "nowrap",
            };

            const statSubStyle = {
              fontSize: 12.5,
              fontWeight: 500,
              color: "#94a3b8",
            };

            const dividerStyle = {
              borderLeft: "1px solid #e2e8f0",
              paddingLeft: 18,
            };

            return (
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderTop: `3px solid ${accentColor}`,
                  borderRadius: 12,
                  padding: "18px 20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                  boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
                }}
              >
                {/* Top row: identity & status */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <FiUser size={16} color="#2563eb" />
                      <span
                        style={{
                          fontSize: 16.5,
                          fontWeight: 700,
                          color: "#0f172a",
                        }}
                      >
                        {displayName}
                      </span>
                      <span
                        className={`ot-badge ${
                          attempt.participant_type === "crm_user"
                            ? "ot-badge-teal"
                            : "ot-badge-violet"
                        }`}
                      >
                        {attempt.participant_type === "crm_user"
                          ? "CRM User"
                          : "Candidate"}
                      </span>
                      {attempt.branch_name && (
                        <span className="ot-badge ot-badge-slate">
                          {attempt.branch_name}
                        </span>
                      )}
                      {attempt.applied_position && (
                        <span className="ot-badge ot-badge-sky">
                          {attempt.applied_position}
                        </span>
                      )}
                    </div>
                    <div
                      style={{ fontSize: 12.5, color: "#64748b", marginTop: 5 }}
                    >
                      {attempt.participant_phone && (
                        <>
                          {attempt.participant_phone}
                          <span style={{ margin: "0 6px", color: "#cbd5e1" }}>
                            •
                          </span>
                        </>
                      )}
                      <span style={{ color: "#334155", fontWeight: 500 }}>
                        {attempt.paper_title}
                      </span>
                    </div>
                  </div>

                  <div>
                    {isPass ? (
                      <span
                        className="ot-badge ot-badge-emerald"
                        style={{
                          fontSize: 12.5,
                          fontWeight: 700,
                          padding: "5px 12px",
                        }}
                      >
                        PASSED • {fmtNum(pct)}%
                      </span>
                    ) : isFail ? (
                      <span
                        className="ot-badge ot-badge-rose"
                        style={{
                          fontSize: 12.5,
                          fontWeight: 700,
                          padding: "5px 12px",
                        }}
                      >
                        FAILED • {fmtNum(pct)}%
                      </span>
                    ) : (
                      <span
                        className="ot-badge ot-badge-amber"
                        style={{
                          fontSize: 12.5,
                          fontWeight: 700,
                          padding: "5px 12px",
                        }}
                      >
                        PENDING REVIEW
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div
                  style={{
                    width: "100%",
                    height: 6,
                    background: "#f1f5f9",
                    borderRadius: 999,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: "100%",
                      background: accentColor,
                      borderRadius: 999,
                      transition: "width 0.3s ease",
                    }}
                  />
                </div>

                {/* Single clean divider-separated stats strip */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1.1fr 0.85fr 0.95fr 1.15fr 1.15fr",
                    gap: 12,
                    alignItems: "center",
                    paddingTop: 2,
                  }}
                >
                  <div>
                    <div style={statValueStyle}>
                      {fmtNum(obtained)}{" "}
                      <span style={statSubStyle}>/ {fmtNum(total)}</span>
                    </div>
                    <div style={statLabelStyle}>Total Score</div>
                  </div>

                  <div style={dividerStyle}>
                    <div style={{ ...statValueStyle, color: "#0369a1" }}>
                      {fmtNum(attempt.mcq_score)}
                    </div>
                    <div style={statLabelStyle}>MCQ Marks</div>
                  </div>

                  <div style={dividerStyle}>
                    <div style={{ ...statValueStyle, color: "#6d28d9" }}>
                      {fmtNum(attempt.written_score)}
                    </div>
                    <div style={statLabelStyle}>Written Marks</div>
                  </div>

                  <div style={dividerStyle}>
                    <div style={statValueStyle}>
                      <span style={{ color: "#15803d" }}>{answeredCount}</span>{" "}
                      <span style={statSubStyle}>/ {totalQuestions}</span>
                    </div>
                    <div style={statLabelStyle}>
                      Answered
                      {unansweredCount > 0 && (
                        <span style={{ color: "#d97706", marginLeft: 5 }}>
                          ({unansweredCount} skipped)
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={dividerStyle}>
                    <div style={statValueStyle}>
                      {formatTime(getResolvedDurationSeconds())}
                      {attempt.duration_minutes ? (
                        <span style={{ ...statSubStyle, marginLeft: 4 }}>
                          / {attempt.duration_minutes}m
                        </span>
                      ) : null}
                    </div>
                    <div
                      style={{
                        ...statLabelStyle,
                        color: tabCount > 0 ? "#dc2626" : "#64748b",
                      }}
                    >
                      Duration • {tabCount} switch{tabCount === 1 ? "" : "es"}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {attempt.status === "auto_submitted" &&
            Number(attempt.tab_switch_count) >= 3 && (
              <Alert
                type="error"
                showIcon
                message={`This assessment was auto-submitted after ${attempt.tab_switch_count} tab switches.`}
              />
            )}

          {!readOnly &&
            hasWritten &&
            attempt.evaluation_status === "pending_review" && (
              <Alert
                type="warning"
                showIcon
                message="This submission contains written answers awaiting manual evaluation. Enter marks below and click 'Save Evaluation'."
              />
            )}

          {/* Section-by-Section Answers */}
          {sections.map((sec, sIdx) => (
            <div key={sec.id} className="ot-main-card" style={{ padding: 18 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: 10,
                  borderBottom: "1px solid #eef0f6",
                  marginBottom: 14,
                }}
              >
                <h4 style={{ margin: 0, fontWeight: 600, color: "#0f172a" }}>
                  {sIdx + 1}. {sec.title}
                </h4>
                <span className="ot-badge ot-badge-indigo">
                  Section Score: {sec.section_obtained_marks} /{" "}
                  {sec.section_max_marks}
                </span>
              </div>

              {(sec.questions || []).map((q, qIdx) => (
                <div
                  key={q.id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 12,
                    background: "#fcfcfd",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <Space>
                      <span
                        className="ot-badge ot-badge-slate"
                        style={{ fontWeight: 700 }}
                      >
                        Q{qIdx + 1}
                      </span>
                      <span
                        className={`ot-badge ${q.question_type === "mcq"
                          ? "ot-badge-sky"
                          : "ot-badge-violet"
                          }`}
                      >
                        {q.question_type === "mcq" ? "MCQ" : "Written Answer"}
                      </span>
                    </Space>

                    {q.question_type === "mcq" ? (
                      <Space>
                        {q.is_correct === 1 ? (
                          <span className="ot-badge ot-badge-emerald">
                            <FiCheckCircle /> Correct (+{q.marks_awarded})
                          </span>
                        ) : q.selected_option_id ? (
                          <span className="ot-badge ot-badge-rose">
                            <FiXCircle /> Wrong ({q.marks_awarded})
                          </span>
                        ) : (
                          <span className="ot-badge ot-badge-slate">
                            Unanswered (0)
                          </span>
                        )}
                      </Space>
                    ) : (
                      <span className="ot-badge ot-badge-violet">
                        Max Marks: {q.marks}
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      fontWeight: 500,
                      color: "#111827",
                      marginBottom: 10,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {q.question_text}
                  </div>

                  {q.code_snippet && (
                    <pre className="ot-code-block">{q.code_snippet}</pre>
                  )}

                  {q.question_type === "mcq" ? (
                    <div>
                      {(q.options || []).map((opt, oIdx) => {
                        const isSelected =
                          Number(q.selected_option_id) === Number(opt.id);
                        const isCorrect = Number(opt.is_correct) === 1;
                        let bg = "#ffffff";
                        let border = "#e5e7eb";
                        if (isCorrect) {
                          bg = "#f0fdf4";
                          border = "#22c55e";
                        } else if (isSelected && !isCorrect) {
                          bg = "#fef2f2";
                          border = "#e11d48";
                        }

                        return (
                          <div
                            key={opt.id}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "8px 12px",
                              borderRadius: 8,
                              border: `1px solid ${border}`,
                              background: bg,
                              marginBottom: 6,
                              fontSize: 13,
                            }}
                          >
                            <span>
                              <b>{String.fromCharCode(65 + oIdx)}.</b>{" "}
                              {opt.option_text}
                            </span>
                            <Space size={6}>
                              {isSelected && (
                                <span className="ot-badge ot-badge-sky">
                                  Selected
                                </span>
                              )}
                              {isCorrect && (
                                <span className="ot-badge ot-badge-emerald">
                                  Correct Key
                                </span>
                              )}
                            </Space>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                      }}
                    >
                      <div
                        style={{
                          background: "#ffffff",
                          border: "1px solid #d1d5db",
                          borderRadius: 10,
                          padding: 12,
                          fontSize: 13.5,
                          whiteSpace: "pre-wrap",
                          color: q.written_answer ? "#111827" : "#9ca3af",
                        }}
                      >
                        {q.written_answer ||
                          "No answer written by participant."}
                      </div>

                      {(q.answer_guideline ||
                        autoEvalDetails[q.id]?.reference_answer) &&
                        !readOnly && (
                          <div
                            style={{
                              background: "#f5f3ff",
                              border: "1px dashed #c4b5fd",
                              borderRadius: 8,
                              padding: "8px 12px",
                              fontSize: 12,
                              color: "#5b21b6",
                            }}
                          >
                            <b>Expected Answer Key:</b>{" "}
                            {q.answer_guideline ||
                              autoEvalDetails[q.id]?.reference_answer}
                          </div>
                        )}

                      {(() => {
                        const kwInfo = getKeywordMatchInfo(q);
                        if (!kwInfo) return null;
                        const matchedCount =
                          typeof kwInfo.matched_count === "number"
                            ? kwInfo.matched_count
                            : kwInfo.matched_keywords.length;
                        return (
                          <div
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #cbd5e1",
                              borderRadius: 8,
                              padding: "10px 12px",
                              fontSize: 12,
                              display: "flex",
                              flexDirection: "column",
                              gap: 6,
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                flexWrap: "wrap",
                              }}
                            >
                              <b style={{ color: "#0f172a" }}>
                                Keyword Match: {matchedCount}/
                                {kwInfo.total_keywords} (
                                {kwInfo.match_percentage}%)
                              </b>
                              <span className="ot-badge ot-badge-indigo">
                                Score: {kwInfo.marks_awarded} /{" "}
                                {kwInfo.max_marks} marks
                              </span>
                            </div>
                            {kwInfo.matched_keywords.length > 0 && (
                              <div
                                style={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: 6,
                                  alignItems: "center",
                                }}
                              >
                                <span
                                  style={{ color: "#15803d", fontWeight: 600 }}
                                >
                                  Matched:
                                </span>
                                {kwInfo.matched_keywords.map((kw, idx) => (
                                  <span
                                    key={`m-${idx}`}
                                    className="ot-badge ot-badge-emerald"
                                  >
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            )}
                            {kwInfo.missing_keywords.length > 0 && (
                              <div
                                style={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: 6,
                                  alignItems: "center",
                                }}
                              >
                                <span
                                  style={{ color: "#b91c1c", fontWeight: 600 }}
                                >
                                  Missing:
                                </span>
                                {kwInfo.missing_keywords.map((kw, idx) => (
                                  <span
                                    key={`x-${idx}`}
                                    className="ot-badge ot-badge-rose"
                                  >
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {readOnly ? (
                        <div
                          style={{
                            background: "#f8fafc",
                            borderRadius: 10,
                            padding: "10px 14px",
                            fontSize: 12.5,
                            color: "#334155",
                            display: "flex",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: 8,
                          }}
                        >
                          <span>
                            <b>Marks Awarded:</b>{" "}
                            {q.is_evaluated
                              ? `${q.marks_awarded} / ${q.marks}`
                              : "Pending Evaluation"}
                          </span>
                          {q.evaluator_comment &&
                            !/^Auto-evaluated:/i.test(
                              String(q.evaluator_comment).trim(),
                            ) && (
                              <span>
                                <b>Feedback:</b> {q.evaluator_comment}
                              </span>
                            )}
                        </div>
                      ) : (
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "180px 1fr",
                            gap: 12,
                            alignItems: "center",
                            background: "#f8fafc",
                            padding: 12,
                            borderRadius: 10,
                          }}
                        >
                          <CommonInputField
                            label={`Award Marks (0 - ${q.marks})`}
                            type="number"
                            value={writtenScores[q.id]?.marks_awarded ?? "0"}
                            onChange={(e) => {
                              const raw = e.target.value;
                              const num = Math.min(
                                Number(q.marks),
                                Math.max(0, Number(raw || 0)),
                              );
                              setWrittenScores((prev) => ({
                                ...prev,
                                [q.id]: {
                                  ...(prev[q.id] || {}),
                                  marks_awarded: raw === "" ? "" : String(num),
                                },
                              }));
                            }}
                          />
                          <CommonInputField
                            label="Evaluator Feedback (Optional)"
                            placeholder="Comments on candidate's written answer..."
                            disableAutoCapitalize={true}
                            value={writtenScores[q.id]?.evaluator_comment || ""}
                            onChange={(e) =>
                              setWrittenScores((prev) => ({
                                ...prev,
                                [q.id]: {
                                  ...(prev[q.id] || {}),
                                  evaluator_comment: e.target.value,
                                },
                              }))
                            }
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}

          {/* Overall Evaluator Remarks */}
          {!readOnly && hasWritten && (
            <div className="ot-main-card" style={{ padding: 18 }}>
              <CommonTextArea
                label="Overall Interviewer / Evaluator Remarks"
                placeholder={"Type Remarks Here"}
                disableAutoCapitalize={true}
                value={overallRemarks}
                onChange={(e) => setOverallRemarks(e.target.value)}
              />
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: 14,
                }}
              >
                <Button
                  type="primary"
                  size="large"
                  icon={<FiSave />}
                  loading={saving}
                  onClick={handleSaveEvaluation}
                  className="ot-btn-primary"
                >
                  Save Evaluation & Finalize Score
                </Button>
              </div>
            </div>
          )}

          {readOnly && attempt.evaluator_remarks && (
            <div className="ot-main-card" style={{ padding: 18 }}>
              <div
                style={{
                  fontWeight: 600,
                  color: "#0f172a",
                  marginBottom: 6,
                  fontSize: 13,
                }}
              >
                Evaluator Remarks
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: "#475569",
                  whiteSpace: "pre-wrap",
                }}
              >
                {attempt.evaluator_remarks}
              </div>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
