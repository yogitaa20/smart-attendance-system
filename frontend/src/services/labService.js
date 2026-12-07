import API from "./api";

export const getLabs = async () => (await API.get("/labs")).data;
export const createLab = async (data) => (await API.post("/labs", data)).data;
export const updateLab = async (id, data) => (await API.put(`/labs/${id}`, data)).data;
export const deleteLab = async (id) => (await API.delete(`/labs/${id}`)).data;
export const getLabQr = async (id) => (await API.get(`/labs/${id}/qr`)).data;

export const startSession = async (subject_id, lab_id) =>
  (await API.post("/labs/sessions/start", { subject_id, lab_id })).data;
export const endSession = async (id) => (await API.post(`/labs/sessions/${id}/end`)).data;
export const getSessions = async (params = {}) => (await API.get("/labs/sessions", { params })).data;
export const getSessionQr = async (id) => (await API.get(`/labs/sessions/${id}/qr`)).data;
