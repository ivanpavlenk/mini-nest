import 'reflect-metadata'
import http from 'node:http'
import {
    ValidationPipe,
    ValidationException
} from './pipes/validation.pipe'
import { Container } from './container'
import { Router } from './router'
import { PARAM_METADATA, ParamMetadata } from './decorators/params'

export class Dispatcher {
    constructor(
        private router: Router,
        private container: Container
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
        try {
            const method = req.method ?? 'GET'
            const url = new URL(req.url ?? '/', 'http://localhost')

            const matched = this.router.match(method, url.pathname)

            if (!matched) {
                this.send(res, 404, { message: 'Not Found' })
                return
            }

            const body = method === 'POST'
                ? await readJsonBody(req)
                : undefined

            const { route, params } = matched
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

            const args = await buildArgs(paramMeta, paramTypes, {
                params,
                query: url.searchParams,
                body
            })

            const result = await controller[route.handlerName](...args)
            const status = method === 'POST' ? 201 : 200
            this.send(res, status, result ?? null)
        } catch (error) {
            if (error instanceof ValidationException) {
                this.send(res, error.status, error.errors)
                return
            }

            this.send(res, 500, { message: 'Internal Server Error' })
        }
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
    source: {
        params: Record<string, string>
        query: URLSearchParams
        body: unknown
    }
): Promise<unknown[]> {
    const indexes = Object.keys(paramMeta).map(Number)
    const size = indexes.length === 0 ? 0 : Math.max(...indexes) + 1
    const args: unknown[] = new Array(size)
    const pipe = new ValidationPipe()

    for (const index of indexes) {
        const meta = paramMeta[index]

        if (meta.type === 'param') {
            args[index] = source.params[meta.name ?? '']
        }

        if (meta.type === 'query') {
            args[index] = source.query.get(meta.name ?? '')
        }

        if (meta.type === 'body') {
            args[index] = await pipe.transform(
                source.body,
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