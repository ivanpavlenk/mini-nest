# mini-nest

Власний IoC-контейнер у стилі NestJS: читає метадані конструктора й сам збирає граф залежностей.

## Як запустити

```bash
npm install
npm test
```

Демо-граф залежностей:

```bash
npx tsc && node dist/index.js
```

У Docker (сервіс `api` з ДЗ #5):

```bash
docker compose run --rm api npm test
```

## Як це працює

TypeScript сам по собі стирає типи під час компіляції: у рантаймі не залишається інформації, що конструктор `UserService` чекає `UserRepository`. Якщо в `tsconfig.json` увімкнути `experimentalDecorators` і `emitDecoratorMetadata`, компілятор записує типи параметрів конструктора в метадані під ключем `design:paramtypes`.

`emitDecoratorMetadata` спрацьовує лише для класів, на яких є хоча б один декоратор. Саме тому потрібен `@Injectable()`: це не «магія Nest», а `Reflect.defineMetadata`, який позначає клас і змушує TypeScript зберегти типи. Без `emitDecoratorMetadata` `Reflect.getMetadata('design:paramtypes', Target)` поверне `undefined`, і контейнер не знатиме, що створювати.

Контейнер читає цей масив типів і рекурсивно резолвить кожну залежність. Інтерфейси в метаданих перетворюються на `Object` — це стирання типів, а не обмеження контейнера. Для них потрібен явний токен через `@Inject(Symbol.for('CONFIG'))`.

Цикли (`A → B → A`) не повинні доходити до `RangeError: Maximum call stack size exceeded`. Під час резолву контейнер веде шлях уже відкритих класів і кидає помилку з ланцюгом на кшталт `A -> B -> A`.
