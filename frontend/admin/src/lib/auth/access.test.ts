import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  dashboardForRole,
  isHomeAlias,
  resolvePostLoginPath,
  roleAllowsPath,
} from "./access.ts";

describe("dashboardForRole", () => {
  it("maps each staff role to its home", () => {
    assert.equal(dashboardForRole("PLATFORM_ADMIN"), "/admin/dashboard");
    assert.equal(dashboardForRole("INSTRUCTOR"), "/instructor/dashboard");
    assert.equal(dashboardForRole("CORPORATE_ADMIN"), "/corporate/dashboard");
  });
});

describe("isHomeAlias", () => {
  it("treats /dashboard, role roots, and role dashboards as homes, not nested resources", () => {
    assert.equal(isHomeAlias("/dashboard"), true);
    assert.equal(isHomeAlias("/admin"), true);
    assert.equal(isHomeAlias("/admin/dashboard"), true);
    assert.equal(isHomeAlias("/instructor/dashboard"), true);
    assert.equal(isHomeAlias("/corporate/dashboard"), true);
    assert.equal(isHomeAlias("/admin/users"), false);
  });
});

describe("roleAllowsPath", () => {
  it("denies /dashboard as a real resource but allows it as a home alias", () => {
    assert.equal(roleAllowsPath("PLATFORM_ADMIN", "/dashboard"), true);
    assert.equal(roleAllowsPath("PLATFORM_ADMIN", "/admin/users"), true);
    assert.equal(roleAllowsPath("INSTRUCTOR", "/admin/users"), false);
    assert.equal(roleAllowsPath("INSTRUCTOR", "/admin/batches/abc"), true);
    assert.equal(roleAllowsPath("CORPORATE_ADMIN", "/admin"), true);
    assert.equal(roleAllowsPath("CORPORATE_ADMIN", "/admin/users"), false);
  });
});

describe("resolvePostLoginPath", () => {
  it("does not send a just-logged-in admin to /dashboard or /", () => {
    assert.equal(
      resolvePostLoginPath("PLATFORM_ADMIN", "/dashboard"),
      "/admin/dashboard",
    );
    assert.equal(resolvePostLoginPath("PLATFORM_ADMIN", "/"), "/admin/dashboard");
    assert.equal(
      resolvePostLoginPath("PLATFORM_ADMIN", "/admin"),
      "/admin/dashboard",
    );
    assert.equal(
      resolvePostLoginPath("INSTRUCTOR", "/admin/dashboard"),
      "/instructor/dashboard",
    );
  });

  it("keeps a safe in-role redirect", () => {
    assert.equal(
      resolvePostLoginPath("PLATFORM_ADMIN", "/admin/users"),
      "/admin/users",
    );
  });

  it("ignores a redirect the role cannot open", () => {
    assert.equal(
      resolvePostLoginPath("INSTRUCTOR", "/admin/users"),
      "/instructor/dashboard",
    );
    assert.equal(
      resolvePostLoginPath("INSTRUCTOR", "//evil.example"),
      "/instructor/dashboard",
    );
  });
});
