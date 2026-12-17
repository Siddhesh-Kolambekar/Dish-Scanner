import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import TextInput from "../../components/ui/TextInput";
import { useNotification } from "../../context/notification-context";
import getErrorMessage from "../../lib/get-error-message";
import AuthCard from "./AuthCard";
import { register } from "./auth.service";
import { PATHS } from "../../app/paths";

function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const notify = useNotification();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      notify.error("Passwords don't match.");
      return;
    }

    setIsLoading(true);

    try {
      const data = await register({ name, email, password });

      navigate(PATHS.LOGIN);
      notify.success(data?.message || "Account created");
    } catch (error) {
      notify.error(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthCard title="📝 Sign Up">
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextInput
          type="text"
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <TextInput
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <TextInput
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <TextInput
          type="password"
          placeholder="Confirm Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-500 text-white font-semibold py-2 rounded-lg shadow-md hover:bg-blue-600 transition duration-300 disabled:bg-gray-400"
        >
          {isLoading ? "Signing Up..." : "Sign Up"}
        </button>
      </form>

      <p className="text-gray-600 text-center mt-4">
        Already have an account?{" "}
        <Link to={PATHS.LOGIN} className="text-blue-500 hover:underline">
          Login
        </Link>
      </p>
    </AuthCard>
  );
}

export default SignupPage;
