import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startApp, type RunningApp } from '../src/app'

describe('AsyncLocalStorage request context', () => {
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

    it('echoes the client X-Request-Id and the repository reads the same id', async () => {
        const response = await fetch(`${app.baseUrl}/users/1`, {
            headers: { 'X-Request-Id': 'client-id-1' }
        })
        const body = await response.json()

        expect(response.headers.get('x-request-id')).toBe('client-id-1')
        expect(body.requestId).toBe('client-id-1')
    })

    it('does not mix requestIds across 10 parallel requests', async () => {
        const responses = await Promise.all(
            Array.from({ length: 10 }, (_, index) =>
                fetch(`${app.baseUrl}/users/${index}`, {
                    headers: { 'X-Request-Id': `req-${index}` }
                })
            )
        )

        const bodies = await Promise.all(
            responses.map((response) => response.json())
        )

        for (let index = 0; index < 10; index++) {
            expect(responses[index].headers.get('x-request-id')).toBe(
                `req-${index}`
            )
            expect(bodies[index].id).toBe(String(index))
            expect(bodies[index].requestId).toBe(`req-${index}`)
        }
    })
})
