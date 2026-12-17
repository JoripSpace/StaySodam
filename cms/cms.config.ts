export const cmsConfig = {
  id: 'stay-sodam',
  name: 'JORIP STAY · JoripCMS',
  adminTitle: 'JORIP STAY · JoripCMS',
  adminDescription: '홈페이지 운영 및 콘텐츠 관리',
  adminBaseUrl: 'https://stay-sodam.joripspace.run/admin',
  emailDomain: 'stay-sodam.joripspace.run',
  lmsVideoProviders: ['youtube', 'vimeo', 'cloudflare-stream'],
  modules: [
    'dashboard',
    'users',
    'inquiries',
    'cases',
    'faqs',
    'posts',
    'forms',
    'shop',
    'lms',
    'media',
    'audit',
    'operations',
    'modules',
    'settings',
  ],
} as const;

export type CmsModuleId = (typeof cmsConfig.modules)[number];

