import 'reflect-metadata'

export type Scope = 'singleton' | 'transient'

export interface InjectableOptions {
    scope?: Scope
}

export const SCOPE_METADATA = Symbol('scope')

export function Injectable(
    options: InjectableOptions = {}
): ClassDecorator {
    return (target) => {
        Reflect.defineMetadata(
            SCOPE_METADATA,
            options.scope ?? 'singleton',
            target
        )
    }
}