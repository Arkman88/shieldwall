import { BufferGeometry, Material, Mesh, Line, Points, Texture, WebGLRenderTarget, type Object3D } from 'three'

type Resource = BufferGeometry | Material | Texture | WebGLRenderTarget
export type ResourceScope = {
  own: <T extends Resource>(resource: T) => T
  share: <T extends Resource>(key: string, create: () => T) => T
  trackTree: (root: Object3D) => void
  dispose: () => void
}
export type ResourceManager = ReturnType<typeof createResourceManager>

// Each scope retains a resource once. Shared entries disappear only at the last release.
export const createResourceManager = () => {
  const references = new Map<Resource, number>()
  const shared = new Map<string, Resource>()
  const scopes = new Set<ResourceScope>()
  let disposed = false
  const createScope = (): ResourceScope => {
    const resources = new Set<Resource>()
    let active = disposed === false
    const own = <T extends Resource>(resource: T): T => {
      if (active && resources.has(resource) === false) {
        resources.add(resource)
        references.set(resource, (references.get(resource) ?? 0) + 1)
      }
      return resource
    }
    const share = <T extends Resource>(key: string, create: () => T): T => {
      const existing = shared.get(key)
      const resource = existing ?? create()

      shared.set(key, resource)
      // Keys belong to the creator; a key always denotes the same resource type.
      return own(resource as T)
    }
    const trackTree = (root: Object3D): void => {
      root.traverse(object => {
        if (object instanceof Mesh || object instanceof Line || object instanceof Points) {
          const { geometry, material } = object
          const materials = Array.isArray(material) ? material : [material]

          own(geometry)
          for (const item of materials) {
            own(item)
            for (const value of Object.values(item)) {
              if (value instanceof Texture) {
                own(value)
              }
            }
          }
        }
      })
    }
    const scope: ResourceScope = { own, share, trackTree, dispose: () => {
      if (active) {
        active = false
        for (const resource of resources) {
          const count = (references.get(resource) ?? 1) - 1

          if (count > 0) {
            references.set(resource, count)
          } else {
            references.delete(resource)
            for (const [key, value] of shared) {
              if (value === resource) {
                shared.delete(key)
              }
            }
            resource.dispose()
          }
        }
        resources.clear()
        scopes.delete(scope)
      }
    } }

    if (active) {
      scopes.add(scope)
    }
    return scope
  }

  return { createScope, stats: () => ({
    geometries: [...references.keys()].filter(value => value instanceof BufferGeometry).length,
    materials: [...references.keys()].filter(value => value instanceof Material).length,
    textures: [...references.keys()].filter(value => value instanceof Texture).length,
    renderTargets: [...references.keys()].filter(value => value instanceof WebGLRenderTarget).length,
    scopes: scopes.size
  }), dispose: () => {
    disposed = true
    for (const scope of scopes) {
      scope.dispose()
    }
  } }
}
