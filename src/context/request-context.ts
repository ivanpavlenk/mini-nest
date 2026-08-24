import { AsyncLocalStorage } from 'node:async_hooks'

export interface RequestStore {
    requestId: string
}

const storage = new AsyncLocalStorage<RequestStore>()

export function runWithRequestContext<T>(
    requestId: string,
    callback: () => T
): T {
    return storage.run({ requestId }, callback)
}

export function getRequestId(): string {
    const store = storage.getStore()

    if (!store) {
        throw new Error('No request context')
    }

    return store.requestId
}