import http from 'node:http'
import type { AddressInfo } from 'node:net'

import { Container } from './container'
import { Dispatcher } from './dispatcher'
import { Router } from './router'
import { UsersController } from './users/users.controller'

export interface App {
    container: Container
    router: Router
    dispatcher: Dispatcher
}

export interface RunningApp extends App {
    server: http.Server
    baseUrl: string
}

export function createApp(): App {
    const container = new Container()
    const router = new Router()
    router.register([UsersController])
    const dispatcher = new Dispatcher(router, container)

    return { container, router, dispatcher }
}

export async function startApp(port = 0): Promise<RunningApp> {
    const app = createApp()
    const server = await app.dispatcher.listen(port)
    const address = server.address() as AddressInfo

    return {
        ...app,
        server,
        baseUrl: `http://127.0.0.1:${address.port}`
    }
}
