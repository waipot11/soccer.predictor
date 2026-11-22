import app from '../server.js';

export default function handler(req: any, res: any) {
  try {
    const rawUrl: string = typeof req?.url === 'string' ? req.url : '/';
    const qIndex = rawUrl.indexOf('?');
    const pathOnly = qIndex >= 0 ? rawUrl.slice(0, qIndex) : rawUrl;
    const queryStr = qIndex >= 0 ? rawUrl.slice(qIndex + 1) : '';
    const params = new URLSearchParams(queryStr);
    const vercelPath = params.get('__vercel_path');

    if (vercelPath !== null) {
      params.delete('__vercel_path');
      const cleanQs = params.toString();
      const normalizedSubPath = vercelPath.replace(/^\/+/, '');
      req.url = `/api/${normalizedSubPath}${cleanQs ? `?${cleanQs}` : ''}`;
    } else if (pathOnly === '/api/index' && req?.headers?.['x-vercel-original-url']) {
      req.url = String(req.headers['x-vercel-original-url']);
    }

    return app(req, res);
  } catch (err: any) {
    console.error('[Vercel Serverless Handler Error]', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'SERVERLESS_HANDLER_ERROR',
        message: err?.message || 'Internal Server Error',
      })
    );
  }
}
