// Every route path in one place.
export const PATHS = Object.freeze({
  HOME: "/",
  CALORIE: "/calorie",
  TEAM: "/team",
  ABOUT: "/about",
  KNOW_WHY: "/know-why",
  SCANNER: "/scanner",
  LOGIN: "/login",
  SIGNUP: "/signup",
  ALL_DISHES: "/all-dishes",
  ADD_DISH: "/add-dish",
  EDIT_DISH: "/edit/:id",
});

/** @param {string} id Dish ID. */
export const editDishPath = (id) => `/edit/${id}`;

// Mixed-case paths from earlier versions. They redirect to the current
// path so existing bookmarks and printed links keep working.
export const LEGACY_PATHS = Object.freeze({
  "/Calorie": PATHS.CALORIE,
  "/Team": PATHS.TEAM,
  "/About": PATHS.ABOUT,
  "/KnowWhy": PATHS.KNOW_WHY,
  "/Scanner": PATHS.SCANNER,
  "/Login": PATHS.LOGIN,
  "/Signup": PATHS.SIGNUP,
});
