
const mongoose = require('mongoose');
const os = require('os');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongo;

exports.connect = async () => {
    process.env.JWT_SECRET = 'test-secret';

    console.log('[DB] Starting MongoDB...');

    mongo = await MongoMemoryServer.create({
        binary: {
            version: '7.0.14'
        }
    });

    console.log('[DB] MongoDB started:', mongo.getUri());
    console.log('[DB] Connecting Mongoose...');

    await mongoose.connect(mongo.getUri(), {
        serverSelectionTimeoutMS: 10000,
        runtimeAdapters: {
            os: os
        }
    });

    console.log('[DB] Connected successfully!');
};

exports.clear = async () => {
    for (const collection of Object.values(
        mongoose.connection.collections
    )) {
        await collection.deleteMany({});
    }
};

exports.close = async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }

    if (mongo) {
        await mongo.stop();
        mongo = null;
    }

    console.log('[DB] Test database closed.');
};
