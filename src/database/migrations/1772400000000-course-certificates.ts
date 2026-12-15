import { MigrationInterface, QueryRunner } from 'typeorm';

export class CourseCertificates1772400000000 implements MigrationInterface {
  name = 'CourseCertificates1772400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const baseColumns = `"id" SERIAL NOT NULL, "updatedAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), "createdAt" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), "deletedAt" TIMESTAMP, "deleted" boolean NOT NULL DEFAULT false, "suspended" boolean NOT NULL DEFAULT false`;

    await queryRunner.query(
      `ALTER TABLE "courses" ADD "issuesCertificate" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `CREATE TABLE "course_certificates" (${baseColumns}, "user_id" integer NOT NULL, "course_id" integer NOT NULL, "code" uuid NOT NULL, CONSTRAINT "UQ_course_certificates_code" UNIQUE ("code"), CONSTRAINT "UQ_course_certificates_user_course" UNIQUE ("user_id", "course_id"), CONSTRAINT "PK_course_certificates_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "course_certificates" ADD CONSTRAINT "FK_course_certificates_user" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "course_certificates" ADD CONSTRAINT "FK_course_certificates_course" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "course_certificates"`);
    await queryRunner.query(
      `ALTER TABLE "courses" DROP COLUMN "issuesCertificate"`,
    );
  }
}
