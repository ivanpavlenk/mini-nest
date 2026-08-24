import { Injectable } from '../decorators/injectable'
import { getRequestId } from '../context/request-context'
import { NotFoundError } from '../errors/not-found.error'

@Injectable()
export class UserRepository {
    async findById(id: string) {
        await new Promise((resolve) => setTimeout(resolve, 10))

        const requestId = getRequestId()
        console.log(`requestId ${requestId}`)

        if (id === '999') {
            throw new NotFoundError(`User ${id} not found`)
        }

        return { id, requestId }
    }
}
