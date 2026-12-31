import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { useApp } from "./context/AppContext";
import { projectRoute } from "./lib/utils";
import { AppLayout } from "./components/layout/AppLayout";
import { Toaster } from "./components/ui/Toaster";
import { Landing } from "./pages/Landing";
import { Dashboard } from "./pages/Dashboard";
import { Analyst } from "./pages/Analyst";
import { Requirements } from "./pages/Requirements";
import { Brief } from "./pages/Brief";
import { History } from "./pages/History";
import { NotFound } from "./pages/NotFound";

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname, hash]);
  return null;
}

function DocumentTitle() {
  const { pathname } = useLocation();
  const { getProject } = useApp();
  useEffect(() => {
    const projectMatch = pathname.match(/^\/projects\/([^/]+)/);
    const project = projectMatch ? getProject(projectMatch[1]) : undefined;
    let title = "HackBrief AI — From vague idea to winning brief";
    if (pathname.startsWith("/dashboard")) title = "Dashboard · HackBrief AI";
    else if (pathname.startsWith("/analyst")) title = "AI Analyst · HackBrief AI";
    else if (pathname.startsWith("/history")) title = "Project History · HackBrief AI";
    else if (projectMatch && !project) title = "Page not found · HackBrief AI";
    else if (projectMatch && project) {
      const page = pathname.endsWith("/requirements")
        ? "Requirements"
        : pathname.endsWith("/brief")
          ? "Project Brief"
          : "Project";
      title = `${project.title} · ${page} · HackBrief AI`;
    } else if (pathname !== "/") {
      title = "Page not found · HackBrief AI";
    }
    document.title = title;
  }, [pathname, getProject]);
  return null;
}

/**
 * `/projects/:id` resolves to whichever page matches the project's current stage.
 */
function ProjectRedirect() {
  const { id } = useParams();
  const { getProject } = useApp();
  const project = getProject(id);
  if (!project) return <NotFound />;
  return <Navigate to={projectRoute(project)} replace />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <DocumentTitle />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/analyst" element={<Analyst />} />
          <Route path="/analyst/:id" element={<Analyst />} />
          <Route path="/projects/:id" element={<ProjectRedirect />} />
          {/* Clarification now lives in the AI Analyst chat; keep old links working. */}
          <Route path="/projects/:id/questions" element={<ProjectRedirect />} />
          <Route path="/projects/:id/requirements" element={<Requirements />} />
          <Route path="/projects/:id/brief" element={<Brief />} />
          <Route path="/history" element={<History />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}
