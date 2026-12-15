import { Column, Entity } from 'typeorm';
import { CustomEntity } from './custom.entity';

@Entity({ name: 'app_content' })
export class AppContentEntity extends CustomEntity {
  @Column({ type: 'varchar', length: 100, unique: true })
  key: string;

  @Column({ type: 'text' })
  value: string;
}
