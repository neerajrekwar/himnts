export type CategoryGroup =
  | "Wedding"
  | "Personal"
  | "Corporate"
  | "Festive"
  | "Custom";

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  group: CategoryGroup;
  description: string;
  startingPrice: number;
  displayOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  updatedAt: string;
}

export type PackageStatus = "Active" | "Draft" | "Archived";

export interface AdminPackage {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  price: number;
  mrp: number;
  duration: string;
  spaceRequired: string;
  highlights: string[];
  description: string;
  status: PackageStatus;
  isFeatured: boolean;
  sameDayEligible: boolean;
  updatedAt: string;
}

export type BlogStatus = "Published" | "Draft" | "Scheduled";

export interface AdminBlogPost {
  id: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  seoTitle: string;
  seoDescription: string;
  readTime: string;
  status: BlogStatus;
  publishedAt: string;
  updatedAt: string;
}

export type CouponDiscountType = "percentage" | "flat";

export interface AdminCoupon {
  id: string;
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscount: number;
  usageLimit: number;
  usedCount: number;
  applicableCategory: string;
  expiresAt: string;
  isActive: boolean;
  updatedAt: string;
}

export type BookingWorkflowStatus =
  | "Confirmed"
  | "Stylist Assigned"
  | "In Progress"
  | "Completed"
  | "Pickup Pending"
  | "Cancelled";

export type PaymentStatus = "Paid" | "Pay After Setup" | "Refunded";

export interface AdminBooking {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  userId?: string;
  packageTitle: string;
  categoryName: string;
  eventDate: string;
  timeSlot: string;
  pincode: string;
  area: string;
  totalAmount: number;
  couponCode: string;
  paymentStatus: PaymentStatus;
  status: BookingWorkflowStatus;
  assignedStylist: string;
  notes: string;
  createdAt: string;
}

export interface AdminServiceArea {
  id: string;
  zoneName: string;
  city: string;
  pincodes: string[];
  expressSla: string;
  deliveryFee: number;
  isSameDayAvailable: boolean;
  isActive: boolean;
  updatedAt: string;
}

export type AddonInputMode = "none" | "digits" | "text";

export interface AdminAddon {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  isRented: boolean;
  requiresCustomInput: AddonInputMode;
  stockCount: number;
  isActive: boolean;
  updatedAt: string;
}

export interface AdminSiteSettings {
  brandName: string;
  whatsappNumber: string;
  supportPhone: string;
  conciergeEmail: string;
  studioAddress: string;
  operatingHours: string;
  announcementEnabled: boolean;
  announcementText: string;
  sameDayCutoffHours: number;
  freeRescheduleHours: number;
  fullRefundHours: number;
  updatedAt: string;
}

export type AdminResourceKey =
  | "categories"
  | "packages"
  | "blogs"
  | "coupons"
  | "bookings"
  | "service-areas"
  | "addons";

export type UserRole = "admin" | "user" | "worker";

export interface RoleAccount {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone: string;
  crewName: string;
  isActive: boolean;
  salt: string;
  hash: string;
  createdAt: string;
  updatedAt: string;
}

export type PublicRoleAccount = Omit<RoleAccount, "salt" | "hash">;

export interface AdminCredentialRecord {
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
}

export interface WorkerDecorationService {
  id: string;
  workerId: string;
  workerSlug: string;
  workerName: string;
  crewName: string;
  sku: string;
  title: string;
  category: string;
  price: number;
  mrp: number;
  setupDuration: string;
  spaceRequired: string;
  inclusions: string[];
  description: string;
  serviceZones: string[];
  sameDayAvailable: boolean;
  isActive: boolean;
  updatedAt: string;
}

export interface WorkerPublicProfile {
  id: string;
  slug: string;
  name: string;
  crewName: string;
  phone: string;
  specialty: string;
  zones: string[];
  completedJobs: number;
  activeJobs: number;
  services: WorkerDecorationService[];
}

export interface AdminDatabaseSchema {
  credential: AdminCredentialRecord | null;
  accounts: RoleAccount[];
  workerServices: WorkerDecorationService[];
  categories: AdminCategory[];
  packages: AdminPackage[];
  blogs: AdminBlogPost[];
  coupons: AdminCoupon[];
  bookings: AdminBooking[];
  serviceAreas: AdminServiceArea[];
  addons: AdminAddon[];
  settings: AdminSiteSettings;
}

export interface AdminOverviewPayload {
  metrics: {
    totalRevenue: number;
    activeBookings: number;
    completedBookings: number;
    publishedPackages: number;
    totalCategories: number;
    publishedBlogs: number;
    activeCoupons: number;
    activeServiceAreas: number;
  };
  recentBookings: AdminBooking[];
  categorySummary: {
    group: CategoryGroup;
    categoryCount: number;
    packageCount: number;
  }[];
  storageDriver: "neon-postgres" | "upstash-redis" | "server-file";
}
