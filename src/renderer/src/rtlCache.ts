import createCache, { type EmotionCache } from '@emotion/cache'
import { prefixer } from 'stylis'
import rtlPlugin from 'stylis-plugin-rtl'

export const rtlCache: EmotionCache = createCache({
  key: 'muirtl',
  stylisPlugins: [prefixer, rtlPlugin]
})
