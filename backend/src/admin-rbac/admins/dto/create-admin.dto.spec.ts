import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateAdminDto } from './create-admin.dto';

function build(plain: Record<string, unknown>) {
  return plainToInstance(CreateAdminDto, plain, {
    enableImplicitConversion: true,
  });
}

describe('CreateAdminDto › email', () => {
  it('normalises the email to trimmed lower case', async () => {
    const dto = build({
      name: '  Priya Menon  ',
      email: '  Priya.Menon@GroEdu.IN  ',
      roleId: 'role-super',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.email).toBe('priya.menon@groedu.in');
    expect(dto.name).toBe('Priya Menon');
  });

  it.each([
    'not-an-email',
    'missing@tld',
    'two@@at.com',
    'spaced out@example.com',
    '@example.com',
    'trailing@example.',
  ])('rejects %p with a readable message', async (email) => {
    const errors = await validate(build({ name: 'Garbage', email }));
    const emailError = errors.find((error) => error.property === 'email');

    expect(emailError).toBeDefined();
    expect(Object.values(emailError?.constraints ?? {})).toContain(
      'Enter a valid email address, for example name@example.com',
    );
  });

  it('requires an email', async () => {
    const errors = await validate(build({ name: 'No Email' }));
    expect(errors.some((error) => error.property === 'email')).toBe(true);
  });

  it('accepts a payload without a role', async () => {
    const errors = await validate(
      build({ name: 'Role Free', email: 'role.free@example.com' }),
    );
    expect(errors).toHaveLength(0);
  });
});
