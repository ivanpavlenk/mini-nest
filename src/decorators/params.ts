import 'reflect-metadata'

export const PARAM_METADATA = Symbol('param')

export type ParamType = 'body' | 'param' | 'query'

export interface ParamMetadata {
    type: ParamType
    name?: string
}

function createParamDecorator(type: ParamType) {
    return (name?: string): ParameterDecorator => {
        return (target, propertyKey, parameterIndex) => {
            const existing: Record<number, ParamMetadata> =
                Reflect.getMetadata(
                    PARAM_METADATA,
                    target,
                    propertyKey as string
                ) ?? {}

            existing[parameterIndex] = { type, name }

            Reflect.defineMetadata(
                PARAM_METADATA,
                existing,
                target,
                propertyKey as string
            )
        }
    }
}

export const Param = createParamDecorator('param')
export const Query = createParamDecorator('query')
export const Body = createParamDecorator('body')