import { Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
import Navbar from "./components/Navbar";
import RequireAuth from "./components/Route/RequireAuth";

// import AllDishes from "./components/AllDishes";
// import AddDish from "./components/AddDish";
// import EditDish from "./components/EditDish";
// import Home from "./components/Scanner";
// import NotFound from "./components/notFound";
// import Scanner from "./components/Scanner";
// import Login from "./components/Login";
// import SignUp from "./components/Signup";
// import Home from "./components/Home";
// import AdminLogin from "./components/Admin/AdminLogin";
// import { NotAdmin } from "./components/Route/NotAdmin";
// import ProtectedRoutes from "./components/Route/ProtectedRoutes";
// import Calorie from "./components/Calorie";
// import Team from "./components/Team";
// import About from "./components/About";
// import KnowWhy from "./components/KnowWhy";

const AllDishes = lazy(() => import("./components/AllDishes"));
const AddDish = lazy(() => import("./components/AddDish"));
const EditDish = lazy(() => import("./components/EditDish"));
const NotFound = lazy(() => import("./components/notFound"));
const Scanner = lazy(() => import("./components/Scanner"));
const Login = lazy(() => import("./components/Login"));
const SignUp = lazy(() => import("./components/Signup"));
const Home = lazy(() => import("./components/Home"));
const Calorie = lazy(() => import("./components/Calorie"));
const Team = lazy(() => import("./components/Team"));
const About = lazy(() => import("./components/About"));
const KnowWhy = lazy(() => import("./components/KnowWhy"));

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
          <Route element={<RequireAuth />}>
            <Route path="/add-dish" element={<AddDish />} />
            <Route path="/edit/:id" element={<EditDish />} />
          </Route>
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
