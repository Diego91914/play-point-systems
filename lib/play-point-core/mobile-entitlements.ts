// Store product identifiers are intentionally unset until products are approved.
// Only server-verified entitlements may authorize a game action.
export type Membership = "free" | "disc-golf" | "social-games" | "all-access";
export type PurchaseSource = "web" | "apple" | "google";
export type MembershipProduct = {
  membership: Exclude<Membership, "free">;
  source: PurchaseSource;
  productId: string;
};

export const MEMBERSHIP_PRODUCTS: readonly MembershipProduct[] = [];

export interface PurchaseRestoration {
  // Implement only after store receipt verification is available on the server.
  restore(): Promise<{ status: "unavailable" | "verified" }>;
}

export function membershipScopes(membership: Membership): readonly string[] {
  switch (membership) {
    case "all-access": return ["disc-golf", "social-games"];
    case "disc-golf": return ["disc-golf"];
    case "social-games": return ["social-games"];
    case "free": return [];
  }
}
