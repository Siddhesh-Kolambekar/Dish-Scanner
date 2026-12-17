/**
 * Centered card used by the login and sign-up pages.
 *
 * @param {{ title: string, children: import("react").ReactNode }} props
 */
function AuthCard({ title, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center mt-1 bg-gradient-to-r from-orange-100 via-white to-blue-100 py-16">
      <div className="w-full max-w-md bg-white shadow-lg rounded-lg p-8">
        <h2 className="text-2xl font-bold text-gray-800 text-center mb-6">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

export default AuthCard;
