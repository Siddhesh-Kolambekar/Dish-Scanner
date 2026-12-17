/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import Notification from "../components/ui/Notification";

const NotificationContext = createContext(null);

const DEFAULT_DURATION = 4000;
const MAX_VISIBLE = 4;

/**
 * Provides toast notifications to the app.
 *
 * @param {{ children: import("react").ReactNode }} props
 */
export function NotificationProvider({ children }) {
  const [items, setItems] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setItems((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const notify = useCallback((type, message, options = {}) => {
    if (!message) return null;
    const id = ++idRef.current;
    const duration = options.duration ?? DEFAULT_DURATION;
    setItems((prev) =>
      [...prev, { id, type, message: String(message), duration }].slice(
        -MAX_VISIBLE,
      ),
    );
    return id;
  }, []);

  const api = useMemo(
    () => ({
      notify,
      dismiss,
      success: (msg, opts) => notify("success", msg, opts),
      error: (msg, opts) => notify("error", msg, opts),
      info: (msg, opts) => notify("info", msg, opts),
      warning: (msg, opts) => notify("warning", msg, opts),
    }),
    [notify, dismiss],
  );

  return (
    <NotificationContext.Provider value={api}>
      {children}
      <Notification items={items} onDismiss={dismiss} />
    </NotificationContext.Provider>
  );
}

/**
 * @returns {{ success: (message: string) => void, error: (message: string) => void }}
 */
export function useNotification() {
  const ctx = useContext(NotificationContext);
  if (!ctx)
    throw new Error(
      "useNotification must be used inside <NotificationProvider>",
    );
  return ctx;
}
