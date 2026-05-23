import i18n from '@/i18n';

export function translateCategory(category: string): string {
  const key = `categories.${category}`;
  const translated = i18n.t(key);
  return translated === key ? category : translated;
}
