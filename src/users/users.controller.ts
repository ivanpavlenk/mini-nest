import { Injectable } from '../decorators/injectable'
import { Controller } from '../decorators/controller'
import { Get, Post } from '../decorators/methods'
import { Body, Param, Query } from '../decorators/params'
import { CreateUserDto } from '../dto/create-user.dto'
import { UserService } from './user.service'
import { UseGuards } from '../decorators/use-guards'
import {AuthGuard} from '../guards/auth.guard';


@Injectable()
@Controller('users')
export class UsersController {
    constructor(public readonly users: UserService) {}

    @Get()
    list(@Query('limit') limit: string) {
        return this.users.list(limit)
    }

    @Get('crash')
    crash() {
        throw new Error('boom')
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.users.findOne(id)
    }

    @UseGuards(AuthGuard)
    @Post()
    create(@Body() dto: CreateUserDto) {
        return this.users.create(dto)
    }
}
