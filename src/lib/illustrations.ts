// 统一基于 BASE_URL 解析静态插画路径，兼容子路径与 Vercel 根路径部署
const base = import.meta.env.BASE_URL || '/';

function asset(path: string): string {
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${cleanBase}${cleanPath}`;
}

export const ILLUSTRATIONS = {
  heroResponder: asset('illustrations/hero-responder.webp'),
  roleCitizen: asset('illustrations/role-citizen.webp'),
  roleDispatcher: asset('illustrations/role-dispatcher.webp'),
  roleTechnician: asset('illustrations/role-technician.webp'),
  roleAiCopilot: asset('illustrations/role-ai-copilot.webp'),
  authWelcome: asset('illustrations/auth-welcome.webp'),
} as const;
