import { Injectable } from '../decorators/injectable'
import { CreateUserDto } from '../dto/create-user.dto'
import { UserRepository } from '../services/user.repository'

@Injectable()
export class UserService {
    lastCreated: CreateUserDto | null = null

    constructor(private readonly repo: UserRepository) {}

    findOne(id: string) {
        return this.repo.findById(id)
    }

    list(limit: string) {
        return { limit }
    }

    create(dto: CreateUserDto) {
        this.lastCreated = dto
        return dto
    }
}
