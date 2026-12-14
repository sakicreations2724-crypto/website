import { createContext, useContext } from "react";
import catalog from "../catalog.js";
import defaultCategories from "../default-categories.js";

export const initial = catalog;
export const cats = defaultCategories.map((category) => [
  category.name,
  category.description,
  category.icon,
]);
export { defaultCategories };
export const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);
export const money = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
