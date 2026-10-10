import {
  groupByOwner,
  groupInstitutions,
  normalizeSearch,
  ownerOptions,
  type Account,
} from './model'
import {
  accountFormSchema,
  accountToForm,
  emptyAccountForm,
  OTHER_INSTITUTION,
  toAccountFields,
} from './schema'

const institutions = [
  { id: 'itau', name: 'Itaú', kind: 'bank' as const },
  { id: 'coopeuch', name: 'Coopeuch', kind: 'cooperative' as const },
  { id: 'mach', name: 'MACH', kind: 'prepaid' as const },
]

function account(overrides: Partial<Account> = {}): Account {
  return {
    id: 'a1',
    space_id: 'h1',
    institution_id: 'itau',
    institution_name: 'Itaú',
    type: 'debit',
    name: 'Cuenta corriente',
    currency: 'CLP',
    owner_id: 'u1',
    owner_name: 'Gonzalo Gaete',
    initial_balance: 0,
    balance: 0,
    credit_limit: null,
    statement_day: null,
    due_day: null,
    archived_at: null,
    sort: 0,
    ...overrides,
  }
}

describe('búsqueda de instituciones', () => {
  it('ignora tildes y mayúsculas', () => {
    expect(normalizeSearch('  ITAÚ ')).toBe('itau')
    expect(groupInstitutions(institutions, 'itau')).toEqual([
      { kind: 'bank', label: 'Bancos', institutions: [institutions[0]] },
    ])
  })

  it('sin búsqueda agrupa todo, sin grupos vacíos', () => {
    expect(groupInstitutions(institutions, '').map((group) => group.label)).toEqual([
      'Bancos',
      'Cooperativas',
      'Prepago y billeteras',
    ])
  })
})

describe('titulares en el Hogar', () => {
  it('agrupa: tú primero, los demás y "Conjunta" al final', () => {
    const groups = groupByOwner(
      [
        account({ id: 'j', owner_id: null, owner_name: null }),
        account({ id: 'z', owner_id: 'u3', owner_name: 'Zoe' }),
        account({ id: 'a', owner_id: 'u2', owner_name: 'Ayleen Pérez' }),
        account({ id: 'g' }),
      ],
      'u1',
    )
    expect(groups.map((group) => group.label)).toEqual(['Gonzalo', 'Ayleen', 'Zoe', 'Conjunta'])
  })

  it('opciones de titular: los miembros del espacio, marcando al usuario actual', () => {
    const options = ownerOptions(
      [
        { user_id: 'u1', display_name: 'Gonzalo Gaete' },
        { user_id: 'u2', display_name: 'Ayleen Pérez' },
      ],
      'u1',
    )
    expect(options).toEqual([
      { id: 'u1', label: 'Gonzalo (tú)' },
      { id: 'u2', label: 'Ayleen' },
    ])
  })
})

describe('formulario → API', () => {
  const valid = { ...emptyAccountForm(), institutionId: 'itau', name: '  Cuenta  ' }

  it('débito: sin campos de crédito ni titular en Personal', () => {
    expect(toAccountFields(valid, 'personal')).toEqual({
      p_type: 'debit',
      p_name: 'Cuenta',
      p_institution_id: 'itau',
      p_currency: 'CLP',
      p_initial_balance: 0,
    })
  })

  it('crédito sin cupo es válido; los días son obligatorios', () => {
    const credit = { ...valid, type: 'credit' as const, statementDay: '25', dueDay: '5' }
    expect(accountFormSchema.safeParse(credit).success).toBe(true)
    expect(toAccountFields(credit, 'personal')).toMatchObject({
      p_statement_day: 25,
      p_due_day: 5,
    })
    expect(toAccountFields(credit, 'personal')).not.toHaveProperty('p_credit_limit')
    expect(accountFormSchema.safeParse({ ...credit, dueDay: '' }).success).toBe(false)
    expect(accountFormSchema.safeParse({ ...credit, statementDay: '0' }).success).toBe(false)
  })

  it('"Otra" envía solo el nombre libre; el catálogo envía solo el id', () => {
    const other = { ...valid, institutionId: OTHER_INSTITUTION, institutionName: ' Caja ' }
    expect(toAccountFields(other, 'personal')).toMatchObject({ p_institution_name: 'Caja' })
    expect(toAccountFields(other, 'personal')).not.toHaveProperty('p_institution_id')
    expect(toAccountFields({ ...valid, institutionName: 'resto' }, 'personal')).not.toHaveProperty(
      'p_institution_name',
    )
  })

  it('en el Hogar envía el titular; vacío es conjunta', () => {
    expect(toAccountFields({ ...valid, ownerId: 'u2' }, 'shared')).toMatchObject({
      p_owner_id: 'u2',
    })
    expect(toAccountFields({ ...valid, ownerId: '' }, 'shared')).not.toHaveProperty('p_owner_id')
    expect(toAccountFields({ ...valid, ownerId: 'u2' }, 'personal')).not.toHaveProperty(
      'p_owner_id',
    )
  })

  it('efectivo: sin institución y saldo inicial negativo permitido', () => {
    const cash = {
      ...emptyAccountForm(),
      type: 'cash' as const,
      name: 'Billetera',
      initialBalance: -35000,
    }
    expect(accountFormSchema.safeParse(cash).success).toBe(true)
    const fields = toAccountFields({ ...cash, institutionId: 'itau' }, 'personal')
    expect(fields).toEqual({
      p_type: 'cash',
      p_name: 'Billetera',
      p_currency: 'CLP',
      p_initial_balance: -35000,
    })
  })

  it('valida largos y montos como la API', () => {
    expect(accountFormSchema.safeParse({ ...valid, name: 'x'.repeat(61) }).success).toBe(false)
    expect(
      accountFormSchema.safeParse({
        ...valid,
        institutionId: OTHER_INSTITUTION,
        institutionName: 'x'.repeat(41),
      }).success,
    ).toBe(false)
    expect(accountFormSchema.safeParse({ ...valid, initialBalance: 1.5 }).success).toBe(false)
    expect(
      accountFormSchema.safeParse({
        ...valid,
        type: 'credit',
        statementDay: '1',
        dueDay: '1',
        creditLimit: -1,
      }).success,
    ).toBe(false)
    expect(accountFormSchema.safeParse({ ...valid, institutionId: '' }).success).toBe(false)
  })

  it('una cuenta existente vuelve al formulario sin perder datos', () => {
    const credit = account({
      type: 'credit',
      currency: 'USD',
      credit_limit: 250050,
      statement_day: 25,
      due_day: 5,
      owner_id: null,
      institution_id: null,
      institution_name: 'Caja Los Andes',
    })
    const form = accountToForm(credit)
    expect(form).toMatchObject({
      institutionId: OTHER_INSTITUTION,
      institutionName: 'Caja Los Andes',
      creditLimit: 250050,
      statementDay: '25',
      ownerId: '',
    })
    expect(toAccountFields(form, 'shared')).toMatchObject({ p_credit_limit: 250050 })
  })
})
