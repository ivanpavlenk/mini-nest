import 'reflect-metadata'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startApp, type RunningApp } from '../src/app'
import { Injectable } from '../src/decorators/injectable'
import { Controller } from '../src/decorators/controller'
import { Post } from '../src/decorators/methods'
import { Body } from '../src/decorators/params'
import { UseGuards } from '../src/decorators/use-guards'
import { UseInterceptors } from '../src/decorators/use-interceptors'
import { UsePipes } from '../src/decorators/use-pipes'
import { CreateUserDto } from '../src/dto/create-user.dto'
import type { IncomingMessage } from 'node:http'
import type {
    ExecutionContext,
    NextFn
} from '../src/interceptors/logging.interceptor'

const order: string[] = []

class OrderGuard {
    canActivate(_req: IncomingMessage): boolean {
        order.push('guard')
        return true
    }
}

class OrderInterceptor {
    async intercept(
        _context: ExecutionContext,
        next: NextFn
    ): Promise<unknown> {
        order.push('interceptor:before')
        const result = await next()
        order.push('interceptor:after')
        return result
    }
}

class OrderPipe {
    transform(value: unknown): unknown {
        order.push('pipe')
        return value
    }
}

@Injectable()
@Controller('order')
class OrderController {
    @UseGuards(OrderGuard)
    @UseInterceptors(OrderInterceptor)
    @UsePipes(OrderPipe)
    @Post()
    run(@Body() dto: CreateUserDto) {
        order.push('handler')
        return dto
    }
}

describe('request lifecycle order', () => {
    let app: RunningApp

    beforeAll(async () => {
        app = await startApp(0, {
            controllers: [OrderController],
            middlewares: [
                async () => {
                    order.push('middleware')
                }
            ]
        })
    })

    afterAll(async () => {
        await new Promise<void>((resolve, reject) => {
            app.server.close((error) => {
                if (error) {
                    reject(error)
                    return
                }
                resolve()
            })
        })
    })

    it('runs middleware, guard, interceptor, pipe and handler in order', async () => {
        order.length = 0

        const response = await fetch(`${app.baseUrl}/order`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                email: 'ivan@test.com',
                name: 'Ivan'
            })
        })

        expect(response.status).toBe(201)
        expect(order).toEqual([
            'middleware',
            'guard',
            'interceptor:before',
            'pipe',
            'handler',
            'interceptor:after'
        ])
    })
})
