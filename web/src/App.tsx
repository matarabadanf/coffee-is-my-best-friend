import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ArcadePage } from "./pages/ArcadePage";
import { CafesPage } from "./pages/CafesPage";
import { HomePage } from "./pages/HomePage";
import { SettingsPage } from "./pages/SettingsPage";
import { ThemeShopPage } from "./pages/ThemeShopPage";
import { TrophyRoomPage } from "./pages/TrophyRoomPage";
import { UserSelectPage } from "./pages/UserSelectPage";
import { AppDataProvider, useAppData } from "./store/AppDataContext";

const GraphsPage = lazy(() =>
  import("./pages/GraphsPage").then((m) => ({ default: m.GraphsPage }))
);
const WorldExplorerPage = lazy(() =>
  import("./pages/WorldExplorerPage").then((m) => ({ default: m.WorldExplorerPage }))
);
const WrappedPage = lazy(() =>
  import("./pages/WrappedPage").then((m) => ({ default: m.WrappedPage }))
);

function RouteFallback() {
  return (
    <div className="surface-card p-10 text-center text-sm font-semibold opacity-75">
      Loading view...
    </div>
  );
}

function AppRoutes() {
  const { selectedUser } = useAppData();

  if (!selectedUser) {
    return <UserSelectPage />;
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/graphs"
          element={
            <Suspense fallback={<RouteFallback />}>
              <GraphsPage />
            </Suspense>
          }
        />
        <Route path="/trophies" element={<TrophyRoomPage />} />
        <Route path="/cafes" element={<CafesPage />} />
        <Route
          path="/world"
          element={
            <Suspense fallback={<RouteFallback />}>
              <WorldExplorerPage />
            </Suspense>
          }
        />
        <Route path="/themes" element={<ThemeShopPage />} />
        <Route
          path="/wrapped"
          element={
            <Suspense fallback={<RouteFallback />}>
              <WrappedPage />
            </Suspense>
          }
        />
        <Route path="/arcade" element={<ArcadePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppDataProvider>
        <AppRoutes />
      </AppDataProvider>
    </BrowserRouter>
  );
}
