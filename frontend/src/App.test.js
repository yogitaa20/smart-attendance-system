import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { ATTENDANCE_THRESHOLD, errMsg, fmtPct, pctClass } from "./utils/format";

beforeEach(() => localStorage.clear());

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>login page</div>} />
          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><div>admin secret</div></ProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );

test("visitors without a token are sent to the login page", () => {
  renderAt("/admin");
  expect(screen.getByText("login page")).toBeInTheDocument();
  expect(screen.queryByText("admin secret")).not.toBeInTheDocument();
});

test("helpers format attendance values", () => {
  expect(fmtPct(null)).toBe("—");
  expect(fmtPct(82.5)).toBe("82.5%");
  expect(pctClass(ATTENDANCE_THRESHOLD)).toBe("ok");
  expect(pctClass(10)).toBe("bad");
  expect(errMsg({ response: { data: { message: "Nope" } } })).toBe("Nope");
});
