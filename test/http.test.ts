import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startApp, type RunningApp } from '../src/app'
import { CreateUserDto } from '../src/dto/create-user.dto'
import { UserService } from '../src/users/user.service'
import { UsersController } from '../src/users/users.controller'

describe('HTTP dispatcher', () => {
    let app: RunningApp

    beforeAll(async () => {
        app = await startApp(0)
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

    it('finds a decorated route', async () => {
        const response = await fetch(`${app.baseUrl}/users/42`)

        expect(response.status).not.toBe(404)
        expect(response.status).toBe(200)
    })

    it('joins controller prefix with method path', async () => {
        const matched = app.router.match('GET', '/users/42')

        expect(matched).not.toBeNull()
        expect(matched?.route.path).toBe('/users/:id')
        expect(matched?.route.handlerName).toBe('findOne')
        expect(matched?.params).toEqual({ id: '42' })
    })

    it('injects @Param into the handler', async () => {
        const response = await fetch(`${app.baseUrl}/users/42`)
        const body = await response.json()

        expect(response.status).toBe(200)
        expect(JSON.stringify(body)).toMatch(/42/)
        expect(body).toEqual({
            id: '42',
            requestId: expect.any(String)
        })
    })

    it('injects @Query into the handler', async () => {
        const response = await fetch(`${app.baseUrl}/users?limit=5`)
        const body = await response.json()

        expect(response.status).toBe(200)
        expect(body).toEqual({ limit: '5' })
    })

    it('injects parsed @Body into the handler', async () => {
        const payload = {
            email: 'ivan@test.com',
            name: 'Ivan'
        }

        const response = await fetch(`${app.baseUrl}/users`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                Authorization: 'Bearer test'
            },
            body: JSON.stringify(payload)
        })
        const body = await response.json()

        expect(response.status).toBe(201)
        expect(body).toEqual(payload)
    })

    it('rejects invalid DTO with 400 and field details', async () => {
        const response = await fetch(`${app.baseUrl}/users`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                Authorization: 'Bearer test'
            },
            body: JSON.stringify({ email: 'not-an-email' })
        })
        const body = await response.json()
        const raw = JSON.stringify(body)

        expect(response.status).toBe(400)
        expect(raw).toMatch(/email/)
        expect(body).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ field: 'email' })
            ])
        )
    })

    it('passes a CreateUserDto instance into the handler', async () => {
        const service = app.container.resolve(UserService)

        const response = await fetch(`${app.baseUrl}/users`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                Authorization: 'Bearer test'
            },
            body: JSON.stringify({
                email: 'ivan@test.com',
                name: 'Ivan'
            })
        })

        expect(response.status).toBe(201)
        expect(service.lastCreated).toBeInstanceOf(CreateUserDto)
    })

    it('resolves controller and service as the same container singleton', () => {
        const service = app.container.resolve(UserService)
        const controller = app.container.resolve(UsersController)
        const serviceAgain = app.container.resolve(UserService)

        expect(controller.users).toBe(service)
        expect(serviceAgain).toBe(service)
    })
})
