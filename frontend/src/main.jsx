// import { StrictMode } from 'react'
import { BrowserRouter } from "react-router-dom";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { FoodProvider } from "./context/FoodContext.jsx";
import { NotificationProvider } from "./context/NotificationContext.jsx";
// import { AdminLoginProvider } from "./context/AdminLoginContext.jsx";
// import { UserProvider } from "./context/UserContext.jsx";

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
