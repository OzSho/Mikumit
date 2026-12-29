import 'react'

declare module 'react' {
  // The type parameter must match React's SVGAttributes<T> declaration.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface SVGAttributes<T> {
    /** SVG elements accept the HTML `dir` global attribute; React's SVG typings omit it. */
    dir?: 'ltr' | 'rtl' | 'auto'
  }
}
