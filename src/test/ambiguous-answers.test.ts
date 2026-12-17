import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/data/questions";
import { matchAnswer, suggestAnswer } from "@/lib/answerEvaluator";

const category = (id: string) => {
  const found = CATEGORIES.find((c) => c.id === id);
  if (!found) throw new Error(`missing category ${id}`);
  return found;
};

// A bare surname shared by several people counts as the most familiar one; the full
// name always wins. Changing this changes what players are served, so it is pinned.
describe("shared surnames", () => {
  it("credit a bare surname to the most familiar person", () => {
    expect(matchAnswer(category("olympiavoittaja"), "Kolehmainen")?.name).toBe("Hannes Kolehmainen");
    expect(matchAnswer(category("arkkitehti"), "Aalto")?.name).toBe("Alvar Aalto");
    expect(matchAnswer(category("olympiavoittaja"), "Rantanen")?.name).toBe("Heli Rantanen");
  });

  it("lets a full name beat the shared surname", () => {
    expect(matchAnswer(category("olympiavoittaja"), "Mikko Kolehmainen")?.name).toBe("Mikko Kolehmainen");
    expect(matchAnswer(category("olympiavoittaja"), "Siiri Rantanen")?.name).toBe("Siiri Rantanen");
  });

  it("never gives a bare surname a rarer rating than any person who carries it", () => {
    for (const id of ["olympiavoittaja", "kuvataiteilija", "arkkitehti", "saveltaja", "finlandia"]) {
      const answers = category(id).answers;
      for (const [, name] of answers) {
        const surname = name.split(" ").pop() ?? name;
        const rarest = Math.min(
          ...answers.filter(([, n]) => n.split(" ").pop() === surname).map(([r]) => r),
        );
        const got = matchAnswer(category(id), surname);
        expect(got?.rarity, surname).toBeLessThanOrEqual(rarest);
      }
    }
  });
});

describe("did you mean", () => {
  it("suggests the closest answer for a near miss or an unfinished name", () => {
    expect(suggestAnswer(category("kalevala"), "Lohu")).toBe("Louhi");
    expect(suggestAnswer(category("kalevala"), "Väinämö")).toBe("Väinämöinen");
  });

  it("stays quiet for accepted answers, short input and nonsense", () => {
    expect(suggestAnswer(category("kalevala"), "Väinämöinen")).toBeNull();
    expect(suggestAnswer(category("kalevala"), "Vä")).toBeNull();
    expect(suggestAnswer(category("kalevala"), "banaani")).toBeNull();
    expect(suggestAnswer(category("kunta"), "qwertyuiop")).toBeNull();
  });

  it("cannot be used to read the dictionary out: single letters reveal nothing", () => {
    for (const c of CATEGORIES) {
      for (const letter of "abcdefghijklmnopqrstuvwxyzåäö") {
        expect(suggestAnswer(c, letter), `${c.id}: ${letter}`).toBeNull();
      }
    }
  });
});
