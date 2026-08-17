import 'reflect-metadata'

import { Injectable } from './decorators/injectable'
import { Inject } from './decorators/inject'
import { CONFIG } from './tokens'
import {Container} from "./container";

interface Config {
    apiUrl: string
}

const TRANSIENT_SCOPE = 'transient'
const SINGLETON_SCOPE = 'singleton'

@Injectable()
class Database {
    connect() {
        console.log('Database connected')
        console.log('DATABASE CONSTRUCTOR')
    }
}

@Injectable()
class UserRepository {
    constructor(private database: Database) {}

    findUser() {
        this.database.connect()
        console.log('User found in repository')
        console.log('REPOSITORY CONSTRUCTOR')
    }
}

@Injectable({ scope: SINGLETON_SCOPE })
class UserService {
    constructor(
        private repository: UserRepository,

        @Inject(CONFIG)
        private config: Config
    ) {}

    getUser() {
        this.repository.findUser()
        console.log('Config:', this.config.apiUrl)
        console.log('User fetched in service')
    }
}

const container = new Container()

container.register(CONFIG, {
    apiUrl: 'https://api.mini-nest'
})

const userService = container.resolve(UserService)

userService.getUser()

const first = container.resolve(UserService)
const second = container.resolve(UserService)

console.log(first === second)