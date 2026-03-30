import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitMigration1773400048730 implements MigrationInterface {
  name = 'InitMigration1773400048730';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_sessions" ALTER COLUMN "refresh_token_hash" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_sessions" ALTER COLUMN "refresh_token_hash" SET NOT NULL`,
    );
  }
}
