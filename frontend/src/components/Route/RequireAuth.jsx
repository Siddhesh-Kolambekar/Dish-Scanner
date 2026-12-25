import { Navigate, Outlet, useLocation } from "react-router-dom";

const RequireAuth = () => {
  const authToken = localStorage.getItem("authToken");
  const location = useLocation();

  if (!authToken) {
    return <Navigate to="/Login" replace state={{ from: location }} />;
  }

  return <Outlet />;
};

export default RequireAuth;
