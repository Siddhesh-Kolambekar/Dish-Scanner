import apiClient from "../../lib/api-client";

const unwrap = (request) => request.then((response) => response.data);

export const login = ({ email, password }) =>
  unwrap(apiClient.post("/api/login", { email, password }));

export const register = ({ name, email, password }) =>
  unwrap(apiClient.post("/api/register", { name, email, password }));
