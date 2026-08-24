import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startApp, type RunningApp } from '../src/app'

describe('ExceptionFilter', () => {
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

    it('maps NotFoundError to 404 with a meaningful message', async () => {
        const response = await fetch(`${app.baseUrl}/users/999`)
        const body = await response.json()

        expect(response.status).toBe(404)
        expect(body.message).toMatch(/user/i)
    })

    it('maps unexpected errors to 500 without leaking boom or stack', async () => {
        const response = await fetch(`${app.baseUrl}/users/crash`)
        const raw = await response.text()

        expect(response.status).toBe(500)
        expect(raw).not.toMatch(/boom|at .*\.ts:/)
    })
})
