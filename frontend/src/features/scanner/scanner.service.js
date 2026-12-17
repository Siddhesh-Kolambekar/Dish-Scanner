import apiClient from "../../lib/api-client";

// Resolve a scanned QR token to its dish.
export const scanDishQr = (token) =>
  apiClient
    .post("/api/dishes/scan", { token })
    .then((response) => response.data);
