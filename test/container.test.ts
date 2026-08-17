import 'reflect-metadata'
import { describe, expect, it } from 'vitest'
import { Injectable } from '../src/decorators/injectable'
import { Container } from '../src/container'
import { Inject } from '../src/decorators/inject'
import { CONFIG } from '../src/tokens'

describe('Container', () => {
    it('resolves dependency graph A -> B -> C', () => {
        @Injectable()
        class C {}

        @Injectable()
        class B {
            constructor(public c: C) {}
        }

        @Injectable()
        class A {
            constructor(public b: B) {}
        }

        const container = new Container()

        const a = container.resolve<A>(A)

        expect(a).toBeInstanceOf(A)
        expect(a.b).toBeInstanceOf(B)
        expect(a.b.c).toBeInstanceOf(C)
    })

    it('returns same instance for singleton', () => {
        @Injectable()
        class Service {}

        const container = new Container()

        const first = container.resolve<Service>(Service)
        const second = container.resolve<Service>(Service)

        expect(first).toBe(second)
    })

    it('returns different instances for transient', () => {
        @Injectable({ scope: 'transient' })
        class Service {}

        const container = new Container()

        const first = container.resolve<Service>(Service)
        const second = container.resolve<Service>(Service)

        expect(first).not.toBe(second)
    })

    it('resolves dependency by token', () => {
        interface Config {
            apiUrl: string
        }

        @Injectable()
        class Service {
            constructor(
                @Inject(CONFIG)
                public config: Config
            ) {}
        }

        const container = new Container()

        container.register(CONFIG, {
            apiUrl: 'https://api.example.com'
        })

        const service = container.resolve<Service>(Service)

        expect(service.config.apiUrl)
            .toBe('https://api.example.com')
    })

    it('throws readable error for circular dependency', () => {
        const A_TOKEN = Symbol('A')
        const B_TOKEN = Symbol('B')

        @Injectable()
        class A {
            constructor(
                @Inject(B_TOKEN)
                public b: unknown
            ) {}
        }

        @Injectable()
        class B {
            constructor(
                @Inject(A_TOKEN)
                public a: unknown
            ) {}
        }

        const container = new Container()

        container.register(A_TOKEN, A)
        container.register(B_TOKEN, B)

        let thrown: unknown

        try {
            container.resolve(A)
        } catch (error) {
            thrown = error
        }

        expect(thrown).toBeDefined()
        expect(thrown).not.toBeInstanceOf(RangeError)
        expect(thrown).toBeInstanceOf(Error)
        expect((thrown as Error).message).toMatch(/A -> B -> A/)
    })
})
