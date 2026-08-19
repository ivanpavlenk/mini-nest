import 'reflect-metadata'
import { startApp } from './app'

async function main() {
    const { baseUrl } = await startApp(3000)
    console.log(`Listening on ${baseUrl}`)
}

void main()
