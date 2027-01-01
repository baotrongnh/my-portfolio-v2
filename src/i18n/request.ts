import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async () => {
     const store = await cookies();
     const storedLocale = store.get('NHBT_LOCALE')?.value;
     const locale = storedLocale === 'vi' ? 'vi' : 'en';

     return {
          locale,
          messages: (await import(`../../messages/${locale}.json`)).default
     };
});