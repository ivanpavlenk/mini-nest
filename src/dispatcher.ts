import 'reflect-metadata'
import http from 'node:http'
import { ZodValidationPipe } from './pipes/zod-validation.pipe'
import { Container } from './container'
import { Router } from './router'
import { PARAM_METADATA, ParamMetadata } from './decorators/params'
import { randomUUID } from 'node:crypto'
import { runWithRequestContext } from './context/request-context'
import { GUARDS_METADATA } from './decorators/use-guards'
import { INTERCEPTORS_METADATA } from './decorators/use-interceptors'
import { PIPES_METADATA } from './decorators/use-pipes'
import {
    composeInterceptors,
    LoggingInterceptor,
    type Interceptor
} from './interceptors/logging.interceptor'
import { ExceptionFilter } from './filters/exception.filter'
import type { Middleware } from './middleware/middleware'

export class Dispatcher {
    constructor(
        private router: Router,
        private container: Container,
        private middlewares: Middleware[] = []
    ) {}

    listen(port: number): Promise<http.Server> {
        const server = http.createServer((req, res) => {
            void this.handle(req, res)
        })

        return new Promise((resolve) => {
            server.listen(port, '127.0.0.1', () => resolve(server))
        })
    }

    private async handle(
        req: http.IncomingMessage,
        res: http.ServerResponse
    ): Promise<void> {
        const header = req.headers['x-request-id']
        const requestId = typeof header === 'string' && header
            ? header
            : randomUUID()

        return runWithRequestContext(requestId, async () => {
            res.setHeader('X-Request-Id', requestId)

            try {
                const method = req.method ?? 'GET'
                const url = new URL(req.url ?? '/', 'http://localhost')

                const matched = this.router.match(method, url.pathname)

                if (!matched) {
                    this.send(res, 404, { message: 'Not Found' })
                    return
                }

                const { route, params } = matched

                for (const middleware of this.middlewares) {
                    await middleware(req, res)
                }

                const guardClasses: Function[] =
                    Reflect.getMetadata(
                        GUARDS_METADATA,
                        route.controller.prototype,
                        route.handlerName
                    ) ?? []

                for (const GuardClass of guardClasses) {
                    const GuardCtor = GuardClass as new () => {
                        canActivate(
                            request: http.IncomingMessage
                        ): boolean | Promise<boolean>
                    }

                    const guard = new GuardCtor()
                    const allowed = await guard.canActivate(req)

                    if (!allowed) {
                        this.send(res, 403, { message: 'Forbidden' })
                        return
                    }
                }

                const extraInterceptors: Function[] =
                    Reflect.getMetadata(
                        INTERCEPTORS_METADATA,
                        route.controller.prototype,
                        route.handlerName
                    ) ?? []

                const interceptors: Interceptor[] = [
                    new LoggingInterceptor(),
                    ...extraInterceptors.map((Ctor) => {
                        const InterceptorCtor = Ctor as new () => Interceptor
                        return new InterceptorCtor()
                    })
                ]

                const extraPipes: Function[] =
                    Reflect.getMetadata(
                        PIPES_METADATA,
                        route.controller.prototype,
                        route.handlerName
                    ) ?? []

                const result = await composeInterceptors(
                    interceptors,
                    {
                        method,
                        path: url.pathname,
                        req
                    },
                    async () => {
                        const body = method === 'POST'
                            ? await readJsonBody(req)
                            : undefined

                        const controller = this.container.resolve<any>(
                            route.controller
                        )

                        const paramMeta: Record<number, ParamMetadata> =
                            Reflect.getMetadata(
                                PARAM_METADATA,
                                route.controller.prototype,
                                route.handlerName
                            ) ?? {}

                        const paramTypes: Function[] =
                            Reflect.getMetadata(
                                'design:paramtypes',
                                route.controller.prototype,
                                route.handlerName
                            ) ?? []

                        const args = await buildArgs(
                            paramMeta,
                            paramTypes,
                            extraPipes,
                            {
                                params,
                                query: url.searchParams,
                                body
                            }
                        )

                        return controller[route.handlerName](...args)
                    }
                )

                const status = method === 'POST' ? 201 : 200
                this.send(res, status, result ?? null)
            } catch (error) {
                const filter = new ExceptionFilter()
                filter.catch(error, res)
            }
        })
    }

    private send(
        res: http.ServerResponse,
        status: number,
        payload: unknown
    ): void {
        res.statusCode = status
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(payload))
    }
}

async function buildArgs(
    paramMeta: Record<number, ParamMetadata>,
    paramTypes: Function[],
    extraPipes: Function[],
    source: {
        params: Record<string, string>
        query: URLSearchParams
        body: unknown
    }
): Promise<unknown[]> {
    const indexes = Object.keys(paramMeta).map(Number)
    const size = indexes.length === 0 ? 0 : Math.max(...indexes) + 1
    const args: unknown[] = new Array(size)
    const zodPipe = new ZodValidationPipe()

    for (const index of indexes) {
        const meta = paramMeta[index]

        if (meta.type === 'param') {
            args[index] = source.params[meta.name ?? '']
        }

        if (meta.type === 'query') {
            args[index] = source.query.get(meta.name ?? '')
        }

        if (meta.type === 'body') {
            let value = source.body

            for (const PipeClass of extraPipes) {
                const PipeCtor = PipeClass as new () => {
                    transform(
                        current: unknown,
                        metatype?: Function
                    ): unknown | Promise<unknown>
                }

                value = await new PipeCtor().transform(
                    value,
                    paramTypes[index]
                )
            }

            args[index] = await zodPipe.transform(
                value,
                paramTypes[index]
            )
        }
    }

    return args
}

function readJsonBody(
    req: http.IncomingMessage
): Promise<unknown> {
    return new Promise((resolve, reject) => {
        const chunks: Buffer[] = []

        req.on('data', (chunk) => {
            chunks.push(chunk)
        })

        req.on('end', () => {
            const raw = Buffer.concat(chunks).toString()

            if (!raw) {
                resolve(undefined)
                return
            }

            try {
                resolve(JSON.parse(raw))
            } catch (error) {
                reject(error)
            }
        })

        req.on('error', reject)
    })
}
