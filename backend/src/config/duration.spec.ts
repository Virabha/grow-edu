import { durationToMs } from "./duration";

describe("durationToMs", () => {
  it("reads the suffixes jsonwebtoken accepts", () => {
    expect(durationToMs("7d")).toBe(604_800_000);
    expect(durationToMs("12h")).toBe(43_200_000);
    expect(durationToMs("30m")).toBe(1_800_000);
    expect(durationToMs("45s")).toBe(45_000);
    expect(durationToMs("250ms")).toBe(250);
  });

  it("treats a bare number as seconds, as jsonwebtoken does", () => {
    expect(durationToMs("3600")).toBe(3_600_000);
  });

  it("tolerates whitespace and capitals", () => {
    expect(durationToMs(" 7D ")).toBe(604_800_000);
  });

  it("refuses a value it would otherwise guess at", () => {
    expect(() => durationToMs("soon")).toThrow(/not a duration/);
    expect(() => durationToMs("")).toThrow(/not a duration/);
    expect(() => durationToMs("7 days")).toThrow(/not a duration/);
  });
});
