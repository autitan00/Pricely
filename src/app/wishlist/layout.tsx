import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Wishlist — Pricely",
  description: "Your saved UAE electronics comparisons, stored locally in this browser.",
};

export default function WishlistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
