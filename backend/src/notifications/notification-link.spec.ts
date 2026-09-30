import {
  courseEditLink,
  normaliseNotificationLink,
} from "./notifications.service";

describe("normaliseNotificationLink", () => {
  it("rewrites the legacy course-edit scheme to the instructor editor route", () => {
    expect(
      normaliseNotificationLink(
        "course-edit:2f6b5b52-3f5d-4d6b-9b8e-4f1a2c3d4e5f",
      ),
    ).toBe("/instructor/courses/2f6b5b52-3f5d-4d6b-9b8e-4f1a2c3d4e5f/edit");
  });

  it("builds the same route through the helper", () => {
    expect(courseEditLink("abc-123")).toBe("/instructor/courses/abc-123/edit");
  });

  it("keeps in-app paths as they are", () => {
    expect(normaliseNotificationLink("/batches/algebra/certificate")).toBe(
      "/batches/algebra/certificate",
    );
    expect(normaliseNotificationLink("  /instructor/doubts  ")).toBe(
      "/instructor/doubts",
    );
  });

  it("keeps absolute https links", () => {
    expect(normaliseNotificationLink("https://grotutor.com/help")).toBe(
      "https://grotutor.com/help",
    );
  });

  it("drops anything that would trigger a protocol handler", () => {
    for (const value of [
      "course-review:abc",
      "mailto:someone@example.com",
      "javascript:alert(1)",
      "tel:+911234567890",
      "intent://open",
      "http://insecure.example.com",
    ]) {
      expect(normaliseNotificationLink(value)).toBeUndefined();
    }
  });

  it("drops protocol-relative links that would leave the app", () => {
    expect(normaliseNotificationLink("//evil.example.com/steal")).toBeUndefined();
  });

  it("drops blank and absent links", () => {
    expect(normaliseNotificationLink(undefined)).toBeUndefined();
    expect(normaliseNotificationLink(null)).toBeUndefined();
    expect(normaliseNotificationLink("   ")).toBeUndefined();
  });
});
