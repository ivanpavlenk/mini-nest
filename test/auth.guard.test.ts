import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startApp, type RunningApp } from '../src/app'
import { UserService } from '../src/users/user.service'

describe('AuthGuard', () => {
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

    it('returns 403 without Authorization and does not call the handler', async () => {
        const service = app.container.resolve(UserService)
        service.lastCreated = null

        const response = await fetch(`${app.baseUrl}/users`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                email: 'ivan@test.com',
                name: 'Ivan'
            })
        })

        expect(response.status).toBe(403)
        expect(service.lastCreated).toBeNull()
    })

    it('allows POST when Authorization is present', async () => {
        const response = await fetch(`${app.baseUrl}/users`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                Authorization: 'Bearer abc'
            },
            body: JSON.stringify({
                email: 'ivan@test.com',
                name: 'Ivan'
            })
        })

        expect(response.status).toBe(201)
    })
})