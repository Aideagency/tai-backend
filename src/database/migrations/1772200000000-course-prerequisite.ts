import { MigrationInterface, QueryRunner } from 'typeorm';

export class CoursePrerequisite1772200000000 implements MigrationInterface {
  name = 'CoursePrerequisite1772200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "courses" ADD "prerequisiteCourseId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "courses" ADD CONSTRAINT "FK_courses_prerequisite_course" FOREIGN KEY ("prerequisiteCourseId") REFERENCES "courses"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "courses" ADD CONSTRAINT "CHK_courses_prerequisite_not_self" CHECK ("prerequisiteCourseId" IS NULL OR "prerequisiteCourseId" <> "id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "courses" DROP CONSTRAINT "CHK_courses_prerequisite_not_self"`,
    );
    await queryRunner.query(
      `ALTER TABLE "courses" DROP CONSTRAINT "FK_courses_prerequisite_course"`,
    );
    await queryRunner.query(
      `ALTER TABLE "courses" DROP COLUMN "prerequisiteCourseId"`,
    );
  }
}
