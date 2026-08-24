import { createApiApp } from '../../server';
import express from 'express';

const app = createApiApp();

// Serverless handler for Netlify Functions
export const handler = async (event: any, context: any) => {
  return new Promise((resolve, reject) => {
    // Basic request mocking for express in serverless environment
    const req: any = {
      method: event.httpMethod,
      url: event.path.replace(/^\/\.netlify\/functions\/api/, '/api'),
      path: event.path,
      headers: event.headers || {},
      query: event.queryStringParameters || {},
      body: event.body ? (event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : JSON.parse(event.body || '{}')) : {},
      ip: event.headers['client-ip'] || '127.0.0.1',
    };

    const res: any = {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      setHeader(name: string, value: string) {
        this.headers[name] = value;
        return this;
      },
      json(data: any) {
        resolve({
          statusCode: this.statusCode,
          headers: this.headers,
          body: JSON.stringify(data),
        });
      },
      send(data: any) {
        resolve({
          statusCode: this.statusCode,
          headers: this.headers,
          body: typeof data === 'string' ? data : JSON.stringify(data),
        });
      },
      end() {
        resolve({
          statusCode: this.statusCode,
          headers: this.headers,
          body: '',
        });
      },
    };

    try {
      (app as any).handle(req, res);
    } catch (err: any) {
      resolve({
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: false, error: err.message || 'Internal Server Error' }),
      });
    }
  });
};
