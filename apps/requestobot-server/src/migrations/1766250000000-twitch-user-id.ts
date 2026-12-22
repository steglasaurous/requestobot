import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1766250000000 implements MigrationInterface {
  name = 'Migration1766250000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const duplicateTwitchIds: Array<{ authSourceUserId: string }> =
      await queryRunner.query(
        `SELECT "authSourceUserId" FROM "user_auth_source" WHERE "authSource" = 'twitch' GROUP BY "authSourceUserId" HAVING COUNT(*) > 1`
      );
    if (duplicateTwitchIds.length > 0) {
      const ids = duplicateTwitchIds
        .map((row) => row.authSourceUserId)
        .join(', ');
      throw new Error(
        `Cannot migrate user_auth_source: duplicate Twitch ids found: ${ids}`
      );
    }

    await queryRunner.query(
      `ALTER TABLE "user" ADD "twitchUserId" character varying`
    );
    await queryRunner.query(
      `UPDATE "user" SET "twitchUserId" = "user_auth_source"."authSourceUserId" FROM "user_auth_source" WHERE "user_auth_source"."userId" = "user"."id" AND "user_auth_source"."authSource" = 'twitch'`
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD CONSTRAINT "UQ_user_twitchUserId" UNIQUE ("twitchUserId")`
    );
    await queryRunner.query(
      `ALTER TABLE "user_auth_source" DROP CONSTRAINT "FK_2d0e40a8d133066614dd2c22e9c"`
    );
    await queryRunner.query(`DROP TABLE "user_auth_source"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "user_auth_source" ("id" SERIAL NOT NULL, "authSource" character varying NOT NULL, "authSourceUserId" character varying NOT NULL, "authSourceProfileData" text, "userId" integer, CONSTRAINT "UQ_15e21e7f29b09b5df04adde421e" UNIQUE ("userId", "authSource"), CONSTRAINT "PK_08095b14ec15409502f7d02f844" PRIMARY KEY ("id"))`
    );
    await queryRunner.query(
      `ALTER TABLE "user_auth_source" ADD CONSTRAINT "FK_2d0e40a8d133066614dd2c22e9c" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
    await queryRunner.query(
      `INSERT INTO "user_auth_source" ("authSource", "authSourceUserId", "userId") SELECT 'twitch', "twitchUserId", "id" FROM "user" WHERE "twitchUserId" IS NOT NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP CONSTRAINT "UQ_user_twitchUserId"`
    );
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "twitchUserId"`);
  }
}
