import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  boolean,
  int,
  double,
  json,
  bigint,
  index,
} from "drizzle-orm/mysql-core";
import type { ProductSizeVariant, StoreSettings } from "../contracts/catalog-seed";

export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  passwordHash: varchar("passwordHash", { length: 512 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export const categories = mysqlTable("categories", {
  id: varchar("id", { length: 64 }).primaryKey(),
  nameAr: varchar("nameAr", { length: 255 }).notNull(),
  nameHe: varchar("nameHe", { length: 255 }).notNull(),
  descriptionAr: text("descriptionAr").notNull(),
  descriptionHe: text("descriptionHe").notNull(),
  image: text("image").notNull(),
  active: boolean("active").default(true).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
});

export const products = mysqlTable("products", {
  id: varchar("id", { length: 64 }).primaryKey(),
  categoryId: varchar("categoryId", { length: 64 }).notNull(),
  nameAr: varchar("nameAr", { length: 255 }).notNull(),
  nameHe: varchar("nameHe", { length: 255 }).notNull(),
  price: int("price").notNull(),
  oldPrice: int("oldPrice"),
  pricePrefixAr: varchar("pricePrefixAr", { length: 120 }),
  pricePrefixHe: varchar("pricePrefixHe", { length: 120 }),
  image: text("image").notNull(),
  hover: text("hover").notNull(),
  gallery: json("gallery").$type<string[]>().notNull(),
  badgeAr: varchar("badgeAr", { length: 120 }),
  badgeHe: varchar("badgeHe", { length: 120 }),
  rating: double("rating").default(5).notNull(),
  reviews: int("reviews").default(0).notNull(),
  descriptionAr: text("descriptionAr").notNull(),
  descriptionHe: text("descriptionHe").notNull(),
  colors: json("colors").$type<{ name: string; nameHe?: string; value: string }[]>().notNull(),
  hideColorOption: boolean("hideColorOption").default(false).notNull(),
  deliveryIncluded: boolean("deliveryIncluded").default(true).notNull(),
  sizes: json("sizes").$type<string[]>().notNull(),
  sizesHe: json("sizesHe").$type<string[]>().notNull(),
  sizeVariants: json("sizeVariants").$type<ProductSizeVariant[]>(),
  dimensionsAr: text("dimensionsAr").notNull(),
  dimensionsHe: text("dimensionsHe").notNull(),
  materialsAr: text("materialsAr").notNull(),
  materialsHe: text("materialsHe").notNull(),
  sku: varchar("sku", { length: 80 }).notNull().unique(),
  careAr: text("careAr").notNull(),
  careHe: text("careHe").notNull(),
  deliveryAr: text("deliveryAr").notNull(),
  deliveryHe: text("deliveryHe").notNull(),
  active: boolean("active").default(true).notNull(),
  outOfStock: boolean("outOfStock").default(false).notNull(),
  featured: boolean("featured").default(false).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => ({
  categoryIdx: index("products_category_idx").on(table.categoryId),
  activeIdx: index("products_active_idx").on(table.active),
}));

export const discounts = mysqlTable("discounts", {
  id: serial("id").primaryKey(),
  nameAr: varchar("nameAr", { length: 255 }).notNull(),
  nameHe: varchar("nameHe", { length: 255 }).notNull(),
  percent: int("percent").notNull(),
  scope: mysqlEnum("scope", ["all", "category", "product"]).default("all").notNull(),
  categoryId: varchar("categoryId", { length: 64 }),
  productId: varchar("productId", { length: 64 }),
  startsAt: timestamp("startsAt"),
  endsAt: timestamp("endsAt"),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
});

export const orderRequests = mysqlTable("orderRequests", {
  id: serial("id").primaryKey(),
  orderNumber: varchar("orderNumber", { length: 40 }).notNull().unique(),
  language: mysqlEnum("language", ["ar", "he"]).default("ar").notNull(),
  items: json("items").$type<{
    productId: string
    name: string
    qty: number
    color?: string
    size?: string
    price: number
    productUrl?: string
    imageUrl?: string
  }[]>().notNull(),
  total: int("total").notNull(),
  status: mysqlEnum("status", ["new", "contacted", "completed", "cancelled"]).default("new").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
}, (table) => ({
  statusIdx: index("orders_status_idx").on(table.status),
  createdIdx: index("orders_created_idx").on(table.createdAt),
}));

export const settings = mysqlTable("settings", {
  key: varchar("key", { length: 80 }).primaryKey(),
  value: json("value").$type<StoreSettings>().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().$onUpdate(() => new Date()),
});

export const files = mysqlTable("files", {
  key: varchar("key", { length: 512 }).primaryKey(),
  ownerId: bigint("ownerId", { mode: "number", unsigned: true }).notNull(),
  name: varchar("name", { length: 512 }).notNull(),
  size: int("size").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  ownerIdx: index("files_owner_idx").on(table.ownerId),
}));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type CategoryRow = typeof categories.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type DiscountRow = typeof discounts.$inferSelect;
export type OrderRequestRow = typeof orderRequests.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;
export type InsertCategory = typeof categories.$inferInsert;
export type InsertDiscount = typeof discounts.$inferInsert;

export const adminSessions = mysqlTable("adminSessions", {
  id: serial("id").primaryKey(),
  tokenHash: varchar("tokenHash", { length: 128 }).notNull().unique(),
  userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  userIdx: index("admin_sessions_user_idx").on(table.userId),
  expiryIdx: index("admin_sessions_expiry_idx").on(table.expiresAt),
}));

export type AdminSession = typeof adminSessions.$inferSelect;
