import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { AppContentRepository } from 'src/repository/preferences/app-content.repository';
import { UpdateCategoryDescriptionsDto } from './dtos/update-category-descriptions.dto';

export const CATEGORY_KEYS = [
  'challenges',
  'prayers',
  'hubs',
  'counseling',
  'resources',
] as const;

export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  challenges: 'Challenges',
  prayers: 'Prayers',
  hubs: 'Hubs',
  counseling: 'Counseling',
  resources: 'Resources',
};

const storageKey = (category: CategoryKey) => `category.${category}`;

@Injectable()
export class AppContentService {
  constructor(private readonly contentRepo: AppContentRepository) {}

  async getCategoryDescriptions(): Promise<{
    descriptions: Record<CategoryKey, string>;
  }> {
    const rows = await this.contentRepo.findByKeys(
      CATEGORY_KEYS.map(storageKey),
    );
    const byKey = new Map(rows.map((row) => [row.key, row.value]));
    const descriptions = {} as Record<CategoryKey, string>;
    for (const category of CATEGORY_KEYS) {
      const value = byKey.get(storageKey(category));
      if (value === undefined) {
        throw new InternalServerErrorException(
          `Category description "${category}" is missing; run the migrations`,
        );
      }
      descriptions[category] = value;
    }
    return { descriptions };
  }

  async updateCategoryDescriptions(
    dto: UpdateCategoryDescriptionsDto,
  ): Promise<{ descriptions: Record<CategoryKey, string> }> {
    await this.contentRepo.updateValues(
      Object.fromEntries(
        CATEGORY_KEYS.map((category) => [storageKey(category), dto[category]]),
      ),
    );
    return this.getCategoryDescriptions();
  }
}
