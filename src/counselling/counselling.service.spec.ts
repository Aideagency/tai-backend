import * as ejs from 'ejs';
import { join } from 'path';
import {
  CounsellingMode,
  CounsellingType,
} from '../database/entities/counselling.entity';
import { CounsellingService } from './counselling.service';

// Requirement: every counselling booking is emailed to the team address in
// COUNSELLING_REQUESTS_EMAIL, free sessions when booked and paid ones once payment
// succeeds, and the API refuses to start without that address.
describe('CounsellingService team email', () => {
  const team = 'counselling@example.com';
  const saved = process.env.COUNSELLING_REQUESTS_EMAIL;
  const client = {
    id: 7,
    first_name: 'Ada',
    last_name: 'Obi',
    email_address: 'ada@example.com',
    phone_no: '+2348000000000',
  };
  const counselling = {
    id: 3,
    title: 'Marriage check-in',
    type: CounsellingType.COUPLES,
    mode: CounsellingMode.ONLINE,
    durationMinutes: 60,
    isActive: true,
    price: 0,
  };
  const startsAt = '2026-12-29T09:00:00.000Z';
  let deps: Record<string, Record<string, jest.Mock>>;

  const make = () =>
    new CounsellingService(
      deps.counsellings as never,
      deps.bookings as never,
      deps.payments as never,
      deps.transactions as never,
      deps.email as never,
      deps.logger as never,
      {} as never,
      {} as never,
    );
  const teamMails = () =>
    deps.email.sendMail.mock.calls
      .map(([mail]) => mail)
      .filter((mail) => mail.to === team);

  beforeEach(() => {
    process.env.COUNSELLING_REQUESTS_EMAIL = team;
    deps = {
      counsellings: { findCounsellingById: jest.fn() },
      bookings: {
        createBooking: jest.fn(async (params) => ({ id: 11, ...params })),
        findBookingByTransactionRef: jest.fn(),
        save: jest.fn(),
      },
      payments: {
        initializePayment: jest.fn().mockResolvedValue({
          reference: 'ref-1',
          authorization_url: 'https://pay.example.com',
        }),
      },
      transactions: { save: jest.fn() },
      email: { sendMail: jest.fn().mockResolvedValue(undefined) },
      logger: { error: jest.fn(), log: jest.fn() },
    };
  });

  afterEach(() => {
    process.env.COUNSELLING_REQUESTS_EMAIL = saved;
  });

  it('emails the team when a free session is booked', async () => {
    deps.counsellings.findCounsellingById.mockResolvedValue(counselling);

    await make().bookCounselling({ user: client }, 3, {
      startsAt,
      clientNotes: 'Evenings are best',
    });

    expect(teamMails()).toEqual([
      {
        to: team,
        subject: 'Counselling booking: Marriage check-in',
        template: 'counselling-request',
        data: {
          client_name: 'Ada Obi',
          client_email: 'ada@example.com',
          client_phone: '+2348000000000',
          counselling_title: 'Marriage check-in',
          counselling_type: 'Couples',
          counselling_mode: 'Online',
          starts_at: 'Tuesday, 29 December 2026 at 10:00 WAT',
          duration_minutes: 60,
          price: 'Free',
          reference: null,
          client_notes: 'Evenings are best',
        },
      },
    ]);
  });

  it('does not email the team when a paid session is only requested', async () => {
    deps.counsellings.findCounsellingById.mockResolvedValue({
      ...counselling,
      price: 15000,
    });

    await make().bookCounselling({ user: client }, 3, { startsAt });

    expect(deps.payments.initializePayment).toHaveBeenCalled();
    expect(teamMails()).toEqual([]);
  });

  it('emails the team once payment for a session succeeds', async () => {
    deps.bookings.findBookingByTransactionRef.mockResolvedValue({
      id: 11,
      reference: 'ref-1',
      startsAt: new Date(startsAt),
      durationMinutes: 60,
      priceAtBooking: '15000.00',
      clientNotes: null,
      user: client,
      counselling: { ...counselling, price: 15000 },
    });

    await make().handlePaymentConfirmation('ref-1', client.email_address);

    expect(teamMails()).toEqual([
      expect.objectContaining({
        data: expect.objectContaining({
          client_name: 'Ada Obi',
          price: '₦15,000 paid',
          reference: 'ref-1',
          client_notes: null,
        }),
      }),
    ]);
  });

  it('refuses to start without the team address', () => {
    delete process.env.COUNSELLING_REQUESTS_EMAIL;
    expect(make).toThrow(/COUNSELLING_REQUESTS_EMAIL/);
  });

  it('renders the team email with the client notes escaped', async () => {
    const html = await ejs.renderFile(
      join(
        __dirname,
        '../infrastructure/communication/email/templates/counselling-request.ejs',
      ),
      {
        client_name: 'Ada Obi',
        client_email: 'ada@example.com',
        client_phone: null,
        counselling_title: 'Marriage check-in',
        counselling_type: 'Couples',
        counselling_mode: 'Online',
        starts_at: 'Tuesday, 29 December 2026 at 10:00 WAT',
        duration_minutes: 60,
        price: 'Free',
        reference: null,
        client_notes: '<b>Call me</b>',
      },
    );

    expect(html).toContain('Ada Obi');
    expect(html).toContain('mailto:ada@example.com');
    expect(html).toContain('Tuesday, 29 December 2026 at 10:00 WAT');
    expect(html).toContain('&lt;b&gt;Call me&lt;/b&gt;');
    expect(html).not.toContain('<b>Call me</b>');
  });
});
