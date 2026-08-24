import 'reflect-metadata'

export const INTERCEPTORS_METADATA = Symbol('interceptors')

export function UseInterceptors(
    ...interceptors: Function[]
): MethodDecorator {
    return (target, propertyKey) => {
        Reflect.defineMetadata(
            INTERCEPTORS_METADATA,
            interceptors,
            target,
            propertyKey
        )
    }
}
