import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { RejectPaymentDto } from './dto/reject-payment.dto';
import { PaymentService } from './payment.service';
import { DATABASE_CONNECTION } from '../database/database.module';
import { Test } from '@nestjs/testing';
import { AppConfigService } from '../config';
import { EmailService } from '../email/email.service';
import { ContractsService } from '../corporate/contracts.service';
import { AuditLogService } from '../audit/audit-log.service';
import { InvoicesService } from '../invoices/invoices.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('RejectPaymentDto › validation', () => {
  it('fails when reason is absent', async () => {
    const dto = plainToInstance(RejectPaymentDto, {});
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'reason')).toBe(true);
  });

  it('fails when reason is an empty string', async () => {
    const dto = plainToInstance(RejectPaymentDto, { reason: '' });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'reason')).toBe(true);
  });

  it('fails when reason is whitespace only (below MinLength 5)', async () => {
    const dto = plainToInstance(RejectPaymentDto, { reason: '   ' });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'reason')).toBe(true);
  });

  it('fails when reason is below MinLength(5)', async () => {
    const dto = plainToInstance(RejectPaymentDto, { reason: 'bad' });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'reason')).toBe(true);
  });

  it('fails when a frontend sends "notes" instead of "reason" (field-name guard)', async () => {
    const dto = plainToInstance(RejectPaymentDto, { notes: 'UTR does not match' });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'reason')).toBe(true);
  });

  it('fails when reason exceeds MaxLength(1000)', async () => {
    const dto = plainToInstance(RejectPaymentDto, { reason: 'x'.repeat(1001) });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'reason')).toBe(true);
  });

  it('passes with a valid reason string', async () => {
    const dto = plainToInstance(RejectPaymentDto, { reason: 'UTR does not match the declared amount' });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('passes at exactly MaxLength(1000)', async () => {
    const dto = plainToInstance(RejectPaymentDto, { reason: 'x'.repeat(1000) });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });
});

describe('PaymentService.rejectPayment', () => {
  let service: PaymentService;
  let dbMock: Record<string, unknown>;
  let auditMock: { record: jest.Mock };
  let notificationsMock: { queuedFanout: jest.Mock };
  let updateSetWhereMock: jest.Mock;

  const fakePayment = {
    paymentId: 'pay-1',
    status: 'PROOF_UPLOADED',
    userId: 'user-1',
    batchId: 'batch-1',
    itemType: 'BATCH',
    amount: '1000',
    currency: 'INR',
    gateway: 'MANUAL_QR',
  };

  beforeEach(async () => {
    updateSetWhereMock = jest.fn().mockResolvedValue([]);

    dbMock = {
      query: {
        payments: {
          findFirst: jest.fn().mockResolvedValue(fakePayment),
        },
      },
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: updateSetWhereMock,
        }),
      }),
    };

    auditMock = { record: jest.fn().mockResolvedValue(undefined) };
    notificationsMock = { queuedFanout: jest.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        PaymentService,
        { provide: DATABASE_CONNECTION, useValue: dbMock },
        { provide: AppConfigService, useValue: { razorpayKeyId: null, razorpayKeySecret: null } },
        { provide: EmailService, useValue: { sendPaymentConfirmationEmail: jest.fn() } },
        { provide: ContractsService, useValue: {} },
        { provide: AuditLogService, useValue: auditMock },
        { provide: InvoicesService, useValue: {} },
        { provide: NotificationsService, useValue: notificationsMock },
      ],
    }).compile();

    service = moduleRef.get(PaymentService);
  });

  it('throws NotFoundException when payment does not exist', async () => {
    (dbMock.query as { payments: { findFirst: jest.Mock } }).payments.findFirst.mockResolvedValueOnce(null);
    await expect(service.rejectPayment('pay-x', 'admin-1', 'UTR mismatch')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws BadRequestException when payment is already COMPLETED', async () => {
    (dbMock.query as { payments: { findFirst: jest.Mock } }).payments.findFirst.mockResolvedValueOnce({
      ...fakePayment,
      status: 'COMPLETED',
    });
    await expect(service.rejectPayment('pay-1', 'admin-1', 'UTR mismatch')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('stores the reason in reviewNotes and records the audit', async () => {
    await service.rejectPayment('pay-1', 'admin-1', 'UTR does not match');

    const updateCall = (dbMock.update as jest.Mock).mock.calls[0];
    expect(updateCall).toBeDefined();

    const setArg = (dbMock.update as jest.Mock)().set.mock.calls[0][0];
    expect(setArg).toMatchObject({
      status: 'REJECTED',
      reviewedBy: 'admin-1',
      reviewNotes: 'UTR does not match',
    });

    expect(auditMock.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'payment.reject',
        after: expect.objectContaining({ notes: 'UTR does not match' }),
      }),
    );
  });

  it('sends a rejection notification to the learner', async () => {
    await service.rejectPayment('pay-1', 'admin-1', 'Unreadable proof');

    expect(notificationsMock.queuedFanout).toHaveBeenCalledWith(
      ['user-1'],
      'PAYMENT_REJECTED',
      expect.objectContaining({ body: 'Unreadable proof' }),
      expect.any(String),
      'batch-1',
      expect.any(String),
    );
  });
});
