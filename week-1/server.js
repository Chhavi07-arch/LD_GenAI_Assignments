import 'dotenv/config';
import { createApp } from './app.js';
const port = Number(process.env.PORT || 3000);
createApp().listen(port, '127.0.0.1', () => console.info(`Week 1 API: http://127.0.0.1:${port}`));
