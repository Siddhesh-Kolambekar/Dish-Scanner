import { BrowserRouter } from "react-router-dom";

import { FoodProvider } from "../context/food-context";
import { NotificationProvider } from "../context/notification-context";

/** Router and global context providers wrapped around the app. */
function AppProviders({ children }) {
  return (
    <BrowserRouter>
      <NotificationProvider>
        <FoodProvider>{children}</FoodProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
}

export default AppProviders;
