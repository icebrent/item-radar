import * as vendor from '../vendor/pako'

// Keep the native mini-program self-contained; types come from the pinned npm package.
const pako = vendor as unknown as typeof import('pako')
export const gzip = pako.gzip
export const Inflate = pako.Inflate
