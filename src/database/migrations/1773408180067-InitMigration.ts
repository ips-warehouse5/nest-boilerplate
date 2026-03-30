import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitMigration1773408180067 implements MigrationInterface {
  name = 'InitMigration1773408180067';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "profile_image" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "profile_image"`);
  }
}
