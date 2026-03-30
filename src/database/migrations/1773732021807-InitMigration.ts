import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitMigration1773732021807 implements MigrationInterface {
  name = 'InitMigration1773732021807';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "password_resets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "user_id" uuid NOT NULL, "token_hash" character varying, "expires_at" TIMESTAMP NOT NULL, "used" boolean NOT NULL DEFAULT false, "ip_address" character varying, "user_agent" character varying, CONSTRAINT "PK_4816377aa98211c1de34469e742" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f7a4c3bc48f24df007936d217b" ON "password_resets" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_49f39bd47382585468191d33b5" ON "password_resets" ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_595ad7f9fa737d220ff0970745" ON "password_resets" ("user_id", "used") `,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "token_version" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "password_resets" ADD CONSTRAINT "FK_f7a4c3bc48f24df007936d217be" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "password_resets" DROP CONSTRAINT "FK_f7a4c3bc48f24df007936d217be"`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "token_version"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_595ad7f9fa737d220ff0970745"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_49f39bd47382585468191d33b5"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f7a4c3bc48f24df007936d217b"`,
    );
    await queryRunner.query(`DROP TABLE "password_resets"`);
  }
}
