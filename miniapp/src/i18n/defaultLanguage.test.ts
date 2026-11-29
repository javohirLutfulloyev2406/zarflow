import { describe, expect, it } from "vitest";

import { defaultLanguageFor } from "./defaultLanguage";

describe("defaultLanguageFor", () => {
  it("maps a ru-prefixed language code to ru", () => {
    expect(defaultLanguageFor("ru")).toBe("ru");
    expect(defaultLanguageFor("ru-RU")).toBe("ru");
  });

  it("maps an en-prefixed language code to en", () => {
    expect(defaultLanguageFor("en")).toBe("en");
    expect(defaultLanguageFor("en-US")).toBe("en");
  });

  it("maps anything else to uz", () => {
    expect(defaultLanguageFor("uz")).toBe("uz");
    expect(defaultLanguageFor("fr")).toBe("uz");
    expect(defaultLanguageFor(undefined)).toBe("uz");
  });
});
