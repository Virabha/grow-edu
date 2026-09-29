import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AuditLogService } from '../audit/audit-log.service';
import { CLOCK } from '../common/clock';
import { DATABASE_CONNECTION } from '../database/database.module';
import {
  SECOND_FACTOR_INVALID,
  SecondFactorService,
} from './second-factor.service';
import { verifyCode } from './totp';

jest.mock('./totp', () => ({
  ...jest.requireActual('./totp'),
  verifyCode: jest.fn(),
  generateSecret: jest.fn().mockReturnValue('TESTSECRET'),
  generateRecoveryCodes: jest.fn().mockReturnValue(['RC1', 'RC2']),
  otpauthUri: jest.fn().mockReturnValue('otpauth://totp/test'),
}));

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

import * as bcrypt from 'bcrypt';

const NOW = new Date('2024-06-01T12:00:00Z');
const EPOCH = NOW.getTime();
const USER_ID = 'user-test-1';

const BASE_ENROLMENT = {
  secondFactorId: 'sf-1',
  organizationId: null,
  userId: USER_ID,
  secret: 'TESTSECRET',
  confirmedAt: null as Date | null,
  lastUsedAt: null as Date | null,
  lastUsedCode: null as string | null,
  recoveryCodes: ['RC1', 'RC2'],
  pendingSecret: null as string | null,
  pendingRecoveryCodes: null as string[] | null,
  pendingStartedAt: null as Date | null,
  createdAt: NOW,
  updatedAt: NOW,
};

function makeDb() {
  const selectLimit = jest.fn().mockResolvedValue([]);
  const selectWhere = jest.fn().mockReturnValue({ limit: selectLimit });
  const selectFrom = jest.fn().mockReturnValue({ where: selectWhere });
  const selectFn = jest.fn().mockReturnValue({ from: selectFrom });

  const updateWhere = jest.fn().mockResolvedValue([]);
  const updateSet = jest.fn().mockReturnValue({ where: updateWhere });
  const updateFn = jest.fn().mockReturnValue({ set: updateSet });

  const onConflictDoUpdate = jest.fn().mockResolvedValue([]);
  const insertValues = jest.fn().mockReturnValue({ onConflictDoUpdate });
  const insertFn = jest.fn().mockReturnValue({ values: insertValues });

  const deleteWhere = jest.fn().mockResolvedValue([]);
  const deleteFn = jest.fn().mockReturnValue({ where: deleteWhere });

  return {
    db: { select: selectFn, update: updateFn, insert: insertFn, delete: deleteFn },
    selectLimit,
    updateSet,
    updateFn,
    deleteFn,
  };
}

async function buildService(db: object): Promise<SecondFactorService> {
  const clockMock = {
    now: jest.fn().mockReturnValue(NOW),
    epochMillis: jest.fn().mockReturnValue(EPOCH),
  };
  const auditMock: Pick<AuditLogService, 'record'> = {
    record: jest.fn().mockResolvedValue(undefined),
  };
  const moduleRef = await Test.createTestingModule({
    providers: [
      SecondFactorService,
      { provide: DATABASE_CONNECTION, useValue: db },
      { provide: CLOCK, useValue: clockMock },
      { provide: AuditLogService, useValue: auditMock },
    ],
  }).compile();
  return moduleRef.get(SecondFactorService);
}

describe('SecondFactorService — confirm() during initial enrolment', () => {
  it('throws BadRequestException (not UnauthorizedException) when the code is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit.mockResolvedValue([BASE_ENROLMENT]);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(svc.confirm(USER_ID, '000000')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('carries SECOND_FACTOR_INVALID in the response body when the code is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit.mockResolvedValue([BASE_ENROLMENT]);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(svc.confirm(USER_ID, '000000')).rejects.toMatchObject({
      response: { code: SECOND_FACTOR_INVALID },
    });
  });

  it('does NOT throw UnauthorizedException when the code is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit.mockResolvedValue([BASE_ENROLMENT]);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(svc.confirm(USER_ID, '000000')).rejects.not.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('does not write confirmedAt to the database when the code is wrong', async () => {
    const { db, selectLimit, updateFn } = makeDb();
    selectLimit.mockResolvedValue([BASE_ENROLMENT]);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await svc.confirm(USER_ID, '000000').catch(() => undefined);

    expect(updateFn).not.toHaveBeenCalled();
  });

  it('returns enrolled status and recovery codes when the code is correct', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit.mockResolvedValue([BASE_ENROLMENT]);
    jest.mocked(verifyCode).mockReturnValue(true);

    const svc = await buildService(db);
    const result = await svc.confirm(USER_ID, '123456');

    expect(result).toMatchObject({ enrolled: true, recoveryCodes: ['RC1', 'RC2'] });
  });

  it('throws ConflictException when setup is already confirmed', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit.mockResolvedValue([
      { ...BASE_ENROLMENT, confirmedAt: NOW },
    ]);

    const svc = await buildService(db);
    await expect(svc.confirm(USER_ID, '123456')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('throws BadRequestException when no setup has been started', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit.mockResolvedValue([]);

    const svc = await buildService(db);
    await expect(svc.confirm(USER_ID, '123456')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe('SecondFactorService — confirmRotation()', () => {
  const ENROLMENT_WITH_PENDING = {
    ...BASE_ENROLMENT,
    confirmedAt: new Date('2024-01-01T00:00:00Z'),
    pendingSecret: 'PENDINGSECRET',
    pendingRecoveryCodes: ['NRC1', 'NRC2'],
    pendingStartedAt: new Date(EPOCH - 60_000),
  };

  it('throws BadRequestException when the code for the pending secret is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit.mockResolvedValue([ENROLMENT_WITH_PENDING]);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(svc.confirmRotation(USER_ID, '000000')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('carries SECOND_FACTOR_INVALID in the response body when the rotation code is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit.mockResolvedValue([ENROLMENT_WITH_PENDING]);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(svc.confirmRotation(USER_ID, '000000')).rejects.toMatchObject({
      response: { code: SECOND_FACTOR_INVALID },
    });
  });

  it('does NOT throw UnauthorizedException when the rotation code is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit.mockResolvedValue([ENROLMENT_WITH_PENDING]);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(
      svc.confirmRotation(USER_ID, '000000'),
    ).rejects.not.toBeInstanceOf(UnauthorizedException);
  });
});

describe('SecondFactorService — disable()', () => {
  const CONFIRMED_ENROLMENT = {
    ...BASE_ENROLMENT,
    confirmedAt: new Date('2024-01-01T00:00:00Z'),
    recoveryCodes: ['RC1'],
    secret: 'CONFIRMEDSECRET',
  };

  const USER_ROW = [{ role: 'LEARNER' }];

  it('throws BadRequestException when the code is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit
      .mockResolvedValueOnce([CONFIRMED_ENROLMENT])
      .mockResolvedValueOnce(USER_ROW);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(svc.disable(USER_ID, '000000')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('carries SECOND_FACTOR_INVALID in the response body when the disable code is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit
      .mockResolvedValueOnce([CONFIRMED_ENROLMENT])
      .mockResolvedValueOnce(USER_ROW);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(svc.disable(USER_ID, '000000')).rejects.toMatchObject({
      response: { code: SECOND_FACTOR_INVALID },
    });
  });

  it('does NOT throw UnauthorizedException when the disable code is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit
      .mockResolvedValueOnce([CONFIRMED_ENROLMENT])
      .mockResolvedValueOnce(USER_ROW);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(svc.disable(USER_ID, '000000')).rejects.not.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

describe('SecondFactorService — beginRotation()', () => {
  const CONFIRMED_ENROLMENT = {
    ...BASE_ENROLMENT,
    confirmedAt: new Date('2024-01-01T00:00:00Z'),
    lastUsedCode: null,
    recoveryCodes: ['RC1'],
    secret: 'CONFIRMEDSECRET',
  };

  const ACCOUNT_ROW = [{ email: 'user@example.com', password: 'hashed' }];

  it('throws BadRequestException when the password is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit
      .mockResolvedValueOnce([CONFIRMED_ENROLMENT])
      .mockResolvedValueOnce(ACCOUNT_ROW);
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const svc = await buildService(db);
    await expect(
      svc.beginRotation(USER_ID, 'wrong-password', '123456'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('does NOT throw UnauthorizedException when the password is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit
      .mockResolvedValueOnce([CONFIRMED_ENROLMENT])
      .mockResolvedValueOnce(ACCOUNT_ROW);
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const svc = await buildService(db);
    await expect(
      svc.beginRotation(USER_ID, 'wrong-password', '123456'),
    ).rejects.not.toBeInstanceOf(UnauthorizedException);
  });

  it('throws BadRequestException when the existing TOTP code is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit
      .mockResolvedValueOnce([CONFIRMED_ENROLMENT])
      .mockResolvedValueOnce(ACCOUNT_ROW);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(
      svc.beginRotation(USER_ID, 'correct-password', '000000'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('does NOT throw UnauthorizedException when the existing TOTP code is wrong', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit
      .mockResolvedValueOnce([CONFIRMED_ENROLMENT])
      .mockResolvedValueOnce(ACCOUNT_ROW);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(
      svc.beginRotation(USER_ID, 'correct-password', '000000'),
    ).rejects.not.toBeInstanceOf(UnauthorizedException);
  });
});

describe('SecondFactorService — acceptCode() in redeemChallenge() still uses UnauthorizedException', () => {
  const CHALLENGE_TOKEN = 'test-challenge-token-hex';
  const CHALLENGE_HASH = (() => {
    const { createHash } = jest.requireActual('node:crypto') as typeof import('node:crypto');
    return createHash('sha256').update(CHALLENGE_TOKEN).digest('hex');
  })();

  const CONFIRMED_ENROLMENT = {
    ...BASE_ENROLMENT,
    confirmedAt: new Date('2024-01-01T00:00:00Z'),
    lastUsedCode: null,
    recoveryCodes: ['RC1'],
    secret: 'CONFIRMEDSECRET',
  };

  it('throws UnauthorizedException with SECOND_FACTOR_INVALID when an invalid code is submitted at login', async () => {
    const { db, selectLimit } = makeDb();
    selectLimit
      .mockResolvedValueOnce([{ userId: USER_ID }])
      .mockResolvedValueOnce([CONFIRMED_ENROLMENT]);
    jest.mocked(verifyCode).mockReturnValue(false);

    const svc = await buildService(db);
    await expect(
      svc.redeemChallenge(CHALLENGE_TOKEN, '000000'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
