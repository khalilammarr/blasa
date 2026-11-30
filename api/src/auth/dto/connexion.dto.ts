import { IsString, Length } from 'class-validator';

export class ConnexionChauffeurDto {
  @IsString()
  @Length(8, 20)
  telephone: string;

  @IsString()
  @Length(1, 200)
  motDePasse: string;
}

export class SessionVoyageurDto {
  @IsString()
  @Length(8, 20)
  telephone: string;
}
