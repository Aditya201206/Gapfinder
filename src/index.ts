import 'dotenv/config';
import { McpApplicationFactory } from '@nitrostack/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
    if (!process.stdin.isTTY) process.stdin.resume();
    const server = await McpApplicationFactory.create(AppModule);
    await server.start();
}

bootstrap().catch((error) => {
    console.error('Failed to start GapFinder', error);
    process.exit(1);
});
