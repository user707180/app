import { Navigate, Route, Routes } from "react-router";
import { GuestOnly } from "./auth/GuestOnly";
import { RequireAdmin } from "./auth/RequireAdmin";
import { RequireAuth } from "./auth/RequireAuth";
import { AdminLayout } from "./layouts/AdminLayout";
import EditProjectPage from "./pages/EditProjectPage";
import HomeRedirect from "./pages/HomeRedirect";
import LoginPage from "./pages/LoginPage";
import NewProjectPage from "./pages/NewProjectPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import ProjectsPage from "./pages/ProjectsPage";
import RegisterPage from "./pages/RegisterPage";
import WelcomePage from "./pages/WelcomePage";
import UsersPage from "./pages/UsersPage";

export function AppRoutes() {
  return (
    <Routes>
      {/* Signed-out visitors only */}
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Everything below needs a signed-in user */}
      <Route element={<RequireAuth />}>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/welcome" element={<WelcomePage />} />

        {/* ...and the admin area needs the admin role */}
        <Route element={<RequireAdmin />}>
          <Route element={<AdminLayout />}>
            <Route path="/projects" element={<ProjectsPage />} />
            {/* Static "new" outranks ":url", which is why "new" is a reserved slug */}
            <Route path="/projects/new" element={<NewProjectPage />} />
            <Route path="/projects/:url" element={<ProjectDetailPage />} />
            <Route path="/projects/:url/edit" element={<EditProjectPage />} />
            <Route path="/users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
