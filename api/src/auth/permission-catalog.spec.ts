import { BASE_ROLE_DEFINITIONS } from './permission-catalog';

function permissionsFor(roleCode: string): readonly string[] {
  const role = BASE_ROLE_DEFINITIONS.find(({ code }) => code === roleCode);
  if (!role) throw new Error(`Missing role ${roleCode}`);
  return role.permissions;
}

describe('base role permission catalog', () => {
  it('keeps receptionist access operational rather than administrative', () => {
    const permissions = permissionsFor('RECEPTIONIST');

    expect(permissions).not.toContain('staff.read');
    expect(permissions).not.toContain('clinic_settings.read');
    expect(permissions).not.toContain('treatment.read');
    expect(permissions).toContain('treatment_plan.financial.read');
    expect(permissions).toContain('treatment_plan.payment.create');
  });

  it('allows assistants to register new patients', () => {
    expect(permissionsFor('ASSISTANT')).toContain('patient.create');
  });
});
