import { Module } from '@nestjs/common';
import { CommunicationModule } from './communication/communication.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [CommunicationModule, StorageModule],
  exports: [CommunicationModule, StorageModule],
})
export class InfrastructureModule {}
