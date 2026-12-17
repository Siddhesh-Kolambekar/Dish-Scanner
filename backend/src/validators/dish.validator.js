import { z } from "zod";

const nonEmptyString = z.string().refine((value) => value.trim().length > 0);

const dishItemSchema = z.object({
  name: nonEmptyString,
  quantity: nonEmptyString,
  calories: z.number().min(0),
});

const dishItemsSchema = z.array(dishItemSchema);

// Firebase Realtime Database keys cannot contain . # $ [ ] /
export const isValidDishId = (id) =>
  typeof id === "string" &&
  id.length > 0 &&
  id.length <= 768 &&
  !/[.#$[\]/]/.test(id);

export const isValidQrToken = (token) =>
  typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);

export const isSha256Hex = (value) =>
  typeof value === "string" && /^[a-f0-9]{64}$/.test(value);

export const isNonEmptyArray = (value) =>
  Array.isArray(value) && value.length > 0;

export const isValidDishItems = (items) =>
  dishItemsSchema.safeParse(items).success;
