export type Role = "DONOR" | "NGO" | "VOLUNTEER" | "ADMIN";

export type FoodCategory =
  | "COOKED_FOOD"
  | "RAW_INGREDIENTS"
  | "BAKERY"
  | "PACKAGED"
  | "FRUITS_VEGETABLES"
  | "DAIRY"
  | "OTHER";

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type DonationStatus =
  | "AVAILABLE"
  | "RESERVED"
  | "PICKED_UP"
  | "DELIVERED"
  | "EXPIRED"
  | "CANCELLED";

export interface Donation {
  id: string;
  foodName: string;
  description?: string | null;
  quantityLabel: string;
  servings?: number | null;
  category: FoodCategory;
  priority: Priority;
  imageUrl?: string | null;
  pickupAddress: string;
  lat: number;
  lng: number;
  expiryTime: string;
  contactNumber: string;
  aiSummary?: string | null;
  aiImpactNote?: string | null;
  status: DonationStatus;
  createdAt: string;
  distanceKm?: number | null;
  hoursLeft?: number;
  donor?: { name: string; organizationName?: string | null; phone?: string | null };
}

export interface AiAnalysis {
  foodName: string;
  category: FoodCategory;
  servings: number;
  priority: Priority;
  pickupWithinHours: number;
  summary: string;
  impactNote: string;
}

export interface DashboardStats {
  donationsToday: number;
  mealsRescued: number;
  activeNgos: number;
  foodSavedKg: number;
  totalDonations: number;
}

export interface MatchResult {
  donationId: string;
  matches: {
    ngoId: string;
    name: string;
    distanceKm: number;
    capacity: number | null;
    score: number;
  }[];
}
