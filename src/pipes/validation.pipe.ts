import { plainToInstance } from 'class-transformer'
import { validate, ValidationError } from 'class-validator'

export class ValidationException {
    readonly status = 400
    readonly errors: Array<{
        field: string
        constraints: Record<string, string>
    }>

    constructor(errors: ValidationError[]) {
        this.errors = errors.map((error) => ({
            field: error.property,
            constraints: error.constraints ?? {}
        }))
    }
}

export class ValidationPipe {
    async transform(
        value: unknown,
        metatype?: Function
    ): Promise<unknown> {
        if (!metatype || !isDto(metatype)) {
            return value
        }

        const instance = plainToInstance(
            metatype as new (...args: any[]) => object,
            value
        )

        const errors = await validate(instance)

        if (errors.length > 0) {
            throw new ValidationException(errors)
        }

        return instance
    }
}

function isDto(metatype: Function): boolean {
    const primitives = [String, Boolean, Number, Array, Object]
    return !primitives.includes(metatype as any)
}