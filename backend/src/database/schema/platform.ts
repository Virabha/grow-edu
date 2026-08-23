import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  index,
  jsonb,
  unique,
} from "drizzle-orm/pg-core";
import { badgeCriteriaEnum } from "./enums";
import { organizationId } from "./organizations";

export const instructorBadges = pgTable(
  "instructor_badges",
  {
    organizationId: organizationId(),
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    description: text("description").notNull(),
    icon: text("icon"),
    colour: text("colour"),
    criteriaType: badgeCriteriaEnum("criteria_type").notNull().default("MANUAL"),
    criteriaValue: integer("criteria_value"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    activeIdx: index("instructor_badges_is_active_idx").on(table.isActive),
  }),
);

export const adminRoles = pgTable(
  "admin_roles",
  {
    organizationId: organizationId(),
    roleId: text("role_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    description: text("description"),
    permissions: jsonb("permissions").$type<string[]>().notNull().default([]),
    isSystem: boolean("is_system").notNull().default(false),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    nameKey: unique("admin_roles_organization_name_unique").on(
      table.organizationId,
      table.name,
    ),
  }),
);

export const homeSections = pgTable(
  "home_sections",
  {
    organizationId: organizationId(),
    sectionId: text("section_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    key: text("key").notNull(),
    title: text("title"),
    subtitle: text("subtitle"),
    displayOrder: integer("display_order").notNull().default(0),
    visible: boolean("visible").notNull().default(true),
    config: jsonb("config").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    keyUnique: unique("home_sections_organization_key_unique").on(
      table.organizationId,
      table.key,
    ),
    orderIdx: index("home_sections_order_idx").on(table.displayOrder),
  }),
);

export const menus = pgTable(
  "menus",
  {
    organizationId: organizationId(),
    menuId: text("menu_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    key: text("key").notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    keyUnique: unique("menus_organization_key_unique").on(
      table.organizationId,
      table.key,
    ),
  }),
);

export const menuItems = pgTable(
  "menu_items",
  {
    organizationId: organizationId(),
    itemId: text("item_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    menuId: text("menu_id").notNull(),
    parentItemId: text("parent_item_id"),
    label: text("label").notNull(),
    url: text("url").notNull(),
    displayOrder: integer("display_order").notNull().default(0),
    openInNewTab: boolean("open_in_new_tab").notNull().default(false),
    isVisible: boolean("is_visible").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    menuIdx: index("menu_items_menu_idx").on(table.menuId, table.displayOrder),
    parentIdx: index("menu_items_parent_idx").on(table.parentItemId),
  }),
);

export const themes = pgTable(
  "themes",
  {
    organizationId: organizationId(),
    themeId: text("theme_id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    tokens: jsonb("tokens").$type<Record<string, string>>().notNull().default({}),
    isActive: boolean("is_active").notNull().default(false),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => ({
    nameKey: unique("themes_organization_name_unique").on(
      table.organizationId,
      table.name,
    ),
  }),
);
