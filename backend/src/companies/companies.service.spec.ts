import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';

import { DATABASE_CONNECTION } from '../database/database.module';
import { CompaniesService, escapeLikePattern } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

const COMPANY_A = {
  companyId: 'company-a',
  name: 'Acme Corp',
  email: 'admin@acme.com',
  phone: '+911234567890',
  address: '1 Main St',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const USER_CORP_ADMIN = {
  userId: 'user-corp-admin',
  companyId: 'company-a',
};

async function validateDto(plain: Record<string, unknown>) {
  const instance = plainToClass(CreateCompanyDto, plain, {
    enableImplicitConversion: true,
  });
  return validate(instance);
}

function buildSelectChain(rows: unknown[]) {
  return {
    select: jest.fn().mockReturnValue({
      from: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue(rows),
          orderBy: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue(rows),
          }),
        }),
        orderBy: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue(rows),
            offset: jest.fn().mockResolvedValue(rows),
          }),
          limit: jest.fn().mockReturnValue({
            offset: jest.fn().mockResolvedValue(rows),
          }),
        }),
      }),
    }),
  };
}

async function buildService(db: object) {
  const moduleRef = await Test.createTestingModule({
    providers: [
      CompaniesService,
      { provide: DATABASE_CONNECTION, useValue: db },
    ],
  }).compile();

  return moduleRef.get(CompaniesService);
}

describe('CompaniesService › update › ownership enforcement', () => {
  it('allows CORPORATE_ADMIN to update their own company', async () => {
    const db = {
      select: jest.fn()
        .mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue([USER_CORP_ADMIN]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue([COMPANY_A]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockReturnValue({
                limit: jest.fn().mockResolvedValue([]),
              }),
            }),
          }),
        }),
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([{ companyId: 'company-a' }]),
          }),
        }),
      }),
    };

    const service = await buildService(db);
    const dto: UpdateCompanyDto = { name: 'Acme Updated' };

    const result = await service.update('company-a', dto, 'user-corp-admin', 'CORPORATE_ADMIN');

    expect(result).toBeDefined();
    expect(db.update).toHaveBeenCalledTimes(1);
  });

  it('throws NotFoundException when CORPORATE_ADMIN targets another company', async () => {
    const db = {
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([{ ...USER_CORP_ADMIN, companyId: 'company-a' }]),
          }),
        }),
      }),
    };

    const service = await buildService(db);
    const dto: UpdateCompanyDto = { name: 'Evil rename' };

    await expect(
      service.update('company-b', dto, 'user-corp-admin', 'CORPORATE_ADMIN'),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws NotFoundException when CORPORATE_ADMIN has no linked company', async () => {
    const db = {
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([{ userId: 'user-no-company', companyId: null }]),
          }),
        }),
      }),
    };

    const service = await buildService(db);
    const dto: UpdateCompanyDto = { name: 'Attempt' };

    await expect(
      service.update('company-a', dto, 'user-no-company', 'CORPORATE_ADMIN'),
    ).rejects.toThrow(NotFoundException);
  });

  it('allows PLATFORM_ADMIN to update any company', async () => {
    const db = {
      select: jest.fn()
        .mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue([COMPANY_A]),
            }),
          }),
        })
        .mockReturnValueOnce({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockReturnValue({
                limit: jest.fn().mockResolvedValue([]),
              }),
            }),
          }),
        }),
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([{ companyId: 'company-a' }]),
          }),
        }),
      }),
    };

    const service = await buildService(db);
    const dto: UpdateCompanyDto = { name: 'Platform rename' };

    const result = await service.update('company-a', dto, 'platform-admin-user', 'PLATFORM_ADMIN');

    expect(result).toBeDefined();
    expect(db.update).toHaveBeenCalledTimes(1);
  });
});

describe('CreateCompanyDto › validation', () => {
  it('rejects a whitespace-only name', async () => {
    const errors = await validateDto({ name: '   ' });
    const nameErr = errors.find((e) => e.property === 'name');
    expect(nameErr).toBeDefined();
    const messages = Object.values(nameErr?.constraints ?? {});
    expect(messages.some((m) => m.includes('cannot be blank'))).toBe(true);
  });

  it('rejects a name that is only spaces after trimming', async () => {
    const errors = await validateDto({ name: '  \t  ' });
    expect(errors.some((e) => e.property === 'name')).toBe(true);
  });

  it('accepts a valid name', async () => {
    const errors = await validateDto({ name: 'Acme Corp' });
    expect(errors).toHaveLength(0);
  });

  it('rejects a phone containing script-like characters', async () => {
    const errors = await validateDto({ name: 'Acme', phone: '<script>1' });
    const phoneErr = errors.find((e) => e.property === 'phone');
    expect(phoneErr).toBeDefined();
    const messages = Object.values(phoneErr?.constraints ?? {});
    expect(messages.some((m) => m.includes('phone'))).toBe(true);
  });

  it('rejects a phone with arbitrary letters', async () => {
    const errors = await validateDto({ name: 'Acme', phone: 'abcdefgh' });
    expect(errors.some((e) => e.property === 'phone')).toBe(true);
  });

  it('accepts a valid E.164-style phone number', async () => {
    const errors = await validateDto({ name: 'Acme', phone: '+919876543210' });
    expect(errors).toHaveLength(0);
  });

  it('accepts an absent phone (optional)', async () => {
    const errors = await validateDto({ name: 'Acme' });
    expect(errors).toHaveLength(0);
  });
});

describe('escapeLikePattern', () => {
  it('escapes % so it is treated as a literal percent', () => {
    const escaped = escapeLikePattern('%');
    expect(escaped).toBe('\\%');
  });

  it('escapes _ so it is treated as a literal underscore', () => {
    const escaped = escapeLikePattern('_');
    expect(escaped).toBe('\\_');
  });

  it('escapes \\ so the escape character itself is safe', () => {
    const escaped = escapeLikePattern('\\');
    expect(escaped).toBe('\\\\');
  });

  it('escapes %_ together so neither wildcard matches', () => {
    const escaped = escapeLikePattern('%_');
    expect(escaped).toBe('\\%\\_');
    expect(escaped).not.toContain('%_');
  });

  it('leaves ordinary search terms unchanged', () => {
    const escaped = escapeLikePattern('Acme Corp');
    expect(escaped).toBe('Acme Corp');
  });

  it('%_ when embedded in a LIKE pattern no longer matches unrelated strings', () => {
    const term = '%_';
    const pattern = `%${escapeLikePattern(term)}%`;
    expect(pattern).toBe('%\\%\\_%');
  });
});
