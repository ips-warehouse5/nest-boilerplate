import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitMigration1773659666628 implements MigrationInterface {
  name = 'InitMigration1773659666628';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "payments" ALTER COLUMN "stripePaymentIntentId" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "payments" ALTER COLUMN "stripePaymentIntentId" SET NOT NULL`,
    );
  }
}
