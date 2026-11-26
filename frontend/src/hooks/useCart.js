import { useContext } from "react";
import { CartContext } from "../context/CartContext";

export default function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useCart must be used within CartProvider.");
  return cart;
}
