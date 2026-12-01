export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  MUNICIPALITY_ADMIN: 'municipality_admin',
  COLLECTION_AGENCY: 'collection_agency',
  RECYCLING_COMPANY: 'recycling_company',
  FIELD_WORKER: 'field_worker',
  CITIZEN: 'citizen',
  ORGANIZATION: 'organization',
};

export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  municipality_admin: 'Government / Municipality Admin',
  collection_agency: 'Waste Collection Agency',
  recycling_company: 'Recycling Company',
  field_worker: 'Field Worker',
  citizen: 'Individual Citizen',
  organization: 'Business / Organization',
};

export const MODULES = [
  'auth',
  'users',
  'dashboard',
  'waste',
  'reporting',
  'collections',
  'routes',
  'recycling',
  'classification',
  'bins',
  'pollution',
  'carbon',
  'sustainability',
  'rewards',
  'marketplace',
  'organizations',
  'workers',
  'payments',
  'notifications',
  'analytics',
  'ai-assistant',
  'complaints',
  'education',
  'community',
  'super-admin',
];

export const DEFAULT_ROLE_PERMISSIONS = {
  super_admin: [...MODULES],
  municipality_admin: [
    'auth', 'users', 'dashboard', 'waste', 'reporting', 'collections', 'routes',
    'recycling', 'classification', 'bins', 'pollution', 'carbon', 'sustainability',
    'marketplace', 'organizations', 'workers', 'payments', 'notifications',
    'analytics', 'ai-assistant', 'complaints', 'education', 'community',
  ],
  collection_agency: [
    'auth', 'dashboard', 'waste', 'reporting', 'collections', 'routes',
    'classification', 'bins', 'workers', 'payments', 'notifications',
    'analytics', 'ai-assistant', 'complaints',
  ],
  recycling_company: [
    'auth', 'dashboard', 'waste', 'recycling', 'classification', 'carbon',
    'sustainability', 'marketplace', 'payments', 'notifications', 'analytics',
    'ai-assistant',
  ],
  field_worker: [
    'auth', 'dashboard', 'waste', 'reporting', 'collections', 'routes',
    'classification', 'bins', 'notifications', 'ai-assistant', 'complaints',
  ],
  citizen: [
    'auth', 'dashboard', 'waste', 'reporting', 'collections', 'classification',
    'bins', 'pollution', 'carbon', 'sustainability', 'rewards', 'marketplace',
    'payments', 'notifications', 'ai-assistant', 'complaints', 'education', 'community',
  ],
  organization: [
    'auth', 'dashboard', 'waste', 'reporting', 'collections', 'recycling',
    'classification', 'carbon', 'sustainability', 'rewards', 'marketplace',
    'organizations', 'payments', 'notifications', 'analytics', 'ai-assistant',
    'complaints', 'community',
  ],
};
