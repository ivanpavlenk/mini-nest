import 'reflect-metadata'

export const ROUTE_METADATA = Symbol('route')

export type HttpMethod = 'GET' | 'POST'

export interface RouteMetadata {
    method: HttpMethod
    path: string
}

function createMethodDecorator(
    method: HttpMethod
) {
    return (path = ''): MethodDecorator => {
        return (target, propertyKey) => {
            Reflect.defineMetadata(
                ROUTE_METADATA,
                { method, path },
                target,
                propertyKey
            )
        }
    }
}

export const Get = createMethodDecorator('GET')
export const Post = createMethodDecorator('POST')