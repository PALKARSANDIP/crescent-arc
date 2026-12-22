import { getRequestConfig } from "next-intl/server";

// One locale for now. Adding one means a messages file and locale routing.
export const defaultLocale = "en";

export default getRequestConfig(async () => ({
  locale: defaultLocale,
  messages: (await import(`./messages/${defaultLocale}.json`)).default,
}));
