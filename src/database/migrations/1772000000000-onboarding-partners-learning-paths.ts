import { MigrationInterface, QueryRunner } from 'typeorm';

export class OnboardingPartnersLearningPaths1772000000000
  implements MigrationInterface
{
  name = 'OnboardingPartnersLearningPaths1772000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const baseColumns = `"id" SERIAL NOT NULL, "updatedAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), "deletedAt" TIMESTAMP, "deleted" boolean NOT NULL DEFAULT false, "suspended" boolean NOT NULL DEFAULT false`;
    const lifeStages = `'YOUNG_ADULT', 'SINGLE_OR_DATING', 'ENGAGED', 'MARRIED', 'SINGLE_PARENT'`;

    await queryRunner.query(
      `CREATE TYPE "public"."user_onboarding_lifestage_enum" AS ENUM(${lifeStages})`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_onboarding" (${baseColumns}, "user_id" integer NOT NULL, "lifeStage" "public"."user_onboarding_lifestage_enum" NOT NULL, "answers" jsonb NOT NULL, "shareAnswersWithPartner" boolean NOT NULL DEFAULT false, "completedAt" TIMESTAMP NOT NULL, CONSTRAINT "REL_c604dd5a66a24d79b1ec42f4e5" UNIQUE ("user_id"), CONSTRAINT "PK_257c3b267f3b16db9ec6122d10d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_onboarding" ADD CONSTRAINT "FK_c604dd5a66a24d79b1ec42f4e57" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."partner_links_kind_enum" AS ENUM('PARTNER', 'SPOUSE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."partner_links_status_enum" AS ENUM('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "partner_links" (${baseColumns}, "requester_id" integer NOT NULL, "invitee_email" character varying(255) NOT NULL, "invitee_id" integer, "kind" "public"."partner_links_kind_enum" NOT NULL, "status" "public"."partner_links_status_enum" NOT NULL DEFAULT 'PENDING', "responded_at" TIMESTAMP, CONSTRAINT "PK_9b3ad64da16c31b2fe6377fda91" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b43bf28da4e175d956f44b798c" ON "partner_links" ("invitee_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_276eea95122d655313483a29f5" ON "partner_links" ("invitee_email")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_82b0e3ccca63a9fe3dcc1c8a83" ON "partner_links" ("requester_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "partner_links" ADD CONSTRAINT "FK_82b0e3ccca63a9fe3dcc1c8a835" FOREIGN KEY ("requester_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "partner_links" ADD CONSTRAINT "FK_b43bf28da4e175d956f44b798cc" FOREIGN KEY ("invitee_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."learning_path_courses_lifestage_enum" AS ENUM(${lifeStages})`,
    );
    await queryRunner.query(
      `CREATE TABLE "learning_path_courses" (${baseColumns}, "lifeStage" "public"."learning_path_courses_lifestage_enum" NOT NULL, "course_id" integer NOT NULL, "position" integer NOT NULL, CONSTRAINT "PK_06334507c1725ed8062760c33a1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_db897bdf90e2d777a496dd5ae5" ON "learning_path_courses" ("lifeStage", "course_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "learning_path_courses" ADD CONSTRAINT "FK_d06e966a2d7fb6101d92b4a5f02" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE "UserCourseProgress" ADD "lastLessonId" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "UserCourseProgress" DROP COLUMN "lastLessonId"`,
    );

    await queryRunner.query(`DROP TABLE "learning_path_courses"`);
    await queryRunner.query(
      `DROP TYPE "public"."learning_path_courses_lifestage_enum"`,
    );

    await queryRunner.query(`DROP TABLE "partner_links"`);
    await queryRunner.query(`DROP TYPE "public"."partner_links_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."partner_links_kind_enum"`);

    await queryRunner.query(`DROP TABLE "user_onboarding"`);
    await queryRunner.query(
      `DROP TYPE "public"."user_onboarding_lifestage_enum"`,
    );
  }
}
