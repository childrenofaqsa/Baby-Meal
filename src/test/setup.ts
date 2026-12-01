import '@testing-library/jest-dom/vitest'

/**
 * jsdom structuredClone turns Blob into {}. Patch Blob to keep a sync byte
 * mirror, and wrap structuredClone so IndexedDB (fake-indexeddb) round-trips
 * photo blobs used by backup tests.
 */
const NativeBlob = globalThis.Blob

class TestBlob extends NativeBlob {
  readonly __bytes: Uint8Array

  constructor(blobParts?: BlobPart[], options?: BlobPropertyBag) {
    const parts = blobParts ?? []
    const chunks: Uint8Array[] = []
    for (const part of parts) {
      if (typeof part === 'string') {
        chunks.push(new TextEncoder().encode(part))
      } else if (part instanceof ArrayBuffer) {
        chunks.push(new Uint8Array(part.slice(0)))
      } else if (ArrayBuffer.isView(part)) {
        chunks.push(
          new Uint8Array(part.buffer.slice(part.byteOffset, part.byteOffset + part.byteLength)),
        )
      } else if (part instanceof NativeBlob) {
        const mirrored = part as TestBlob
        if (mirrored.__bytes) chunks.push(mirrored.__bytes)
      }
    }
    const total = chunks.reduce((n, c) => n + c.length, 0)
    const bytes = new Uint8Array(total)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.length
    }
    super([bytes], options)
    this.__bytes = bytes
  }
}

globalThis.Blob = TestBlob as typeof Blob

const nativeClone = globalThis.structuredClone.bind(globalThis)

function reviveBlobs<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (value instanceof NativeBlob) {
    const mirrored = value as unknown as TestBlob
    const bytes = mirrored.__bytes ?? new Uint8Array()
    return new TestBlob([bytes.slice()], {
      type: value.type,
    }) as T
  }
  if (value === null || typeof value !== 'object') return value
  if (seen.has(value as object)) return seen.get(value as object) as T

  if (Array.isArray(value)) {
    const next: unknown[] = []
    seen.set(value as object, next)
    for (const item of value) next.push(reviveBlobs(item, seen))
    return next as T
  }

  if (
    value instanceof Date ||
    value instanceof RegExp ||
    value instanceof Map ||
    value instanceof Set ||
    value instanceof ArrayBuffer ||
    ArrayBuffer.isView(value)
  ) {
    return nativeClone(value)
  }

  const out: Record<string, unknown> = {}
  seen.set(value as object, out)
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    out[key] = reviveBlobs(nested, seen)
  }
  return out as T
}

globalThis.structuredClone = function patchedStructuredClone<T>(
  value: T,
  options?: StructuredSerializeOptions,
): T {
  if (value instanceof NativeBlob) {
    return reviveBlobs(value)
  }
  try {
    const cloned = nativeClone(value, options)
    // If any Blob became a plain empty object, rebuild from our mirror.
    return fixBrokenBlobs(value, cloned)
  } catch {
    return reviveBlobs(value)
  }
} as typeof structuredClone

function fixBrokenBlobs<T>(original: T, cloned: T): T {
  if (original instanceof NativeBlob) {
    if (cloned instanceof NativeBlob) return cloned
    return reviveBlobs(original)
  }
  if (!original || typeof original !== 'object' || !cloned || typeof cloned !== 'object') {
    return cloned
  }
  if (Array.isArray(original) && Array.isArray(cloned)) {
    return original.map((item, index) => fixBrokenBlobs(item, cloned[index])) as T
  }
  const result = { ...(cloned as object) } as Record<string, unknown>
  for (const key of Object.keys(original as object)) {
    result[key] = fixBrokenBlobs(
      (original as Record<string, unknown>)[key],
      (cloned as Record<string, unknown>)[key],
    )
  }
  return result as T
}
