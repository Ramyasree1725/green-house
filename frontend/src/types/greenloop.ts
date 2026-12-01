export type RoleId =
  | 'super_admin'
  | 'municipality_admin'
  | 'collection_agency'
  | 'recycling_company'
  | 'field_worker'
  | 'citizen'
  | 'organization';

export type ModuleId =
  | 'auth'
  | 'users'
  | 'dashboard'
  | 'waste'
  | 'reporting'
  | 'collections'
  | 'routes'
  | 'recycling'
  | 'classification'
  | 'bins'
  | 'pollution'
  | 'carbon'
  | 'sustainability'
  | 'rewards'
  | 'marketplace'
  | 'organizations'
  | 'workers'
  | 'payments'
  | 'notifications'
  | 'analytics'
  | 'ai-assistant'
  | 'complaints'
  | 'education'
  | 'community'
  | 'super-admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: RoleId;
  zone: string;
  greenPoints: number;
  greenScore: number;
  status: 'active' | 'suspended';
  avatar: string;
}

export interface AuthSession {
  token: string;
  user: User;
  roleLabel: string;
  permissions: ModuleId[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  count?: number;
  error?: string;
  details?: Record<string, string[]>;
}

export interface FieldSpec {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'date';
  required?: boolean;
  options?: string[];
  placeholder?: string;
  defaultValue?: string | number;
}

export interface ColumnSpec {
  key: string;
  label: string;
  suffix?: string;
  badge?: boolean;
}

export interface CrudModuleConfig {
  id: ModuleId;
  endpoint: string;
  title: string;
  subtitle: string;
  createLabel: string;
  columns: ColumnSpec[];
  fields: FieldSpec[];
  statusOptions?: string[];
  extraActionLabel?: string;
}
