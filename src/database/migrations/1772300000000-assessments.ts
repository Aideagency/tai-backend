import { MigrationInterface, QueryRunner } from 'typeorm';

export class Assessments1772300000000 implements MigrationInterface {
  name = 'Assessments1772300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const baseColumns = `"id" SERIAL NOT NULL, "updatedAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), "deletedAt" TIMESTAMP, "deleted" boolean NOT NULL DEFAULT false, "suspended" boolean NOT NULL DEFAULT false`;

    await queryRunner.query(
      `CREATE TYPE "public"."assessments_lifestage_enum" AS ENUM('YOUNG_ADULT', 'SINGLE_OR_DATING', 'ENGAGED', 'MARRIED', 'SINGLE_PARENT')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."assessments_status_enum" AS ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "assessments" (${baseColumns}, "title" character varying(180) NOT NULL, "description" text, "lifeStage" "public"."assessments_lifestage_enum", "course_id" integer, "status" "public"."assessments_status_enum" NOT NULL DEFAULT 'DRAFT', "dimensions" jsonb NOT NULL, "questions" jsonb NOT NULL, CONSTRAINT "PK_assessments_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_assessments_status_lifestage" ON "assessments" ("status", "lifeStage")`,
    );
    await queryRunner.query(
      `ALTER TABLE "assessments" ADD CONSTRAINT "FK_assessments_course" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE TABLE "assessment_results" (${baseColumns}, "user_id" integer NOT NULL, "assessment_id" integer NOT NULL, "answers" jsonb NOT NULL, "scores" jsonb NOT NULL, CONSTRAINT "PK_assessment_results_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_assessment_results_user_assessment" ON "assessment_results" ("user_id", "assessment_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "assessment_results" ADD CONSTRAINT "FK_assessment_results_user" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "assessment_results" ADD CONSTRAINT "FK_assessment_results_assessment" FOREIGN KEY ("assessment_id") REFERENCES "assessments"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "assessment_results"`);
    await queryRunner.query(`DROP TABLE "assessments"`);
    await queryRunner.query(`DROP TYPE "public"."assessments_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."assessments_lifestage_enum"`);
  }
}
