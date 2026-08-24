import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { startApp, type RunningApp } from '../src/app'

describe('LoggingInterceptor', () => {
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

    it('logs method, path and duration in ms', async () => {
        const spy = vi.spyOn(console, 'log').mockImplementation(() => {})

        const response = await fetch(`${app.baseUrl}/users/42`)
        expect(response.status).toBe(200)

        const lines = spy.mock.calls.map((args) => args.join(' '))
        spy.mockRestore()

        const matched = lines.some((line) =>
            /GET \/users\/42 — [0-9]+(\.[0-9]+)? ms/.test(line)
        )

        expect(matched).toBe(true)
    })
})
