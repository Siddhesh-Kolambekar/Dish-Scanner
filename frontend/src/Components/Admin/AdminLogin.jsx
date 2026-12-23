import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AdminLoginContext } from "../../context/AdminLoginContext.jsx";
import axios from "axios";
import { useNotification } from "../../context/NotificationContext.jsx";
// import "../styles/Login.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const notify = useNotification();
   const {AdminLoginUpdater } = useContext(AdminLoginContext);
  const navigate = useNavigate();


  // const handleSubmit = (e) => {
  //   e.preventDefault();

  //   // Hardcoded admin credentials
  //   const hardcodedEmail = "admin@gmail.com";
  //   const hardcodedPassword = "admin123";

  //   if (email === hardcodedEmail && password === hardcodedPassword) {
  //     localStorage.setItem("authToken", "hardcoded-token"); 
  //     AdminLoginUpdater()
  //     // Store token for session
  //     navigate("/all-dishes"); // Redirect after login
  //   } else {
  //     setErrorMessage("Invalid email or password.");
  //   }
  // };

  const handleSubmit = async(e) => {
    e.preventDefault();
    try{
      const response = await axios.post(`${BACKEND_URL}/api/login`, {
        email,
        password,
      });
      localStorage.setItem("authToken", response?.data?.token);
      AdminLoginUpdater();
      navigate("/all-dishes"); // Redirect after login
      notify.success(response?.data?.message || "Logged in");
    }catch(error){
      notify.error(error?.response?.data?.message || "Something went wrong");
    }
  };

  return (
    <div className="Admin-login-container">
      <form className="login-form" onSubmit={handleSubmit}>
        <h2>Admin Login</h2>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit">Login</button>
      </form>
    </div>
  );
};

export default AdminLogin;
