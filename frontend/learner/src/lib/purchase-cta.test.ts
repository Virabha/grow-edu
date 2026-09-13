import assert from "node:assert/strict";
import test from "node:test";
import { buildPurchaseCta } from "./purchase-cta.ts";

const base = {
  slug: "aditya-asdlfkdsjfl",
  price: 0,
  currency: "INR",
  pendingPaymentId: null,
  pendingPaymentStatus: null,
  enrolledHref: "/batches/aditya-asdlfkdsjfl",
} as const;

test("guest free batch shows sign-in CTA to login redirect", () => {
  const cta = buildPurchaseCta({ ...base, isLoggedIn: false, isEnrolled: false });
  assert.equal(cta.label, "Sign in to enroll for free");
  assert.equal(
    cta.href,
    "/login?redirect=%2Fbatches%2Faditya-asdlfkdsjfl%2Fcheckout",
  );
});

test("logged-in not enrolled free batch shows enroll CTA to checkout", () => {
  const cta = buildPurchaseCta({ ...base, isLoggedIn: true, isEnrolled: false });
  assert.equal(cta.label, "Enroll for free");
  assert.equal(cta.href, "/batches/aditya-asdlfkdsjfl/checkout");
});

test("logged-in enrolled never shows enroll or checkout", () => {
  const cta = buildPurchaseCta({
    ...base,
    isLoggedIn: true,
    isEnrolled: true,
    enrolledLabel: "Go to batch",
  });
  assert.equal(cta.label, "Go to batch");
  assert.equal(cta.href, "/batches/aditya-asdlfkdsjfl");
  assert.doesNotMatch(cta.label, /sign in|enroll/i);
  assert.doesNotMatch(cta.href, /checkout|login/);
});

test("paid logged-in not enrolled uses price copy", () => {
  const cta = buildPurchaseCta({
    ...base,
    price: 499,
    isLoggedIn: true,
    isEnrolled: false,
  });
  assert.equal(cta.label, "Enroll — INR 499");
  assert.equal(cta.href, "/batches/aditya-asdlfkdsjfl/checkout");
});
