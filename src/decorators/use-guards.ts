import 'reflect-metadata'

export const GUARDS_METADATA = Symbol('guards')

export function UseGuards(
    ...guards: Function[]
): MethodDecorator {
    return (target, propertyKey) => {
        Reflect.defineMetadata(
            GUARDS_METADATA,
            guards,
            target,
            propertyKey
        )
    }
}