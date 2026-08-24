import type { IncomingMessage } from 'node:http'

export class AuthGuard {
    canActivate(req: IncomingMessage): boolean {
        const header = req.headers['authorization']

        return typeof header === 'string' && header.length > 0
    }
}