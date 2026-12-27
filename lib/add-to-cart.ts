import "server-only";
import { settings } from "./content";
// The "Add to Cart" switch in admin (Overview and Products). Off until it is turned on there: every Add to Cart button is
// hidden and Buy Now takes its place, so customers can still order.
export const ADD_TO_CART = "shop.addToCart";
export const addToCartOn = () => settings()[ADD_TO_CART] === "on";
