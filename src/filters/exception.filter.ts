import type { ServerResponse } from 'node:http'
import { NotFoundError } from '../errors/not-found.error'
import { ValidationException } from '../pipes/zod-validation.pipe'

export class ExceptionFilter {
    catch(error: unknown, res: ServerResponse): void {
        if (error instanceof NotFoundError) {
            this.send(res, 404, { message: error.message })
            return
        }

        if (error instanceof ValidationException) {
            this.send(res, 400, error.errors)
            return
        }

        this.send(res, 500, { message: 'Internal Server Error' })
    }

    private send(
        res: ServerResponse,
        status: number,
        payload: unknown
    ): void {
        res.statusCode = status
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(payload))
    }
}
