export const config = {
  runtime: 'edge',
};

const SAFE_PATH_REGEX = /^[a-zA-Z0-9/_-]{0,120}$/;

export default async function handler(req: Request) {
  const url = new URL(req.url);
  const provider = url.searchParams.get('provider');
  const rawPath = (url.searchParams.get('path') || '').replace(/^\/+/, '');

  if (!provider) {
    return new Response(JSON.stringify({ error: 'Missing provider' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (rawPath.includes('..') || rawPath.includes('//') || !SAFE_PATH_REGEX.test(rawPath)) {
    return new Response(JSON.stringify({ error: 'Invalid API path' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const PROVIDER_CONFIGS: Record<string, { base: string; key?: string }> = {
    tripo: {
      base: 'https://api.tripo3d.ai/v2/openapi',
      key: process.env.TRIPO_API_KEY,
    },
    meshy: {
      base: 'https://api.meshy.ai/v2',
      key: process.env.MESHY_API_KEY,
    },
    luma: {
      base: 'https://api.lumalabs.ai/v1',
      key: process.env.LUMA_API_KEY,
    },
  };

  const providerConfig = PROVIDER_CONFIGS[provider];
  if (!providerConfig) {
    return new Response(JSON.stringify({ error: 'Invalid provider' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!providerConfig.key || providerConfig.key.startsWith('your_')) {
    return new Response(
      JSON.stringify({ code: 'AI_NOT_CONFIGURED', error: `${provider} API key not configured on server` }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const targetUrl = `${providerConfig.base}/${rawPath}`;

  try {
    const headers = new Headers();
    headers.set('Authorization', `Bearer ${providerConfig.key}`);
    headers.set('Content-Type', 'application/json');

    const options: RequestInit = {
      method: req.method,
      headers,
    };

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const body = await req.text();
      if (body) {
        options.body = body;
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    let response: Response;
    try {
      response = await fetch(targetUrl, {
        ...options,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const data = await response.text();
    return new Response(data, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: 'Failed to proxy request', message: error?.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
