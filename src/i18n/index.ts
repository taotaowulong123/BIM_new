import { createI18n } from 'vue-i18n'
import zhCN from './locales/zh-CN'
import en from './locales/en'

export const SUPPORTED_LOCALES = ['zh-CN', 'en'] as const
export type Locale = typeof SUPPORTED_LOCALES[number]

const STORAGE_KEY = 'bim-locale'

function detectLocale(): Locale {
  const saved = localStorage.getItem(STORAGE_KEY) as Locale | null
  if (saved && SUPPORTED_LOCALES.includes(saved)) return saved
  return 'zh-CN'
}

const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: detectLocale(),
  fallbackLocale: 'zh-CN',
  missingWarn: false,
  fallbackWarn: false,
  messages: {
    'zh-CN': zhCN,
    'en': en
  }
})

export function setLocale(locale: Locale) {
  i18n.global.locale.value = locale
  localStorage.setItem(STORAGE_KEY, locale)
  document.documentElement.lang = locale
}

export function getLocale(): Locale {
  return i18n.global.locale.value as Locale
}

/**
 * 翻译动态属性键。
 * 例如 translateGroup('约束') / translateField('明细表标高') / translateCategory('墙')
 * 若字典中没有命中，则原样返回。
 */
export function translateGroup(key: string): string {
  if (!key) return key
  const path = `attribute.groups.${key}`
  return i18n.global.te(path) ? (i18n.global.t(path) as string) : key
}

export function translateField(key: string): string {
  if (!key) return key
  const path = `attribute.fields.${key}`
  return i18n.global.te(path) ? (i18n.global.t(path) as string) : key
}

/**
 * 翻译属性右侧的枚举值，例如 '按类型' / '新构造' / '无' / 'Yes' 等。
 * 非枚举（数字、ID、自由文本）会原样返回。
 */
export function translateValue(value: any): any {
  if (value === null || value === undefined) return value
  if (typeof value !== 'string') return value
  const path = `attribute.values.${value}`
  return i18n.global.te(path) ? (i18n.global.t(path) as string) : value
}

export function translateCategory(key: string): string {
  if (!key) return key
  const path = `tree.categories.${key}`
  return i18n.global.te(path) ? (i18n.global.t(path) as string) : key
}

export default i18n
