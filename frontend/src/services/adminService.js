import API from "./api";

export const getAdminStats = async () => (await API.get("/admin/stats")).data;

const crud = (path) => ({
  list: async (search) => (await API.get(path, { params: search ? { search } : {} })).data,
  create: async (data) => (await API.post(path, data)).data,
  update: async (id, data) => (await API.put(`${path}/${id}`, data)).data,
  remove: async (id) => (await API.delete(`${path}/${id}`)).data,
});

export const students = crud("/students");
export const faculty = crud("/faculty");
export const subjects = {
  ...crud("/subjects"),
  syncEnrollment: async (id) => (await API.post(`/subjects/${id}/sync-enrollment`)).data,
};

// faculty's own data
export const getFacultyDashboard = async () => (await API.get("/faculty/me/dashboard")).data;
export const getMySubjects = async () => (await API.get("/faculty/me/subjects")).data;
