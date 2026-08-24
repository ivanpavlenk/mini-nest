import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'

import { Container } from './container'
import { Dispatcher } from './dispatcher'
import { Router } from './router'
import { UsersController } from './users/users.controller'
import type { Middleware } from './middleware/middleware'

type Constructor = new (...args: any[]) => any

export interface CreateAppOptions {
    controllers?: Constructor[]
    middlewares?: Middleware[]
}

export interface App {
    container: Container
    router: Router
    dispatcher: Dispatcher
}

export interface RunningApp extends App {
    server: Server
    baseUrl: string
}

export function createApp(options: CreateAppOptions = {}): App {
    const container = new Container()
    const router = new Router()
    router.register(options.controllers ?? [UsersController])
    const dispatcher = new Dispatcher(
        router,
        container,
        options.middlewares ?? []
    )

    return { container, router, dispatcher }
}

export async function startApp(
    port = 0,
    options: CreateAppOptions = {}
): Promise<RunningApp> {
    const app = createApp(options)
    const server = await app.dispatcher.listen(port)
    const address = server.address() as AddressInfo

    return {
        ...app,
        server,
        baseUrl: `http://127.0.0.1:${address.port}`
    }
}
