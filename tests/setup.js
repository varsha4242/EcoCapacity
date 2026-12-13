import { randomBytes } from 'node:crypto'
process.env.JWT_SECRET = randomBytes(48).toString('hex')
process.env.NODE_ENV = 'test'
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/ecocapacity_test'
