"use client";
import { useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { axiosGet, axiosPost, axiosPut, axiosDelete } from "@/lib/api/client";
import {
  Company,
  CompanyFilters,
  CompanyFormValues,
  CreateCompanyDto,
  MyCompanyResponse,
  UpdateCompanyDto,
} from "../types";

export function companyFormValues(company?: Company | null): CompanyFormValues {
  return {
    name: company?.name ?? "",
    email: company?.email ?? "",
    phone: company?.phone ?? "",
    address: company?.address ?? "",
  };
}

export function useCompanyFormSeed(
  company: Company | null | undefined,
  reset: (values: CompanyFormValues) => void,
  active: boolean = true,
) {
  const latestReset = useRef(reset);
  latestReset.current = reset;
  const latestCompany = useRef(company);
  latestCompany.current = company;
  const seededFor = useRef<string | null>(null);

  const seedKey = active && company ? company.companyId : null;

  useEffect(() => {
    if (seedKey === null) {
      seededFor.current = null;
      return;
    }
    if (seededFor.current === seedKey) return;
    seededFor.current = seedKey;
    latestReset.current(companyFormValues(latestCompany.current));
  }, [seedKey]);
}
interface UseCompaniesParams {
  enabled?: boolean;
  filters?: CompanyFilters;
}
interface CompaniesResponse {
  data: Company[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
export function useCompanies({ enabled, filters }: UseCompaniesParams = {}) {
  const fetchCompanies = async (): Promise<CompaniesResponse> => {
    const params: Record<string, string | number> = {};
    if (filters?.search) params.search = filters.search;
    if (filters?.page) params.page = filters.page;
    if (filters?.limit) params.limit = filters.limit;
    const res = await axiosGet<CompaniesResponse>("companies", params);
    return res.data;
  };
  return useQuery({
    staleTime: Infinity,
    queryFn: fetchCompanies,
    enabled: enabled !== false,
    queryKey: queryKeys.companies.list(filters),
  });
}
interface UseCompanyParams {
  enabled?: boolean;
  id?: string;
}
export function useCompany({ enabled, id }: UseCompanyParams = {}) {
  const fetchCompany = async (): Promise<Company> => {
    const res = await axiosGet<Company>(`companies/${id}`);
    return res.data;
  };
  return useQuery({
    staleTime: Infinity,
    queryFn: fetchCompany,
    enabled: !!id && enabled !== false,
    queryKey: queryKeys.companies.detail(id),
    retry: (count, error) => {
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404 || status === 403) return false;
      return count < 2;
    },
  });
}
export function useMyCompany() {
  return useQuery({
    queryKey: ["companies", "me"],
    queryFn: async (): Promise<MyCompanyResponse> => {
      const res = await axiosGet<MyCompanyResponse>("companies/me");
      return res.data;
    },
    retry: false,
    staleTime: 30000,
  });
}

export const useCreateCompany = () => {
  const queryClient = useQueryClient();
  const fetchCreateCompanyMutationFunction = async (
    data: CreateCompanyDto,
  ): Promise<Company> => {
    const res = await axiosPost<Company>("companies", data);
    return res.data;
  };
  return useMutation({
    mutationKey: ["createCompany"],
    mutationFn: fetchCreateCompanyMutationFunction,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.companies.all(),
      });
    },
  });
};
export const useUpdateCompany = () => {
  const queryClient = useQueryClient();
  const fetchUpdateCompanyMutationFunction = async ({
    companyId,
    data,
  }: {
    companyId: string;
    data: UpdateCompanyDto;
  }): Promise<Company> => {
    const res = await axiosPut<Company>(`companies/${companyId}`, data);
    return res.data;
  };
  return useMutation({
    mutationKey: ["updateCompany"],
    mutationFn: fetchUpdateCompanyMutationFunction,
    onSuccess: (data, variables) => {
      queryClient.setQueryData(
        queryKeys.companies.detail(variables.companyId),
        data,
      );
      queryClient.invalidateQueries({
        queryKey: queryKeys.companies.all(),
      });
    },
  });
};
export const useDeleteCompany = () => {
  const queryClient = useQueryClient();
  const fetchDeleteCompanyMutationFunction = async (
    companyId: string,
  ): Promise<void> => {
    await axiosDelete(`companies/${companyId}`);
  };
  return useMutation({
    mutationKey: ["deleteCompany"],
    mutationFn: fetchDeleteCompanyMutationFunction,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.companies.all(),
      });
    },
  });
};
