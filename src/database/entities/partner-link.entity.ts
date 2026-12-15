import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { CustomEntity } from './custom.entity';
import { UserEntity } from './user.entity';

export enum PartnerKind {
  PARTNER = 'PARTNER',
  SPOUSE = 'SPOUSE',
}

export enum PartnerLinkStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  CANCELLED = 'CANCELLED',
}

@Entity({ name: 'partner_links' })
@Index(['requesterId'])
@Index(['inviteeEmail'])
@Index(['inviteeId'])
export class PartnerLinkEntity extends CustomEntity {
  @Column({ name: 'requester_id' })
  requesterId: number;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requester_id' })
  requester: UserEntity;

  @Column({ name: 'invitee_email', type: 'varchar', length: 255 })
  inviteeEmail: string;

  @Column({ name: 'invitee_id', type: 'int', nullable: true })
  inviteeId: number | null;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'invitee_id' })
  invitee: UserEntity | null;

  @Column({ type: 'enum', enum: PartnerKind })
  kind: PartnerKind;

  @Column({
    type: 'enum',
    enum: PartnerLinkStatus,
    default: PartnerLinkStatus.PENDING,
  })
  status: PartnerLinkStatus;

  @Column({ name: 'responded_at', type: 'timestamp', nullable: true })
  respondedAt: Date | null;
}
