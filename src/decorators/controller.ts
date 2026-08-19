import 'reflect-metadata'

export const CONTROLLER_PREFIX = Symbol('controller_prefix')

export function Controller(prefix = ''): ClassDecorator {
    return (target) => {
        Reflect.defineMetadata(
            CONTROLLER_PREFIX,
            prefix,
            target
        )
    }
}