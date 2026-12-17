import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import TextInput from "../../components/ui/TextInput";
import { useNotification } from "../../context/notification-context";
import getErrorMessage from "../../lib/get-error-message";
import { setAuthToken } from "../../lib/storage";
import AuthCard from "./AuthCard";
import { login } from "./auth.service";
import { PATHS } from "../../app/paths";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const notify = useNotification();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const data = await login({ email, password });

      setAuthToken(data?.token);
      navigate(PATHS.SCANNER);
      notify.success(data?.message || "Logged in");
    } catch (error) {
      notify.error(getErrorMessage(error));
    }
  };

  return (
    <AuthCard title="🔑 Login">
      <form onSubmit={handleSubmit} className="space-y-4">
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
        <button
          type="submit"
          className="w-full bg-blue-500 text-white font-semibold py-2 rounded-lg shadow-md hover:bg-blue-600 transition duration-300"
        >
          Login
        </button>
      </form>

      <p className="text-gray-600 text-center mt-4">
        Don&apos;t have an account?{" "}
        <Link to={PATHS.SIGNUP} className="text-blue-500 hover:underline">
          Register
        </Link>
      </p>
    </AuthCard>
  );
}

export default LoginPage;
