import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1766088000000 implements MigrationInterface {
  name = 'Migration1766088000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "channel" ADD "ownerUserId" integer`
    );
    await queryRunner.query(
      `UPDATE "channel" SET "ownerUserId" = "user"."id" FROM "user" WHERE "channel"."channelName" = "user"."username"`
    );
    await queryRunner.query(
      `ALTER TABLE "channel" ADD CONSTRAINT "FK_channel_ownerUserId" FOREIGN KEY ("ownerUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "channel" DROP CONSTRAINT "FK_channel_ownerUserId"`
    );
    await queryRunner.query(`ALTER TABLE "channel" DROP COLUMN "ownerUserId"`);
  }
}
