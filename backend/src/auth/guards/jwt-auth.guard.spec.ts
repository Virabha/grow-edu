import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { JwtAuthGuard } from './jwt-auth.guard';
import { DeviceRevocationService } from '../device-revocation.service';
import { DeviceActivityService } from '../device-activity.service';
import { AccountSuspensionService } from '../account-suspension.service';

type UserPayload = { userId?: string; deviceId?: string } | undefined;

function makeContext(user: UserPayload): ExecutionContext {
  const request = { user };
  return {
    getHandler: () => function handler() {},
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let reflectorMock: { getAllAndOverride: jest.Mock };
  let revocationMock: { isRevoked: jest.Mock };
  let activityMock: { touch: jest.Mock };
  let suspensionMock: { isSuspended: jest.Mock };
  let superSpy: jest.SpyInstance;

  beforeEach(async () => {
    reflectorMock = { getAllAndOverride: jest.fn().mockReturnValue(false) };
    revocationMock = { isRevoked: jest.fn().mockResolvedValue(false) };
    activityMock = { touch: jest.fn() };
    suspensionMock = { isSuspended: jest.fn().mockResolvedValue(false) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        JwtAuthGuard,
        { provide: Reflector, useValue: reflectorMock },
        { provide: DeviceRevocationService, useValue: revocationMock },
        { provide: DeviceActivityService, useValue: activityMock },
        { provide: AccountSuspensionService, useValue: suspensionMock },
      ],
    }).compile();

    guard = moduleRef.get(JwtAuthGuard);

    superSpy = jest
      .spyOn(
        Object.getPrototypeOf(JwtAuthGuard.prototype) as {
          canActivate: (ctx: ExecutionContext) => Promise<boolean>;
        },
        'canActivate',
      )
      .mockResolvedValue(true);
  });

  afterEach(() => {
    superSpy.mockRestore();
  });

  it('calls deviceActivity.touch once with the deviceId when the request has a deviceId', async () => {
    await guard.canActivate(makeContext({ userId: 'user-1', deviceId: 'device-1' }));

    expect(activityMock.touch).toHaveBeenCalledTimes(1);
    expect(activityMock.touch).toHaveBeenCalledWith('device-1', expect.any(Number));
  });

  it('does not call touch and returns true when the user has no deviceId', async () => {
    const result = await guard.canActivate(makeContext({ userId: 'user-1' }));

    expect(result).toBe(true);
    expect(activityMock.touch).not.toHaveBeenCalled();
  });

  it('does not throw and does not call touch when the request has no user', async () => {
    const result = await guard.canActivate(makeContext(undefined));

    expect(result).toBe(true);
    expect(activityMock.touch).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException for a revoked device and does not call touch', async () => {
    revocationMock.isRevoked.mockResolvedValue(true);
    const promise = guard.canActivate(makeContext({ userId: 'user-1', deviceId: 'device-1' }));

    await expect(promise).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(promise).rejects.toMatchObject({ message: 'This device has been signed out' });
    expect(activityMock.touch).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException for a suspended account and does not call touch', async () => {
    suspensionMock.isSuspended.mockResolvedValue(true);
    const promise = guard.canActivate(makeContext({ userId: 'user-1', deviceId: 'device-1' }));

    await expect(promise).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(promise).rejects.toMatchObject({ message: 'This account has been suspended' });
    expect(activityMock.touch).not.toHaveBeenCalled();
  });

  it('returns true for a public route without calling super.canActivate or any service', async () => {
    reflectorMock.getAllAndOverride.mockReturnValue(true);

    const result = await guard.canActivate(makeContext({ userId: 'user-1', deviceId: 'device-1' }));

    expect(result).toBe(true);
    expect(superSpy).not.toHaveBeenCalled();
    expect(revocationMock.isRevoked).not.toHaveBeenCalled();
    expect(suspensionMock.isSuspended).not.toHaveBeenCalled();
    expect(activityMock.touch).not.toHaveBeenCalled();
  });

  it('returns false and does not call touch when super.canActivate returns false', async () => {
    superSpy.mockResolvedValue(false);

    const result = await guard.canActivate(makeContext({ userId: 'user-1', deviceId: 'device-1' }));

    expect(result).toBe(false);
    expect(activityMock.touch).not.toHaveBeenCalled();
  });

  it('passes the same now timestamp to isRevoked and touch within one request', async () => {
    let revocationNow: number | undefined;
    let touchNow: number | undefined;

    revocationMock.isRevoked.mockImplementation((_deviceId: string, now: number) => {
      revocationNow = now;
      return Promise.resolve(false);
    });
    activityMock.touch.mockImplementation((_deviceId: string, now: number) => {
      touchNow = now;
    });

    await guard.canActivate(makeContext({ userId: 'user-1', deviceId: 'device-1' }));

    expect(revocationNow).toBeDefined();
    expect(touchNow).toBeDefined();
    expect(revocationNow).toBe(touchNow);
  });
});
