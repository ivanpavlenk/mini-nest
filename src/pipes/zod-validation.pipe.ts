import { z } from 'zod'

export class ValidationException {
    readonly status = 400
    readonly errors: Array<{ field: string; message: string }>

    constructor(issues: z.core.$ZodIssue[]) {
        this.errors = issues.map((issue) => ({
            field: issue.path.map(String).join('.') || 'root',
            message: issue.message
        }))
    }
}

type SchemaClass = Function & { schema?: z.ZodType }

export class ZodValidationPipe {
    transform(value: unknown, metatype?: Function): unknown {
        const schema = (metatype as SchemaClass | undefined)?.schema

        if (!schema) {
            return value
        }

        const result = schema.safeParse(value)

        if (!result.success) {
            throw new ValidationException(result.error.issues)
        }

        const Ctor = metatype as new () => object
        return Object.assign(new Ctor(), result.data)
    }
}