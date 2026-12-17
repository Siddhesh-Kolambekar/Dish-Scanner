const BASE_CLASSES =
  "p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400";

/**
 * Text-like input with the app's standard styling. Extra props (type,
 * value, onChange, ...) go straight to the `<input>`.
 *
 * @param {{ className?: string } & import("react").InputHTMLAttributes<HTMLInputElement>} props
 *   `className` sets the sizing, e.g. "w-full" (the default).
 */
function TextInput({ className = "w-full", ...inputProps }) {
  return <input className={`${className} ${BASE_CLASSES}`} {...inputProps} />;
}

export default TextInput;
