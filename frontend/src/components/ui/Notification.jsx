import { useEffect } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Info,
  TriangleAlert,
  X,
} from "lucide-react";

const STYLES = {
  success: {
    icon: CheckCircle2,
    bar: "bg-green-500",
    text: "text-green-600",
    label: "Success",
  },
  error: {
    icon: AlertCircle,
    bar: "bg-red-500",
    text: "text-red-600",
    label: "Error",
  },
  info: {
    icon: Info,
    bar: "bg-blue-500",
    text: "text-blue-600",
    label: "Info",
  },
  warning: {
    icon: TriangleAlert,
    bar: "bg-amber-500",
    text: "text-amber-600",
    label: "Warning",
  },
};

function Toast({ id, type, message, duration, onDismiss }) {
  const { icon: Icon, bar, text, label } = STYLES[type] || STYLES.info;

  useEffect(() => {
    if (!duration) return;
    const t = setTimeout(() => onDismiss(id), duration);
    return () => clearTimeout(t);
  }, [id, duration, onDismiss]);

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className="notification-enter pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-lg bg-white p-4 pr-10 shadow-lg ring-1 ring-black/5"
    >
      <span className={`absolute left-0 top-0 h-full w-1 ${bar}`} />
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${text}`} />
      <div className="min-w-0">
        <p className={`text-sm font-semibold ${text}`}>{label}</p>
        <p className="break-words text-sm text-gray-700">{message}</p>
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(id)}
        className="absolute right-2 top-2 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
      >
        <X className="h-4 w-4" />
      </button>
      {duration > 0 && (
        <span
          className={`notification-progress absolute bottom-0 left-0 h-0.5 ${bar}`}
          style={{ animationDuration: `${duration}ms` }}
        />
      )}
    </div>
  );
}

function Notification({ items, onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-4 z-[1000] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3"
    >
      {items.map((n) => (
        <Toast key={n.id} {...n} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

export default Notification;
