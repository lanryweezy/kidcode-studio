export const config = {
  runtime: 'edge',
};

const ALLOWED_MODELS = new Set([
  'facebook/musicgen-small',
  'facebook/musicgen-medium',
  'facebook/musicgen-large',
  'facebook/musicgen-melody',
  'facebook/sam-vit-base',
  'facebook/sam-vit-large',
  'facebook/sam-vit-huge',
  'codellama/CodeLlama-7b-Instruct-hf',
  'codellama/CodeLlama-13b-Instruct-hf',
]);

export default async function handler(req: Request) {
  const url = new URL(req.url);
  const model = url.searchParams.get('model');

  if (!model || !ALLOWED_MODELS.has(model)) {
    return new Response(JSON.stringify({ error: 'Invalid or unsupported model' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const HF_TOKEN = process.env.HUGGINGFACE_TOKEN;
  if (!HF_TOKEN || HF_TOKEN === 'your_huggingface_token_here') {
    return new Response(
      JSON.stringify({ code: 'AI_NOT_CONFIGURED', error: 'Hugging Face token not configured on server' }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  const targetUrl = `https://router.huggingface.co/hf-inference/models/${model}`;

  try {
    const headers = new Headers();
    headers.set('Authorization', `Bearer ${HF_TOKEN}`);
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

    const contentType = response.headers.get('Content-Type') || 'application/json';
    if (contentType.includes('audio') || contentType.includes('image') || contentType.includes('octet-stream')) {
      const blob = await response.blob();
      return new Response(blob, {
        status: response.status,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'no-store',
        },
      });
    }

    const data = await response.text();
    return new Response(data, {
      status: response.status,
      headers: {
        'Content-Type': contentType.includes('json') ? 'application/json' : 'text/plain; charset=utf-8',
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
