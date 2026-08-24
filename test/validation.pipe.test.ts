import { describe, expect, it } from 'vitest'
import { CreateUserDto } from '../src/dto/create-user.dto'
import {
    ValidationException,
    ZodValidationPipe
} from '../src/pipes/zod-validation.pipe'

describe('ValidationPipe', () => {
    const pipe = new ZodValidationPipe()

    it('returns a DTO instance for a valid body', async () => {
        const result = await pipe.transform(
            { email: 'ivan@test.com', name: 'Ivan' },
            CreateUserDto
        )

        expect(result).toBeInstanceOf(CreateUserDto)
        expect(result).toMatchObject({
            email: 'ivan@test.com',
            name: 'Ivan'
        })
    })

    it('throws 400 details for an invalid body', async () => {
        let thrown: unknown

        try {
            await pipe.transform(
                { email: 'not-an-email' },
                CreateUserDto
            )
        } catch (error) {
            thrown = error
        }

        expect(thrown).toBeInstanceOf(ValidationException)

        const exception = thrown as ValidationException
        expect(exception.status).toBe(400)
        expect(JSON.stringify(exception.errors)).toMatch(/email/)
    })
})
