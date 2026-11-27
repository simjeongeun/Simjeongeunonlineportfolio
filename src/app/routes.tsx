import { createBrowserRouter, Navigate, Outlet, ScrollRestoration } from "react-router";
import { MainPortfolio } from "./components/MainPortfolio";
import { DynamicModularProject } from "./components/projects/DynamicModularProject";
import { OsullocProject } from "./components/projects/OsullocProject";
import { FragmentsProject } from "./components/projects/FragmentsProject";
import { ReframeProject } from "./components/projects/ReframeProject";
import { SmartRefrigeratorProject } from "./components/projects/SmartRefrigeratorProject";
import { AquaSwarmProject } from "./components/projects/AquaSwarmProject";
import { GenericProject } from "./components/projects/GenericProject";

function RootLayout() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}

// Redirecting from the error boundary could loop, so offer a plain way out.
function ErrorScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-lg font-medium">화면을 표시하는 중 문제가 생겼습니다.</p>
      <a href="/" className="rounded-full border border-[#111] px-5 py-2 text-sm">
        처음 화면으로
      </a>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    errorElement: <ErrorScreen />,
    children: [
      {
        index: true,
        element: <MainPortfolio />,
      },
      {
        path: "projects/dynamic-modular",
        element: <DynamicModularProject />,
      },
      {
        path: "projects/osulloc",
        element: <OsullocProject />,
      },
      {
        path: "projects/fragments",
        element: <FragmentsProject />,
      },
      {
        path: "projects/reframe",
        element: <ReframeProject />,
      },
      {
        path: "projects/smart-refrigerator",
        element: <SmartRefrigeratorProject />,
      },
      {
        path: "projects/aquaswarm",
        element: <AquaSwarmProject />,
      },
      {
        path: "projects/:slug",
        element: <GenericProject />,
      },
      {
        path: "*",
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);
