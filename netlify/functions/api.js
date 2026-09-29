const serverless = require('serverless-http');
const app = require('../../backend/server');
const connectDB = require('../../backend/config/db');

const expressHandler = serverless(app);
let databaseConnection;

exports.handler = async (event, context) => {
  const { connectLambda } = await import('@netlify/blobs');
  connectLambda(event);
  if (!databaseConnection) databaseConnection = connectDB();
  const connected = await databaseConnection;
  if (!connected) {
    databaseConnection = null;
    return {
      statusCode: 503,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ success: false, message: 'Database is unavailable. Check the Netlify MONGODB_URI setting.' })
    };
  }
  return expressHandler(event, context);
};
