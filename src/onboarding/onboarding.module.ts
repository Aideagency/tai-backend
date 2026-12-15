import { Module } from '@nestjs/common';
import { RepositoryModule } from 'src/repository/repository.module';
import { OnboardingController } from './onboarding.controller';
import { OnboardingService } from './onboarding.service';
import { PartnersController } from './partners.controller';
import { PartnersService } from './partners.service';

@Module({
  imports: [RepositoryModule],
  controllers: [OnboardingController, PartnersController],
  providers: [OnboardingService, PartnersService],
})
export class OnboardingModule {}
