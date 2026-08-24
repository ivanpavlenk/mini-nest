# mini-nest

IoC container and HTTP dispatcher that reads decorator metadata, matches routes, injects handler arguments, and validates DTOs.

## Run

```bash
npm install
npm test
docker compose run --rm api npm test
```

## How it works

With `experimentalDecorators` and `emitDecoratorMetadata`, TypeScript stores constructor parameter types under `design:paramtypes`. The container reads them via `Reflect.getMetadata('design:paramtypes', Target)` and resolves each dependency. Without `emitDecoratorMetadata` those metadata are never emitted, so the graph cannot be built. `@Injectable()` is required because `design:paramtypes` is only written for decorated classes.

## How a parameter decorator knows where to put the value

`@Param('id')`, `@Query('limit')` and `@Body()` do not read the request. They only write a note on the method: argument index → `{ type, name }`.

When a request arrives, the dispatcher:

1. matches the route (`GET /users/42` → `findOne`)
2. reads that map from metadata
3. fills an arguments array by index: `args[0] = params.id`, `args[1] = query.limit`, `args[2] = body`
4. calls `controller.findOne(...args)`

The handler never sees `req`. The decorator only records the source; the dispatcher performs the substitution.

## Request lifecycle

```
Middleware → Guard → Interceptor (before) → Pipe → Handler
                 → Interceptor (after) → Exception Filter
```

- **Middleware** — first touch after the route is matched.
- **Guard** — allow or deny. `false` → 403, nothing else runs.
- **Interceptor** — wraps the rest: code before `next()`, then pipe + handler, then code after.
- **Pipe** — validates/transforms one argument right before the handler.
- **Handler** — the controller method.
- **Exception Filter** — last. Turns any thrown error into an HTTP response.

## Why AsyncLocalStorage, not a global variable

A request can pause on `await` (read the body, talk to a repository, wait on a timer). While it waits, the event loop starts another request. A global `let currentRequestId` would be overwritten by that second request. When the first request wakes up and logs, it would print the **other** id.

`AsyncLocalStorage.run(store, callback)` binds the store to this request's async chain. `getRequestId()` deep in a repository still sees the same id, with no extra function argument. Parallel requests each keep their own store.

```
GET /users/1  (X-Request-Id: aaa)
  handler → UserService → UserRepository.getRequestId() → aaa

GET /users/2  (X-Request-Id: bbb)   // overlapping await
  handler → UserService → UserRepository.getRequestId() → bbb
```
