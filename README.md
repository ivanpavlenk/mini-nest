# mini-nest

IoC container that reads constructor types and builds the dependency graph.

## Run

```bash
npm install
npm test
docker compose run --rm api npm test
```

## How it works

With `experimentalDecorators` and `emitDecoratorMetadata`, TypeScript stores constructor parameter types under `design:paramtypes`. The container reads them via `Reflect.getMetadata('design:paramtypes', Target)` and resolves each dependency. Without `emitDecoratorMetadata` those metadata are never emitted, so the graph cannot be built. `@Injectable()` is required because `design:paramtypes` is only written for decorated classes.
