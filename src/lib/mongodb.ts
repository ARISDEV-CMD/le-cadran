import { MongoClient } from 'mongodb'

const options = {
  connectTimeoutMS: 2000,
  serverSelectionTimeoutMS: 2000,
}

const globalWithMongo = global as typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient>
}

let clientPromise: Promise<MongoClient> | undefined

function createMongoClientPromise() {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error('Please add your Mongo URI to .env.local')
  }

  const client = new MongoClient(uri, options)
  return client.connect()
}

export function getMongoClientPromise() {
  if (process.env.NODE_ENV === 'development') {
    if (!globalWithMongo._mongoClientPromise) {
      globalWithMongo._mongoClientPromise = createMongoClientPromise()
    }

    return globalWithMongo._mongoClientPromise
  }

  if (!clientPromise) {
    clientPromise = createMongoClientPromise()
  }

  return clientPromise
}

export default getMongoClientPromise

/**
 * Utility to get the database instance directly
 */
export async function getDb(dbName?: string) {
  const client = await getMongoClientPromise()
  return client.db(dbName || process.env.MONGODB_DB_NAME || 'le-cadran')
}

/**
 * Utility to get a specific collection
 */
export async function getCollection<T extends import('mongodb').Document>(collectionName: string) {
  const db = await getDb()
  return db.collection<T>(collectionName)
}
