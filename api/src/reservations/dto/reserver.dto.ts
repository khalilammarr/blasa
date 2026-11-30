import { IsInt, Max, Min } from 'class-validator';

export class ReserverDto {
  @IsInt()
  @Min(1)
  @Max(4)
  nbPlaces: number;
}
