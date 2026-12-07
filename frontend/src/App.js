import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

import Home from "./pages/Home";
import Login from "./pages/auth/Login";
import NotFound from "./pages/common/NotFound";
import ChangePassword from "./pages/common/ChangePassword";

import StudentDashboard from "./pages/student/StudentDashboard";
import QRScan from "./pages/student/QRScan";
import ViewAttendance from "./pages/student/ViewAttendance";

import FacultyDashboard from "./pages/faculty/FacultyDashboard";
import LabSessionControl from "./pages/faculty/LabSessionControl";
import MarkAttendance from "./pages/faculty/MarkAttendance";
import UploadAttendance from "./pages/faculty/UploadAttendance";

import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageStudents from "./pages/admin/ManageStudents";
import ManageFaculty from "./pages/admin/ManageFaculty";
import ManageSubjects from "./pages/admin/ManageSubjects";
import ManageLabs from "./pages/admin/ManageLabs";
import GenerateQR from "./pages/admin/GenerateQR";

const guarded = (roles) => (
  <ProtectedRoute roles={roles}>
    <Layout />
  </ProtectedRoute>
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />

          {/* Any logged-in user */}
          <Route element={guarded()}>
            <Route path="/change-password" element={<ChangePassword />} />
          </Route>

          {/* Student */}
          <Route element={guarded(["student"])}>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/scan" element={<QRScan />} />
            <Route path="/student/attendance" element={<ViewAttendance />} />
          </Route>

          {/* Faculty */}
          <Route element={guarded(["faculty"])}>
            <Route path="/faculty" element={<FacultyDashboard />} />
            <Route path="/faculty/session" element={<LabSessionControl />} />
            <Route path="/faculty/mark" element={<MarkAttendance />} />
            <Route path="/faculty/upload" element={<UploadAttendance />} />
          </Route>

          {/* Admin */}
          <Route element={guarded(["admin"])}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/students" element={<ManageStudents />} />
            <Route path="/admin/faculty" element={<ManageFaculty />} />
            <Route path="/admin/subjects" element={<ManageSubjects />} />
            <Route path="/admin/labs" element={<ManageLabs />} />
            <Route path="/admin/qr" element={<GenerateQR />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
