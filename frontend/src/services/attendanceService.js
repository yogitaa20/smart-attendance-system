import API from "./api";

// student
export const scanQr = async (qr) => (await API.post("/attendance/scan", { qr })).data;
export const getMySummary = async () => (await API.get("/attendance/my/summary")).data;
export const getMyHistory = async (subjectId) =>
  (await API.get("/attendance/my/history", { params: subjectId ? { subject_id: subjectId } : {} })).data;
export const getMyActiveSessions = async () => (await API.get("/attendance/my/active-sessions")).data;

// faculty / admin
export const getRoster = async (sessionId) => (await API.get(`/attendance/session/${sessionId}`)).data;
export const markManual = async (sessionId, records) =>
  (await API.put(`/attendance/session/${sessionId}`, { records })).data;
export const uploadCsv = async (sessionId, file) => {
  const form = new FormData();
  form.append("file", file);
  return (await API.post(`/attendance/session/${sessionId}/upload`, form)).data;
};
export const getSubjectReport = async (subjectId) =>
  (await API.get(`/attendance/subject/${subjectId}/report`)).data;
