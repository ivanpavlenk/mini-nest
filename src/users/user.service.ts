import { Injectable } from '../decorators/injectable'
import { CreateUserDto } from '../dto/create-user.dto'

@Injectable()
export class UserService {
    lastCreated: CreateUserDto | null = null

    findOne(id: string) {
        return { id }
    }

    list(limit: string) {
        return { limit }
    }

    create(dto: CreateUserDto) {
        this.lastCreated = dto
        return dto
    }
}
