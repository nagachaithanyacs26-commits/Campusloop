import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'

// Resolve the backend environment file from this module so `node backend/src/server.js`
// works the same way as starting the server with backend as the working directory.
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) })
