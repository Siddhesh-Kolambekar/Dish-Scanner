import apiClient from "../../lib/api-client";

// API calls for dishes. Every function resolves to the response body.
const unwrap = (request) => request.then((response) => response.data);

export const fetchPublicDishes = () =>
  unwrap(apiClient.get("/api/dishes/public"));

export const fetchPrivateDishes = () =>
  unwrap(apiClient.get("/api/dishes/private"));

export const fetchDishesSharedByMe = () =>
  unwrap(apiClient.get("/api/dishes/shared-by-me"));

export const fetchDishesSharedWithMe = () =>
  unwrap(apiClient.get("/api/dishes/shared"));

export const fetchDish = (id) => unwrap(apiClient.get(`/api/dishes/${id}`));

export const createDish = (dish) => unwrap(apiClient.post("/api/dishes", dish));

export const updateDish = (id, changes) =>
  unwrap(apiClient.put(`/api/dishes/${id}`, changes));

export const deleteDish = (id) => unwrap(apiClient.delete(`/api/dishes/${id}`));

export const generateDishQr = (id) =>
  unwrap(apiClient.post(`/api/dishes/${id}/qr`, {}));

export const fetchDishQr = (id) =>
  unwrap(apiClient.get(`/api/dishes/${id}/qr`));

export const shareDish = (id, userIds) =>
  unwrap(apiClient.post(`/api/dishes/${id}/share`, { userIds }));

export const unshareDish = (id, userIds) =>
  unwrap(apiClient.delete(`/api/dishes/${id}/share`, { data: { userIds } }));

export const searchUsers = (query) =>
  unwrap(apiClient.get("/api/users/search", { params: { q: query } }));
