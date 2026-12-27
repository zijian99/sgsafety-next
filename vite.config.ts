import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const srcDir = decodeURIComponent(
  new URL('./src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
);

// 仅在本地 dev server 生效的服务端 AI 代理：GEMINI_API_KEY 只读服务端进程环境变量，不进浏览器包
function localAiProxyPlugin(geminiKey: string): Plugin {
  return {
    name: 'sgsafety-local-ai-proxy',
    configureServer(server) {
      server.middlewares.use('/api/ai', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ available: false }));
          return;
        }
        if (!geminiKey) {
          res.statusCode = 200;
          res.end(JSON.stringify({ available: false }));
          return;
        }

        try {
          const chunks: Uint8Array[] = [];
          let totalBytes = 0;
          for await (const chunk of req) {
            const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
            totalBytes += buf.byteLength;
            if (totalBytes > 64 * 1024) {
              res.statusCode = 413;
              res.end(JSON.stringify({ available: false }));
              return;
            }
            chunks.push(buf);
          }

          const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
            task?: string;
            payload?: Record<string, unknown>;
          };

          const prompt = [
            'You are a Singapore public safety & emergency response co-pilot assisting citizens and SCDF-aligned community responders.',
            `Task: ${String(body.task ?? '')}`,
            'Return ONLY valid JSON matching the requested schema.',
            'Never downgrade life-threatening symptoms, active fire, or violent emergencies; always flag 995 (SCDF) or 999 (SPF).',
            `Input: ${JSON.stringify(body.payload ?? {})}`,
          ].join('\n');

          const apiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
              geminiKey
            )}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: 'application/json' },
              }),
            }
          );

          if (!apiRes.ok) {
            res.statusCode = 200;
            res.end(JSON.stringify({ available: false }));
            return;
          }

          const json = (await apiRes.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!rawText) {
            res.statusCode = 200;
            res.end(JSON.stringify({ available: false }));
            return;
          }

          res.statusCode = 200;
          res.end(JSON.stringify({ available: true, result: JSON.parse(rawText) }));
        } catch {
          res.statusCode = 200;
          res.end(JSON.stringify({ available: false }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const geminiKey = env.GEMINI_API_KEY || '';

  return {
    plugins: [react(), tailwindcss(), localAiProxyPlugin(geminiKey)],
    resolve: {
      alias: {
        '@': srcDir,
      },
    },
    build: {
      // 生产产物不发布 source map，避免源码暴露
      sourcemap: false,
      rollupOptions: {
        output: {
          // chunk 命名不含库名，降低指纹暴露面
          manualChunks(id) {
            if (id.includes('node_modules')) {
              return 'runtime';
            }
            return undefined;
          },
        },
      },
    },
  };
});
