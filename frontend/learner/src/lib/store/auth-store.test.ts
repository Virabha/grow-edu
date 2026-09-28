import assert from "node:assert/strict";
import test from "node:test";
import { useAuthStore } from "./auth-store.ts";

test("hydration finishes even though the store is still initializing", () => {
  const state = useAuthStore.getState();
  assert.equal(state.isHydrated, true);
  assert.equal(state.user, null);
  assert.equal(useAuthStore.persist.hasHydrated(), true);
});
