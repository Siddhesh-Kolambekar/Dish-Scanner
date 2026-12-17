import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import LoginPage from "../features/auth/LoginPage";
import SignupPage from "../features/auth/SignupPage";
import CaloriePage from "../features/calorie/CaloriePage";
import AddDishPage from "../features/dishes/AddDishPage";
import AllDishesPage from "../features/dishes/AllDishesPage";
import EditDishPage from "../features/dishes/EditDishPage";
import AboutPage from "../features/marketing/AboutPage";
import HomePage from "../features/marketing/HomePage";
import KnowWhyPage from "../features/marketing/KnowWhyPage";
import TeamPage from "../features/marketing/TeamPage";
import ScannerPage from "../features/scanner/ScannerPage";
import NotFoundPage from "./NotFoundPage";
import { LEGACY_PATHS, PATHS } from "./paths";

const stripTrailingSlash = (pathname) =>
  pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;

function AppRoutes() {
  const { pathname, search, hash, state } = useLocation();

  // React Router matches paths case-insensitively, so old mixed-case URLs
  // are caught here (exact, case-sensitive) before the route table.
  const currentPath = LEGACY_PATHS[stripTrailingSlash(pathname)];

  if (currentPath) {
    return (
      <Navigate
        to={{ pathname: currentPath, search, hash }}
        state={state}
        replace
      />
    );
  }

  return (
    <Routes>
      <Route path={PATHS.HOME} element={<HomePage />} />
      <Route path={PATHS.CALORIE} element={<CaloriePage />} />
      <Route path={PATHS.TEAM} element={<TeamPage />} />
      <Route path={PATHS.ABOUT} element={<AboutPage />} />
      <Route path={PATHS.KNOW_WHY} element={<KnowWhyPage />} />

      <Route path={PATHS.SCANNER} element={<ScannerPage />} />
      <Route path={PATHS.LOGIN} element={<LoginPage />} />
      <Route path={PATHS.SIGNUP} element={<SignupPage />} />

      <Route path={PATHS.ALL_DISHES} element={<AllDishesPage />} />
      <Route path={PATHS.ADD_DISH} element={<AddDishPage />} />
      <Route path={PATHS.EDIT_DISH} element={<EditDishPage />} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default AppRoutes;
