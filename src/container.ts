import 'reflect-metadata'

import {
    SCOPE_METADATA,
    Scope
} from './decorators/injectable'

import {
    INJECT_TOKENS_METADATA
} from './decorators/inject'

type Constructor<T = any> =
    new (...args: any[]) => T

type Token = string | symbol | Constructor

export class Container {
    private singletons = new Map<Token, unknown>()
    private providers = new Map<Token, unknown>()

    register<T>(token: Token, value: T): void {
        this.providers.set(token, value)
    }

    resolve<T>(token: Token): T {
        return this.resolveInternal<T>(token, [])
    }

    private resolveInternal<T>(
        token: Token,
        path: Token[]
    ): T {
        if (path.includes(token)) {
            const chain = [...path, token]
                .map(item => this.getTokenName(item))
                .join(' -> ')

            throw new Error(
                `Circular dependency detected: ${chain}`
            )
        }

        if (this.providers.has(token)) {
            const provider = this.providers.get(token)

            if (this.isClassProvider(provider)) {
                return this.resolveInternal<T>(
                    provider,
                    path
                )
            }

            return provider as T
        }

        const Target = token as Constructor<T>
        const nextPath = [...path, token]

        const scope: Scope =
            Reflect.getMetadata(SCOPE_METADATA, Target)
            ?? 'singleton'

        if (
            scope === 'singleton' &&
            this.singletons.has(Target)
        ) {
            return this.singletons.get(Target) as T
        }

        const paramTypes: Constructor[] =
            Reflect.getMetadata(
                'design:paramtypes',
                Target
            ) ?? []

        const injectTokens: Record<number, Token> =
            Reflect.getMetadata(
                INJECT_TOKENS_METADATA,
                Target
            ) ?? {}

        const dependencies = paramTypes.map(
            (paramType, index) => {
                const dependencyToken =
                    injectTokens[index] ?? paramType

                return this.resolveInternal(
                    dependencyToken,
                    nextPath
                )
            }
        )

        const instance = new Target(...dependencies)

        if (scope === 'singleton') {
            this.singletons.set(Target, instance)
        }

        return instance
    }

    private isClassProvider(
        value: unknown
    ): value is Constructor {
        return typeof value === 'function'
    }

    private getTokenName(token: Token): string {
        if (typeof token === 'function') {
            return token.name
        }

        if (typeof token === 'symbol') {
            return token.description ?? token.toString()
        }

        return token
    }
}