import 'reflect-metadata'

import {
    CONTROLLER_PREFIX
} from './decorators/controller'

import {
    ROUTE_METADATA,
    HttpMethod
} from './decorators/methods'

type Constructor = new (...args: any[]) => any

export interface Route {
    method: HttpMethod
    path: string
    controller: Constructor
    handlerName: string
}

export interface MatchedRoute {
    route: Route
    params: Record<string, string>
}

export class Router {
    private routes: Route[] = []

    register(controllers: Constructor[]): void {
        for (const controller of controllers) {
            const prefix: string =
                Reflect.getMetadata(
                    CONTROLLER_PREFIX,
                    controller
                ) ?? ''

            const proto = controller.prototype

            for (const propertyKey of Object.getOwnPropertyNames(proto)) {
                if (propertyKey === 'constructor') {
                    continue
                }

                const routeMeta = Reflect.getMetadata(
                    ROUTE_METADATA,
                    proto,
                    propertyKey
                ) as { method: HttpMethod; path: string } | undefined

                if (!routeMeta) {
                    continue
                }

                this.routes.push({
                    method: routeMeta.method,
                    path: joinPaths(prefix, routeMeta.path),
                    controller,
                    handlerName: propertyKey
                })
            }
        }
    }

    match(
        method: string,
        pathname: string
    ): MatchedRoute | null {
        for (const route of this.routes) {
            if (route.method !== method) {
                continue
            }

            const params = matchPath(route.path, pathname)

            if (params) {
                return { route, params }
            }
        }

        return null
    }
}

function joinPaths(prefix: string, path: string): string {
    const left = trimSlashes(prefix)
    const right = trimSlashes(path)
    const full = [left, right].filter(Boolean).join('/')

    return '/' + full
}

function trimSlashes(value: string): string {
    return value.replace(/^\/+|\/+$/g, '')
}

function matchPath(
    pattern: string,
    pathname: string
): Record<string, string> | null {
    const patternParts = splitPath(pattern)
    const pathParts = splitPath(pathname)

    if (patternParts.length !== pathParts.length) {
        return null
    }

    const params: Record<string, string> = {}

    for (let i = 0; i < patternParts.length; i++) {
        const patternPart = patternParts[i]
        const pathPart = pathParts[i]

        if (patternPart.startsWith(':')) {
            const name = patternPart.slice(1)
            params[name] = pathPart
            continue
        }

        if (patternPart !== pathPart) {
            return null
        }
    }

    return params
}

function splitPath(path: string): string[] {
    return trimSlashes(path).split('/').filter(Boolean)
}