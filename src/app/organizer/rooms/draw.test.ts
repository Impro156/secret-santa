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

  it("avoids same-group assignments when the room enables the rule", () => {
    const ids = ["a", "b", "c", "d"];
    const groups = new Map([["a", "north"], ["b", "north"], ["c", "south"], ["d", "south"]]);
    const draw = makeSecretSantaDraw(ids, new Set(), groups, true);
    expect(draw).not.toBeNull();
    for (const [giver, recipient] of Object.entries(draw ?? {})) expect(groups.get(giver)).not.toBe(groups.get(recipient));
  });

  it("detects an impossible same-group assignment graph", () => {
    const groups = new Map([["a", "north"], ["b", "north"], ["c", "north"]]);
    expect(makeSecretSantaDraw(["a", "b", "c"], new Set(), groups, true)).toBeNull();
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

  it("agrees with an exhaustive oracle for every four-person exclusion graph", () => {
    const ids = ["a", "b", "c", "d"];
    const possibleExclusions = ids.flatMap((giver) => ids.filter((recipient) => recipient !== giver).map((recipient) => `${giver}:${recipient}`));

    for (let mask = 0; mask < 2 ** possibleExclusions.length; mask += 1) {
      const exclusions = new Set(possibleExclusions.filter((_, index) => (mask & (1 << index)) !== 0));
      const assigned = new Set<string>();

      function canComplete(index: number): boolean {
        if (index === ids.length) return true;
        const giver = ids[index];
        for (const recipient of ids) {
          if (giver === recipient || exclusions.has(`${giver}:${recipient}`) || assigned.has(recipient)) continue;
          assigned.add(recipient);
          if (canComplete(index + 1)) return true;
          assigned.delete(recipient);
        }
        return false;
      }

      const expected = canComplete(0);
      const draw = makeSecretSantaDraw(ids, exclusions);
      expect(draw !== null, `exclusion graph ${mask}`).toBe(expected);
      if (draw) {
        expect(Object.keys(draw).sort()).toEqual([...ids].sort());
        expect(new Set(Object.values(draw)).size).toBe(ids.length);
        for (const [giver, recipient] of Object.entries(draw)) {
          expect(giver).not.toBe(recipient);
          expect(exclusions.has(`${giver}:${recipient}`)).toBe(false);
        }
      }
      assigned.clear();
    }
  });
});
