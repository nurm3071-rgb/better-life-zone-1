import mongoose from "mongoose";

type MongooseCache = {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached = global.mongooseCache ?? {
  connection: null,
  promise: null,
};

if (!global.mongooseCache) global.mongooseCache = cached;

export async function connectToDatabase(): Promise<typeof mongoose> {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
      throw new Error("MONGODB_URI is not configured.");
    }
    if (/<[^>]+>|replace-with|db_password/i.test(uri)) {
      throw new Error("MONGODB_URI still contains placeholder values.");
    }
    if (cached.connection) return cached.connection;

    if (!cached.promise) {
      cached.promise = mongoose
        .connect(uri, { bufferCommands: false, serverSelectionTimeoutMS: 10000 })
        .catch((error) => {
          cached.promise = null;
          throw error;
        });
    }

    cached.connection = await cached.promise;
    return cached.connection;
}
