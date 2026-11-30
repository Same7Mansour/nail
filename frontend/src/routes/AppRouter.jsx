import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import DashboardLayout from "@/layouts/DashboardLayout";
import SimpleLayout from "@/layouts/SimpleLayout";
import ProtectedRoute from "@/routes/ProtectedRoute";
import RoleHomeRedirect from "@/routes/RoleHomeRedirect";
import LandingPage from "@/pages/public/LandingPage";
import LoginPage from "@/pages/public/LoginPage";
import RegisterPage from "@/pages/public/RegisterPage";
import ResetPasswordPage from "@/pages/public/ResetPasswordPage";
import VerifyEmailPage from "@/pages/public/VerifyEmailPage";
import UnauthorizedPage from "@/pages/shared/UnauthorizedPage";
import NotFoundPage from "@/pages/shared/NotFoundPage";
import ConversationsPage from "@/pages/shared/ConversationsPage";
import PatientProfilePage from "@/pages/patient/ProfilePage";
import UploadAnalysisPage from "@/pages/patient/UploadAnalysisPage";
import AnalysisHistoryPage from "@/pages/patient/AnalysisHistoryPage";
import AnalysisDetailsPage from "@/pages/patient/AnalysisDetailsPage";
import PatientAppointmentsPage from "@/pages/patient/AppointmentsPage";
import DoctorDashboardPage from "@/pages/doctor/DashboardPage";
import DoctorProfilePage from "@/pages/doctor/ProfilePage";
import PatientsListPage from "@/pages/doctor/PatientsListPage";
import AnalysisRequestsPage from "@/pages/doctor/AnalysisRequestsPage";
import ReviewAnalysisPage from "@/pages/doctor/ReviewAnalysisPage";
import DoctorAppointmentsPage from "@/pages/doctor/AppointmentsPage";
import DoctorReportsPage from "@/pages/doctor/ReportsPage";
import AdminDashboardPage from "@/pages/admin/DashboardPage";
import AdminProfilePage from "@/pages/admin/ProfilePage";
import UsersManagementPage from "@/pages/admin/UsersManagementPage";
import AnalysesOverviewPage from "@/pages/admin/AnalysesOverviewPage";
import AdminContentManagementPage from "@/pages/admin/ContentManagementPage";

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<SimpleLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/home" element={<RoleHomeRedirect />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["patient"]} />}>
          <Route element={<SimpleLayout />}>
            <Route path="/patient/profile" element={<PatientProfilePage />} />
            <Route path="/patient/analysis/upload" element={<UploadAnalysisPage />} />
            <Route path="/patient/analysis/history" element={<AnalysisHistoryPage />} />
            <Route path="/patient/analysis/:analysisId" element={<AnalysisDetailsPage />} />
            <Route path="/patient/appointments" element={<PatientAppointmentsPage />} />
            <Route path="/patient/messages" element={<ConversationsPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["doctor", "admin"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/doctor/dashboard" element={<DoctorDashboardPage />} />
            <Route path="/doctor/profile" element={<DoctorProfilePage />} />
            <Route path="/doctor/patients" element={<PatientsListPage />} />
            <Route path="/doctor/analyses" element={<AnalysisRequestsPage />} />
            <Route path="/doctor/analyses/:analysisId" element={<ReviewAnalysisPage />} />
            <Route path="/doctor/reports" element={<DoctorReportsPage />} />
            <Route path="/doctor/appointments" element={<DoctorAppointmentsPage />} />
            <Route path="/doctor/messages" element={<ConversationsPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/profile" element={<AdminProfilePage />} />
            <Route path="/admin/users" element={<UsersManagementPage />} />
            <Route path="/admin/analyses" element={<AnalysesOverviewPage />} />
            <Route path="/admin/content" element={<AdminContentManagementPage />} />
            <Route path="/admin/messages" element={<ConversationsPage />} />
          </Route>
        </Route>

        <Route path="/dashboard" element={<Navigate to="/home" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRouter;
