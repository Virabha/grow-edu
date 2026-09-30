export interface MyCompanyResponse {
  status: "ok" | "not_linked" | "record_unavailable";
  company: Company | null;
}

export interface Company {
  companyId: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  createdAt: string;
  updatedAt: string;
  admins?: Array<{
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
  }>;
}
export interface CompaniesResponse {
  data: Company[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
  };
}
export interface CompanyFilters {
  search?: string;
  page?: number;
  limit?: number;
}
export interface CreateCompanyDto {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
}
export const CLEARABLE_COMPANY_FIELDS = ["email", "phone", "address"] as const;

export type ClearableCompanyField = (typeof CLEARABLE_COMPANY_FIELDS)[number];

export interface CompanyFormValues {
  name: string;
  email: string;
  phone: string;
  address: string;
}

export interface UpdateCompanyDto {
  name?: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}

export function clearableValue(raw: string | undefined | null): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = raw.trim();
  return trimmed === "" ? null : trimmed;
}
