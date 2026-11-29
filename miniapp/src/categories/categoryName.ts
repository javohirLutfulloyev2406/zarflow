import type { Category, Language } from "../api/types";

export function categoryName(category: Category, language: Language): string {
  if (language === "ru") return category.nameRu;
  if (language === "en") return category.nameEn;
  return category.nameUz;
}
