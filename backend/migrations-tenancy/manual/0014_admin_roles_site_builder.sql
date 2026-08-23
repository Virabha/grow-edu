CREATE TABLE IF NOT EXISTS admin_roles (
  organization_id text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  role_id         text PRIMARY KEY,
  name            text NOT NULL,
  description     text,
  permissions     jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_system       boolean NOT NULL DEFAULT false,
  is_deleted      boolean NOT NULL DEFAULT false,
  created_at      timestamp NOT NULL DEFAULT now(),
  updated_at      timestamp NOT NULL DEFAULT now(),
  CONSTRAINT admin_roles_organization_name_unique UNIQUE (organization_id, name)
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS home_sections (
  organization_id text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  section_id      text PRIMARY KEY,
  key             text NOT NULL,
  title           text,
  subtitle        text,
  display_order   integer NOT NULL DEFAULT 0,
  visible         boolean NOT NULL DEFAULT true,
  config          jsonb DEFAULT '{}'::jsonb,
  created_at      timestamp NOT NULL DEFAULT now(),
  updated_at      timestamp NOT NULL DEFAULT now(),
  CONSTRAINT home_sections_organization_key_unique UNIQUE (organization_id, key)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS home_sections_order_idx ON home_sections (display_order);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS menus (
  organization_id text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  menu_id         text PRIMARY KEY,
  key             text NOT NULL,
  name            text NOT NULL,
  created_at      timestamp NOT NULL DEFAULT now(),
  updated_at      timestamp NOT NULL DEFAULT now(),
  CONSTRAINT menus_organization_key_unique UNIQUE (organization_id, key)
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS menu_items (
  organization_id  text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  item_id          text PRIMARY KEY,
  menu_id          text NOT NULL,
  parent_item_id   text,
  label            text NOT NULL,
  url              text NOT NULL,
  display_order    integer NOT NULL DEFAULT 0,
  open_in_new_tab  boolean NOT NULL DEFAULT false,
  is_visible       boolean NOT NULL DEFAULT true,
  created_at       timestamp NOT NULL DEFAULT now(),
  updated_at       timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS menu_items_menu_idx ON menu_items (menu_id, display_order);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS menu_items_parent_idx ON menu_items (parent_item_id);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS themes (
  organization_id text NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001',
  theme_id        text PRIMARY KEY,
  name            text NOT NULL,
  tokens          jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active       boolean NOT NULL DEFAULT false,
  is_deleted      boolean NOT NULL DEFAULT false,
  created_at      timestamp NOT NULL DEFAULT now(),
  updated_at      timestamp NOT NULL DEFAULT now(),
  CONSTRAINT themes_organization_name_unique UNIQUE (organization_id, name)
);
