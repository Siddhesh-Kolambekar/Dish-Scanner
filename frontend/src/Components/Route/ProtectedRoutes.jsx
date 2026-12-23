// import React from 'react'

import { useContext } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { AdminLoginContext } from "../../context/AdminLoginContext.jsx";

export const ProtectedRoutes = ( ) => {
     const { AdminLogin } = useContext(AdminLoginContext);
//   const hardcodedToken = localStorage.get("hardcoded-token");


  return AdminLogin ? <Outlet /> : <Navigate to="/notAdmin" />;
};

export default ProtectedRoutes;