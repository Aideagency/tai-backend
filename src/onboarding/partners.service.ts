import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import {
  PartnerKind,
  PartnerLinkEntity,
  PartnerLinkStatus,
} from 'src/database/entities/partner-link.entity';
import { LifeStage } from 'src/database/entities/user-onboarding.entity';
import { UserEntity } from 'src/database/entities/user.entity';
import { EmailService } from 'src/infrastructure/communication/email/email.service';
import { TracerLogger } from 'src/logger/logger.service';
import { OnboardingRepository } from 'src/repository/onboarding/onboarding.repository';
import { PartnerLinkRepository } from 'src/repository/onboarding/partner-link.repository';
import { UserRepository } from 'src/repository/user/user.repository';
import { OnboardingView, toOnboardingView } from './onboarding.service';

export type Caller = {
  id: number;
  email_address: string;
  first_name: string;
  last_name: string;
};

type PartnerPerson = {
  id: number | null;
  first_name: string | null;
  last_name: string | null;
  email_address: string;
};

export type PartnerLinkView = {
  id: number;
  kind: PartnerKind;
  status: PartnerLinkStatus;
  direction: 'OUTGOING' | 'INCOMING';
  partner: PartnerPerson;
  createdAt: Date;
};

type IncomingInviteView = {
  id: number;
  kind: PartnerKind;
  from: PartnerPerson;
  createdAt: Date;
};

const KIND_BY_LIFE_STAGE: Partial<Record<LifeStage, PartnerKind>> = {
  [LifeStage.MARRIED]: PartnerKind.SPOUSE,
  [LifeStage.SINGLE_OR_DATING]: PartnerKind.PARTNER,
  [LifeStage.ENGAGED]: PartnerKind.PARTNER,
};

const toPerson = (user: UserEntity): PartnerPerson => ({
  id: user.id,
  first_name: user.first_name,
  last_name: user.last_name,
  email_address: user.email_address,
});

@Injectable()
export class PartnersService {
  constructor(
    private readonly linkRepo: PartnerLinkRepository,
    private readonly onboardingRepo: OnboardingRepository,
    private readonly userRepo: UserRepository,
    private readonly emailService: EmailService,
    private readonly logger: TracerLogger,
  ) {}

  async getMine(caller: Caller): Promise<{
    link: PartnerLinkView | null;
    incomingInvites: IncomingInviteView[];
  }> {
    const link =
      (await this.linkRepo.findAcceptedFor(caller.id)) ??
      (await this.linkRepo.findPendingOutgoing(caller.id));
    const incoming = (await this.hasVerifiedEmail(caller))
      ? await this.linkRepo.findPendingIncoming(caller.email_address, caller.id)
      : [];

    return {
      link: link ? this.toLinkView(link, caller.id) : null,
      incomingInvites: incoming.map((invite) => ({
        id: invite.id,
        kind: invite.kind,
        from: toPerson(invite.requester),
        createdAt: invite.createdAt,
      })),
    };
  }

  async invite(
    caller: Caller,
    rawEmail: string,
  ): Promise<{ link: PartnerLinkView }> {
    const email = rawEmail.trim().toLowerCase();
    if (email === caller.email_address.toLowerCase()) {
      throw new BadRequestException('You cannot invite yourself');
    }

    const onboarding = await this.onboardingRepo.findForUser(caller.id);
    const kind = onboarding
      ? KIND_BY_LIFE_STAGE[onboarding.lifeStage]
      : undefined;
    if (!kind) {
      throw new BadRequestException(
        'Partner linking is available to Single, Dating, Engaged and Married members',
      );
    }

    if (await this.linkRepo.findAcceptedFor(caller.id)) {
      throw new BadRequestException('You are already linked to a partner');
    }
    if (await this.linkRepo.findPendingOutgoing(caller.id)) {
      throw new BadRequestException(
        'You already have a pending invite. Cancel it before sending another.',
      );
    }

    const invitee = await this.userRepo.findByEmail(email);
    if (invitee && (await this.linkRepo.findAcceptedFor(invitee.id))) {
      throw new BadRequestException(
        'This person is already linked to a partner',
      );
    }

    const saved = await this.linkRepo.persist(
      this.linkRepo.build({
        requesterId: caller.id,
        inviteeEmail: email,
        inviteeId: invitee?.id ?? null,
        kind,
        status: PartnerLinkStatus.PENDING,
        respondedAt: null,
      }),
    );

    this.emailService
      .sendMail({
        to: email,
        subject: 'You have been invited to link accounts on TAI',
        template: 'partner-invite',
        data: {
          inviterName: `${caller.first_name} ${caller.last_name}`.trim(),
          kindLabel: kind === PartnerKind.SPOUSE ? 'spouse' : 'partner',
        },
      })
      .catch((err) => this.logger.error(err));

    return {
      link: this.toLinkView(
        await this.linkRepo.findWithPeople(saved.id),
        caller.id,
      ),
    };
  }

  async accept(
    caller: Caller,
    inviteId: number,
  ): Promise<{ link: PartnerLinkView }> {
    const invite = await this.findInviteForCaller(caller, inviteId);

    if (await this.linkRepo.findAcceptedFor(caller.id)) {
      throw new BadRequestException('You are already linked to a partner');
    }
    if (await this.linkRepo.findAcceptedFor(invite.requesterId)) {
      throw new BadRequestException(
        'This person is already linked to a partner',
      );
    }

    const now = new Date();
    invite.status = PartnerLinkStatus.ACCEPTED;
    invite.inviteeId = caller.id;
    invite.respondedAt = now;
    await this.linkRepo.persist(invite);

    const ownPending = await this.linkRepo.findPendingOutgoing(caller.id);
    if (ownPending) {
      ownPending.status = PartnerLinkStatus.CANCELLED;
      ownPending.respondedAt = now;
      await this.linkRepo.persist(ownPending);
    }
    await this.linkRepo.declineOtherPendingInvites(
      caller.email_address,
      invite.id,
    );

    return {
      link: this.toLinkView(
        await this.linkRepo.findWithPeople(invite.id),
        caller.id,
      ),
    };
  }

  async decline(
    caller: Caller,
    inviteId: number,
  ): Promise<{ message: string }> {
    const invite = await this.findInviteForCaller(caller, inviteId);
    invite.status = PartnerLinkStatus.DECLINED;
    invite.respondedAt = new Date();
    await this.linkRepo.persist(invite);
    return { message: 'Invite declined' };
  }

  async removeMine(caller: Caller): Promise<{ message: string }> {
    const link =
      (await this.linkRepo.findAcceptedFor(caller.id)) ??
      (await this.linkRepo.findPendingOutgoing(caller.id));
    if (!link) throw new NotFoundException('No partner link to remove');

    const wasAccepted = link.status === PartnerLinkStatus.ACCEPTED;
    link.status = PartnerLinkStatus.CANCELLED;
    link.respondedAt = new Date();
    await this.linkRepo.persist(link);
    return { message: wasAccepted ? 'Partner unlinked' : 'Invite cancelled' };
  }

  async partnerAnswers(
    caller: Caller,
  ): Promise<{ shared: false } | { shared: true; onboarding: OnboardingView }> {
    const link = await this.linkRepo.findAcceptedFor(caller.id);
    if (!link) throw new NotFoundException('You are not linked to a partner');

    const partnerId =
      link.requesterId === caller.id ? link.inviteeId : link.requesterId;
    const onboarding = await this.onboardingRepo.findForUser(partnerId);
    if (!onboarding?.shareAnswersWithPartner) return { shared: false };

    return { shared: true, onboarding: toOnboardingView(onboarding) };
  }

  // Invites are addressed to an email, so only a proven owner of that email may see or answer them.
  private async hasVerifiedEmail(caller: Caller): Promise<boolean> {
    const user = await this.userRepo.findOne({ id: caller.id });
    return user?.is_email_verified === true;
  }

  private async findInviteForCaller(
    caller: Caller,
    inviteId: number,
  ): Promise<PartnerLinkEntity> {
    if (!(await this.hasVerifiedEmail(caller))) {
      throw new ForbiddenException(
        'Verify your email address to answer partner invites',
      );
    }
    const invite = await this.linkRepo.findWithPeople(inviteId);
    if (
      !invite ||
      invite.status !== PartnerLinkStatus.PENDING ||
      invite.inviteeEmail !== caller.email_address.toLowerCase()
    ) {
      throw new NotFoundException('Invite not found');
    }
    return invite;
  }

  private toLinkView(
    link: PartnerLinkEntity,
    callerId: number,
  ): PartnerLinkView {
    const outgoing = link.requesterId === callerId;
    const other = outgoing ? link.invitee : link.requester;

    return {
      id: link.id,
      kind: link.kind,
      status: link.status,
      direction: outgoing ? 'OUTGOING' : 'INCOMING',
      partner: other
        ? toPerson(other)
        : {
            id: null,
            first_name: null,
            last_name: null,
            email_address: link.inviteeEmail,
          },
      createdAt: link.createdAt,
    };
  }
}
