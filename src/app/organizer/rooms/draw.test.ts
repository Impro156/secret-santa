import { describe, expect, it } from "vitest";
import { makeSecretSantaDraw } from "./draw";

const names = ["ada", "ben", "cleo", "dev"];

describe("Secret Santa matching", () => {
  it("creates a complete one-to-one derangement", () => {
    const draw = makeSecretSantaDraw(names, new Set());
    expect(draw).not.toBeNull();
    expect(Object.keys(draw ?? {}).sort()).toEqual([...names].sort());
    expect(Object.values(draw ?? {}).sort()).toEqual([...names].sort());
    for (const [giver, recipient] of Object.entries(draw ?? {})) expect(giver).not.toBe(recipient);
  });

  it("respects directed exclusions", () => {
    const exclusions = new Set(["ada:ben", "cleo:dev"]);
    const draw = makeSecretSantaDraw(names, exclusions);
    expect(draw).not.toBeNull();
    for (const pair of exclusions) {
      const [giver, recipient] = pair.split(":");
      expect(draw?.[giver]).not.toBe(recipient);
    }
  });

  it("reports impossible constraints before persistence", () => {
    expect(makeSecretSantaDraw(["ada", "ben"], new Set(["ada:ben"]))).toBeNull();
    expect(makeSecretSantaDraw(["ada"], new Set())).toBeNull();
  });

  it("finds valid matches with difficult but satisfiable rules", () => {
    const ids = ["a", "b", "c", "d", "e"];
    const exclusions = new Set(["a:b", "a:c", "b:a", "c:a", "c:b", "d:e", "e:d"]);
    const draw = makeSecretSantaDraw(ids, exclusions);
    expect(draw).not.toBeNull();
    expect(new Set(Object.values(draw ?? {})).size).toBe(ids.length);
    for (const [giver, recipient] of Object.entries(draw ?? {})) {
      expect(giver).not.toBe(recipient);
      expect(exclusions.has(`${giver}:${recipient}`)).toBe(false);
    }
  });
});
