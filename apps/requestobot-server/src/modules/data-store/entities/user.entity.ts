import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { UserRefreshToken } from './user-refresh-token.entity';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;
  @Column({ unique: true })
  username: string;
  @Column()
  displayName: string;
  @Column({ unique: true, nullable: true })
  twitchUserId: string | null;

  @OneToMany(() => UserRefreshToken, (userRefreshToken) => userRefreshToken.user)
  userRefreshTokens: UserRefreshToken[];
}
