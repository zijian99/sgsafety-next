import { mockProvider, type DataProvider } from '@/services/mockProvider';

// 编译期常量：VITE_DEMO_MODE=true 时生产构建会自动 Tree-shake 掉未使用的 firebaseProvider 与 Firebase SDK
export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== 'false';

let resolvedProvider: DataProvider | null = IS_DEMO_MODE ? mockProvider : null;

export async function getDataProvider(): Promise<DataProvider> {
  if (resolvedProvider) return resolvedProvider;
  if (IS_DEMO_MODE) {
    resolvedProvider = mockProvider;
    return resolvedProvider;
  }
  const mod = await import('./firebaseProvider');
  resolvedProvider = mod.firebaseProvider;
  return resolvedProvider;
}

export { DEMO_CREDENTIALS, type DataProvider } from '@/services/mockProvider';
