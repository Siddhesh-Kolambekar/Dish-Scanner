// import { StrictMode } from 'react'
import { BrowserRouter } from "react-router-dom";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { FoodProvider } from "./context/FoodContext";
import { NotificationProvider } from "./context/NotificationContext";
// import { AdminLoginProvider } from "./context/AdminLoginContext";
// import { UserProvider } from "./context/UserContext";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    {/* <UserProvider> */}
    {/* <AdminLoginProvider> */}
    <NotificationProvider>
      <FoodProvider>
        <App />
      </FoodProvider>
    </NotificationProvider>

    {/* </AdminLoginProvider> */}
    {/* </UserProvider> */}
  </BrowserRouter>
);
