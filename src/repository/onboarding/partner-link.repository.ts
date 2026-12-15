import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { BaseRepository } from '../base.repository';
import {
  PartnerLinkEntity,
  PartnerLinkStatus,
} from 'src/database/entities/partner-link.entity';

@Injectable()
export class PartnerLinkRepository extends BaseRepository<
  PartnerLinkEntity,
  Repository<PartnerLinkEntity>
> {
  protected logger = new Logger(PartnerLinkRepository.name);

  constructor(
    @InjectRepository(PartnerLinkEntity)
    repo: Repository<PartnerLinkEntity>,
  ) {
    super(repo);
  }

  async findAcceptedFor(userId: number): Promise<PartnerLinkEntity | null> {
    return this.repository.findOne({
      where: [
        { requesterId: userId, status: PartnerLinkStatus.ACCEPTED },
        { inviteeId: userId, status: PartnerLinkStatus.ACCEPTED },
      ],
      relations: { requester: true, invitee: true },
    });
  }

  async findPendingOutgoing(userId: number): Promise<PartnerLinkEntity | null> {
    return this.repository.findOne({
      where: { requesterId: userId, status: PartnerLinkStatus.PENDING },
      relations: { requester: true, invitee: true },
    });
  }

  async findPendingIncoming(
    email: string,
    userId: number,
  ): Promise<PartnerLinkEntity[]> {
    return this.repository.find({
      where: {
        inviteeEmail: email.toLowerCase(),
        status: PartnerLinkStatus.PENDING,
        requesterId: Not(userId),
      },
      relations: { requester: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findWithPeople(id: number): Promise<PartnerLinkEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: { requester: true, invitee: true },
    });
  }

  async persist(entity: PartnerLinkEntity): Promise<PartnerLinkEntity> {
    return this.repository.save(entity);
  }

  build(values: Partial<PartnerLinkEntity>): PartnerLinkEntity {
    return this.repository.create(values);
  }

  async declineOtherPendingInvites(
    email: string,
    keepId: number,
  ): Promise<void> {
    await this.repository.update(
      {
        inviteeEmail: email.toLowerCase(),
        status: PartnerLinkStatus.PENDING,
        id: Not(keepId),
      },
      { status: PartnerLinkStatus.DECLINED, respondedAt: new Date() },
    );
  }
}
