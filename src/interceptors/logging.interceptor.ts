import type { IncomingMessage } from 'node:http'

export interface ExecutionContext {
    method: string
    path: string
    req: IncomingMessage
}

export type NextFn = () => Promise<unknown>

export interface Interceptor {
    intercept(
        context: ExecutionContext,
        next: NextFn
    ): Promise<unknown>
}

export class LoggingInterceptor implements Interceptor {
    async intercept(
        context: ExecutionContext,
        next: NextFn
    ): Promise<unknown> {
        const start = performance.now()

        try {
            return await next()
        } finally {
            const ms = performance.now() - start
            console.log(
                `${context.method} ${context.path} — ${ms.toFixed(1)} ms`
            )
        }
    }
}

export async function composeInterceptors(
    interceptors: Interceptor[],
    context: ExecutionContext,
    core: NextFn
): Promise<unknown> {
    let next = core

    for (let i = interceptors.length - 1; i >= 0; i--) {
        const interceptor = interceptors[i]
        const inner = next
        next = () => interceptor.intercept(context, inner)
    }

    return next()
}