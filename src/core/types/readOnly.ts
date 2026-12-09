// Observation boundaries retain identity while denying writes, including nested collections.
export type ReadOnly<T> = T extends Map<infer K, infer V>
  ? ReadonlyMap<ReadOnly<K>, ReadOnly<V>>
  : T extends Set<infer V>
    ? ReadonlySet<ReadOnly<V>>
    : T extends object
      ? { readonly [K in keyof T]: ReadOnly<T[K]> }
      : T
