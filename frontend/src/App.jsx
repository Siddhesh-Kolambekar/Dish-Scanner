// App.jsx
import { Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
import Navbar from "./components/Navbar.jsx";
// import AllDishes from "./components/AllDishes.jsx";
// import AddDish from "./components/AddDish.jsx";
// import EditDish from "./components/EditDish.jsx";
// import Home from "./components/Scanner.jsx";
// import NotFound from "./components/notFound.jsx";
// import Scanner from "./components/Scanner.jsx";
// import Login from "./components/Login.jsx";
// import SignUp from "./components/Signup.jsx";
// import Home from "./components/Home.jsx";
// import AdminLogin from "./components/Admin/AdminLogin.jsx";
// import { NotAdmin } from "./components/Route/NotAdmin.jsx";
// import ProtectedRoutes from "./components/Route/ProtectedRoutes.jsx";
// import Calorie from "./components/Calorie.jsx";
// import Team from "./components/Team.jsx";
// import About from "./components/About.jsx";
// import KnowWhy from "./components/KnowWhy.jsx";

const AllDishes = lazy(() => import("./components/AllDishes.jsx"));
const AddDish = lazy(() => import("./components/AddDish.jsx"));
const EditDish = lazy(() => import("./components/EditDish.jsx"));
const NotFound = lazy(() => import("./components/notFound.jsx"));
const Scanner = lazy(() => import("./components/Scanner.jsx"));
const Login = lazy(() => import("./components/Login.jsx"));
const SignUp = lazy(() => import("./components/Signup.jsx"));
const Home = lazy(() => import("./components/Home.jsx"));
const Calorie = lazy(() => import("./components/Calorie.jsx"));
const Team = lazy(() => import("./components/Team.jsx"));
const About = lazy(() => import("./components/About.jsx"));
const KnowWhy = lazy(() => import("./components/KnowWhy.jsx"));

function App() {
  return (
    <div>
      <Navbar />
      <Suspense fallback={<div>Loading...</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/Calorie" element={<Calorie />} />
          <Route path="/Team" element={<Team />} />
          <Route path="/About" element={<About />} />
          <Route path="/KnowWhy" element={<KnowWhy />} />

          <Route path="/Scanner" element={<Scanner />} />
          <Route path="/Login" element={<Login />} />
          <Route path="/Signup" element={<SignUp />} />

          {/* <Route element={<ProtectedRoutes />}> */}
          <Route path="/all-dishes" element={<AllDishes />} />
          <Route path="/add-dish" element={<AddDish />} />
          <Route path="/edit/:id" element={<EditDish />} />
          {/* </Route> */}

          {/* <Route path="/notAdmin" element={<NotAdmin />} />
        <Route path="/AdminLogin" element={<AdminLogin />} /> */}

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </div>
  );
}

export default App;
