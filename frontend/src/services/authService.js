import API from "./api";

export const login = async (email, password) => {
  const res = await API.post("/auth/login", { email, password });
  return res.data; // { token, user }
};

export const fetchMe = async () => (await API.get("/auth/me")).data.user;

export const changePassword = async (currentPassword, newPassword) =>
  (await API.post("/auth/change-password", { currentPassword, newPassword })).data;

export const saveSession = ({ token, user }) => {
  localStorage.setItem("token", token);
  localStorage.setItem("role", user.role);
  localStorage.setItem("user", JSON.stringify(user));
};

export const clearSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("user");
};

export const getStoredUser = () => {
  try {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");
    return token && user ? user : null;
  } catch {
    return null;
  }
};
