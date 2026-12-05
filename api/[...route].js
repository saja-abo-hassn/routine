import app from '../apps/api/dist/index.js';

export default function handler(request, response) {
  return app(request, response);
}
