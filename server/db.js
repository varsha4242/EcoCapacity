import mongoose from 'mongoose'
import { databaseURI } from './config.js'
import './models/index.js'
import { stage } from './startup.js'

export async function connect() {
  const test = process.env.NODE_ENV === 'test'
  if (test && !process.env.MONGODB_URI) throw Error('Explicit test database required')
  await stage('MongoDB connection', () => mongoose.connect(databaseURI(), {
    serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000
  }), 12000)
  await Promise.all(Object.values(mongoose.models).map(model =>
    stage('model ' + model.modelName, () => model.init(), 20000)))
}
export const disconnect = () => mongoose.disconnect()
