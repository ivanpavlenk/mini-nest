import { z } from 'zod'

export const createUserSchema = z.object({
    email: z.string().email(),
    name: z.string().min(2)
})

export class CreateUserDto {
    static schema = createUserSchema

    email!: string
    name!: string
}