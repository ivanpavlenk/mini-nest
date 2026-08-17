import 'reflect-metadata'

export const INJECT_TOKENS_METADATA =
    Symbol('inject_tokens')

export function Inject(
    token: string | symbol
): ParameterDecorator {
    return (
        target,
        _propertyKey,
        parameterIndex
    ) => {
        const existingTokens =
            Reflect.getMetadata(
                INJECT_TOKENS_METADATA,
                target
            ) ?? {}

        existingTokens[parameterIndex] = token

        Reflect.defineMetadata(
            INJECT_TOKENS_METADATA,
            existingTokens,
            target
        )
    }
}