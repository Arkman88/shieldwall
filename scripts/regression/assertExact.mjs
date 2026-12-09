import { isDeepStrictEqual } from 'node:util'

// No epsilon or rounding: find the first differing path, including missing fields.
export const assertExact = (actual, expected, path = 'state') => {
  const same = isDeepStrictEqual(actual, expected)

  if (same === false) {
    if (actual !== null && expected !== null && typeof actual === 'object' && typeof expected === 'object') {
      const keys = [...new Set([...Object.keys(expected), ...Object.keys(actual)])]

      for (const key of keys) {
        assertExact(actual[key], expected[key], `${path}.${key}`)
      }
    }
    throw new Error(`${path}: actual=${JSON.stringify(actual)} expected=${JSON.stringify(expected)}`)
  }
}
