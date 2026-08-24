import 'reflect-metadata'

export const PIPES_METADATA = Symbol('pipes')

export function UsePipes(
    ...pipes: Function[]
): MethodDecorator {
    return (target, propertyKey) => {
        Reflect.defineMetadata(
            PIPES_METADATA,
            pipes,
            target,
            propertyKey
        )
    }
}
