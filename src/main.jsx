import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import MainLayout from './Common/MainLayout';
import ProtectedRoute from './Common/ProtectedRoute';
import PublicRoute from './Common/PublicRoute';
import FullPageLoader from './Common/FullPageLoader';
import AssessmentsSkeleton from './Common/CommonSkeletonLoader/AssessmentsSkeleton';
import './index.css';
import { Toaster } from 'react-hot-toast';
import { NotificationProvider } from './utils/NotificationContext';

// Route Code-Splitting: Lazy load view components on demand
const Login = lazy(() => import('./Login/Login'));
const ForgotPassword = lazy(() => import('./Login/ForgotPassword'));
const Dashboard = lazy(() => import('./Admin/Dashboard/Dashboard'));
const UserTabs = lazy(() => import('./Admin/User/UserTabs'));
const Organization = lazy(() => import('./Admin/Organization/Organization'));
const Attendance = lazy(() => import('./Admin/Attendance/Attendance'));
const RegularisationPage = lazy(() => import('./Admin/Attendance/RegularisationPage'));
const ShiftRoster = lazy(() => import('./Admin/Attendance/ShiftRoster'));
const BiometricManual = lazy(() => import('./Admin/Attendance/BiometricManual'));
const Leaves = lazy(() => import('./Admin/ManageLeaves/Leaves'));
const Payroll = lazy(() => import('./Admin/Payroll/Payroll'));
const AssetManagement = lazy(() => import('./Admin/AssetManagement/AssetManagement'));
const ReimbursementClaims = lazy(() => import('./Admin/ReimbursementClaims/ReimbursementClaims'));
const MyProfile = lazy(() => import('./Employee/MyProfile'));
const MyAssets = lazy(() => import('./Employee/MyAssets'));
const OpenJobs = lazy(() => import('./Employee/OpenJobs'));
const JobRecruitment = lazy(() => import('./Admin/JobRecruitment/JobRecruitment'));
const CreateJob = lazy(() => import('./Admin/JobRecruitment/CreateJob'));
const Policies = lazy(() => import('./Admin/Policies/Policies'));
const Reports = lazy(() => import('./Admin/Reports/Reports'));
const Settings = lazy(() => import('./Common/Settings/Settings'));
const OnlineTestPortal = lazy(() => import('./OnlineTest/OnlineTestPortal'));
const CandidateTestPage = lazy(() => import('./OnlineTest/CandidateTestPage'));
const CrmUserTestPage = lazy(() => import('./OnlineTest/CrmUserTestPage'));

const ADMIN_ROLES = ['admin', 'superadmin', 'hr executive'];
const MANAGEMENT_ROLES = ['admin', 'superadmin'];

const SuspenseLoader = () => <FullPageLoader isLoading={true} message="Loading module..." />;

createRoot(document.getElementById('root')).render(
  <ConfigProvider
    theme={{
      token: {
        fontFamily: "'Poppins', ui-sans-serif, system-ui, -apple-system, sans-serif",
        colorPrimary: '#1d4ed8',
        colorPrimaryHover: '#1e40af',
        colorInfo: '#1d4ed8',
        colorError: '#e11d48',
        colorText: '#0f172a',
        colorTextSecondary: '#475569',
        colorBorder: '#e2e8f0',
        borderRadius: 10,
      },
      components: {
        Table: {
          headerBg: 'rgba(29, 78, 216, 0.05)',
          headerColor: '#1d4ed8',
          headerSplitColor: 'transparent',
          rowHoverBg: 'rgba(248, 250, 252, 0.9)',
          borderColor: '#f1f5f9',
          cellPaddingBlock: 14,
          cellPaddingInline: 18,
        },
        Button: {
          fontWeight: 500,
          controlHeight: 38,
        },
        Input: {
          activeBorderColor: '#1d4ed8',
          hoverBorderColor: '#93c5fd',
        },
        Select: {
          optionSelectedBg: '#eff6ff',
          optionSelectedColor: '#1d4ed8',
        },
      },
    }}
  >
  <NotificationProvider>
    <Router>
      <Toaster />
      <Suspense fallback={<SuspenseLoader />}>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicRoute>
                <ForgotPassword />
              </PublicRoute>
            }
          />
          <Route path="/online-test" element={<CandidateTestPage />} />
          <Route path="/online-test/:testCode" element={<CandidateTestPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard/:tabId?" element={<Dashboard />} />
            <Route path="users/:tabId?/:subId?" element={<ProtectedRoute allowedRoles={ADMIN_ROLES}><UserTabs /></ProtectedRoute>} />
            <Route path="organization/:tabId?/:subId?" element={<ProtectedRoute allowedRoles={MANAGEMENT_ROLES}><Organization /></ProtectedRoute>} />
            <Route path="attendance/:tabId?/:subId?" element={<Attendance />} />
            <Route path="regularisations/:tabId?" element={<RegularisationPage />} />
            <Route path="shift-roster" element={<ProtectedRoute allowedRoles={ADMIN_ROLES}><ShiftRoster /></ProtectedRoute>} />
            <Route path="biometric-manual/:tabId?" element={<ProtectedRoute allowedRoles={MANAGEMENT_ROLES}><BiometricManual /></ProtectedRoute>} />
            <Route path="leaves/:tabId?/:subId?" element={<Leaves />} />
            <Route path="payroll/:tabId?" element={<Payroll />} />
            <Route path="asset-management/:tabId?" element={<ProtectedRoute allowedRoles={ADMIN_ROLES}><AssetManagement /></ProtectedRoute>} />
            <Route path="reimbursements" element={<ReimbursementClaims />} />
            <Route path="profile/:userId?" element={<MyProfile />} />
            <Route path="my-assets" element={<MyAssets />} />
            <Route path="career" element={<OpenJobs />} />
            <Route path="job-recruitment/:tabId?" element={<ProtectedRoute allowedRoles={ADMIN_ROLES}><JobRecruitment /></ProtectedRoute>} />
            <Route path="job-recruitment/create/:id?" element={<ProtectedRoute allowedRoles={ADMIN_ROLES}><CreateJob /></ProtectedRoute>} />
            <Route
              path="assessments"
              element={
                <Suspense fallback={<AssessmentsSkeleton />}>
                  <OnlineTestPortal />
                </Suspense>
              }
            />
            <Route path="assessments/take/:testCode" element={<CrmUserTestPage />} />
            <Route path="policies" element={<Policies />} />
            <Route path="reports/:tabId?" element={<ProtectedRoute allowedRoles={ADMIN_ROLES}><Reports /></ProtectedRoute>} />
            <Route path="settings" element={<Settings />} />
            <Route path="employees" element={<div className="p-10 text-2xl font-bold">Employee Management coming soon...</div>} />
          </Route>
          {/* Fallback for any other route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Router>
  </NotificationProvider>
  </ConfigProvider>
);
