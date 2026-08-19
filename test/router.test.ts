import { describe, expect, it } from 'vitest'
import { Controller } from '../src/decorators/controller'
import { Get, Post } from '../src/decorators/methods'
import { Router } from '../src/router'

describe('Router', () => {
    it('builds routes from metadata, not a hardcoded list', () => {
        @Controller('users')
        class UsersController {
            @Get(':id')
            findOne() {}

            @Post()
            create() {}
        }

        const router = new Router()
        router.register([UsersController])

        const byId = router.match('GET', '/users/42')
        const create = router.match('POST', '/users')
        const missing = router.match('GET', '/nope')

        expect(byId?.route.path).toBe('/users/:id')
        expect(byId?.params).toEqual({ id: '42' })
        expect(create?.route.handlerName).toBe('create')
        expect(missing).toBeNull()
    })
})
