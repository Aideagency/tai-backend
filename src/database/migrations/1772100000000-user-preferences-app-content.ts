import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserPreferencesAppContent1772100000000
  implements MigrationInterface
{
  name = 'UserPreferencesAppContent1772100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const baseColumns = `"id" SERIAL NOT NULL, "updatedAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), "deletedAt" TIMESTAMP, "deleted" boolean NOT NULL DEFAULT false, "suspended" boolean NOT NULL DEFAULT false`;

    await queryRunner.query(
      `CREATE TYPE "public"."user_preferences_referralsource_enum" AS ENUM('SOCIAL_MEDIA', 'FRIEND_OR_FAMILY', 'CHURCH_OR_EVENT', 'SEARCH_ENGINE', 'OTHER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_preferences" (${baseColumns}, "user_id" integer NOT NULL, "referralSource" "public"."user_preferences_referralsource_enum", "referralSourceOther" character varying(200), "optOutHubs" boolean NOT NULL DEFAULT false, "optOutPrayerWall" boolean NOT NULL DEFAULT false, "optOutChallenges" boolean NOT NULL DEFAULT false, CONSTRAINT "UQ_user_preferences_user_id" UNIQUE ("user_id"), CONSTRAINT "PK_user_preferences_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_preferences" ADD CONSTRAINT "FK_user_preferences_user_id" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE "app_content" (${baseColumns}, "key" character varying(100) NOT NULL, "value" text NOT NULL, CONSTRAINT "UQ_app_content_key" UNIQUE ("key"), CONSTRAINT "PK_app_content_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `INSERT INTO "app_content" ("key", "value") VALUES
        ('category.challenges', 'Activities to engage in and grow through structured tasks.'),
        ('category.prayers', 'Share and support prayer requests with others.'),
        ('category.hubs', 'Connect with people in life-stage groups.'),
        ('category.counseling', 'Book guided sessions for personal support.'),
        ('category.resources', 'Articles, videos, and tools for your journey.')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "app_content"`);
    await queryRunner.query(
      `ALTER TABLE "user_preferences" DROP CONSTRAINT "FK_user_preferences_user_id"`,
    );
    await queryRunner.query(`DROP TABLE "user_preferences"`);
    await queryRunner.query(
      `DROP TYPE "public"."user_preferences_referralsource_enum"`,
    );
  }
}
